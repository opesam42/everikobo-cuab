from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel
from auth.api_key import verify_api_key
from services.score_service import compute_everiscore
from models import *
from logger import logger

load_dotenv()

app = FastAPI(
    title="EveriKobo ML API",
    description="A simple FastAPI service for EveriKobo machine learning operations.",
    version="0.1.0",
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


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
