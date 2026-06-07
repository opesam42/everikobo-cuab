from typing import Optional, List

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel
from auth.auth import verify_api_key
from services.score_service import compute_everiscore
from services import score_service, fraud_service
from services.fraud_service import *
from models import *
from logger import logger
from repository.baseline_repo import repo as baseline_repo
from contextlib import asynccontextmanager

load_dotenv()

from repository.baseline_repo import repo

@asynccontextmanager
async def lifespan(app: FastAPI):
    await repo.connect()
    await repo.load_from_redis()   # restore on startup
    yield
    await repo.save_to_redis()     # flush on shutdown
    await repo.close()


app = FastAPI(
    title="EveriKobo ML API",
    description="A simple FastAPI service for EveriKobo machine learning operations.",
    version="0.1.0",
    lifespan=lifespan
)



@app.get("/")
def read_root():
    return {"message": "EveriKobo ML API is running"}


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/secure", dependencies=[Depends(verify_api_key)])
def secure_check():
    return {"status": "ok"}

class BaselineEntry(BaseModel):
    category: str
    mean: float
    variance: float
    count: int = 0


@app.get("/baselines", dependencies=[Depends(verify_api_key)])
def get_baselines():
    """Dump current in-memory baseline state so Next.js can persist it to Supabase."""
    return {"baselines": baseline_repo.dump_state()}


@app.post("/baselines/restore", dependencies=[Depends(verify_api_key)])
def restore_baselines(payload: List[BaselineEntry]):
    """Restore baseline state from Supabase on ML service startup."""
    baseline_repo.restore_state([b.model_dump() for b in payload])
    return {"restored": len(payload)}


@app.post("/score", response_model=ScoreResponse, dependencies=[Depends(verify_api_key)])
def compute_score(request: ScoreRequest):
    try:
        result = compute_everiscore(
            trader_id=request.trader_id,
            daily_revenues=request.daily_revenues,
            total_revenue=request.total_revenue,
            total_cogs=request.total_cogs,
            total_expenses=request.total_expenses,
            consistency_ratio=request.consistency_ratio,
            days_tracked=request.days_tracked
        )
        return ScoreResponse(**result)
    except Exception as e:
        logger.error(f"Score computation error for trader {request.trader_id}: {e}")
        raise HTTPException(status_code=500, detail="Score computation failed")


@app.post("/fraud-check", response_model=FraudCheckResponse, dependencies=[Depends(verify_api_key)])
def check_fraud(request: FraudCheckRequest):
    try:
        # 1. Revenue Spike Detection
        spike_result = fraud_service.detect_revenue_anomaly(request.daily_revenues)
        
        # 2. Expense Ratio Anomaly
        expense_result = fraud_service.check_expense_anomaly(
            total_revenue=request.total_revenue,
            total_expenses=request.total_expenses,
            category=request.trader_category
        )
        
        # 3. Timestamp Integrity
        integrity_result = fraud_service.check_timestamp_integrity(request.upload_history)
        
        # 4. Digital Velocity Triangulation (Open Banking APIs)
        digital_result = fraud_service.check_velocity_triangulation(
            notebook_revenue_daily_avg=request.notebook_revenue_daily_avg,
            digital_sources=request.digital_payment_sources
        )
        
        # Compute Final Multiplier
        multiplier = fraud_service.compute_penalty_multiplier(
            spike_result=spike_result,
            expense_result=expense_result,
            integrity_result=integrity_result,
            velocity_result=digital_result
        )
    except Exception as e:
        logger.error(f"Fraud check error for trader {request.trader_id}: {e}")
        # Fail open — return no penalty rather than blocking the trader
        return FraudCheckResponse(
            trader_id=request.trader_id,
            fraud_flags=[],
            expense_anomaly=False,
            expense_flag="ok",
            flag_count=0,
            integrity_score=1.0,
            penalty_multiplier=1.0
        )
    
    # Assemble Fraud Flags
    flags = []
    if spike_result.get("anomaly"):
        flags.append({
            "type": "revenue_spike",
            "severity": spike_result.get("severity", "HIGH"),
            "anomaly_score": spike_result.get("anomaly_score")
        })
        
    for f in integrity_result.get("flags", []):
        flags.append(f)
        
    if digital_result.get("anomaly"):
        flags.append({
            "type": "digital_inflation",
            "severity": digital_result.get("severity", "MEDIUM"),
            "anomaly_score": digital_result.get("deviation")
        })
        
    try:
        fraud_flags = [FraudFlag(**f) for f in flags]
    except Exception as e:
        logger.error(f"FraudFlag construction error: {e}")
        fraud_flags = []

    return FraudCheckResponse(
        trader_id=request.trader_id,
        fraud_flags=fraud_flags,
        expense_anomaly=expense_result.get("anomaly", False),
        expense_flag=expense_result.get("flag", "ok"),
        flag_count=len(flags) + (1 if expense_result.get("anomaly") else 0),
        integrity_score=integrity_result.get("integrity_score", 1.0),
        penalty_multiplier=multiplier
    )
