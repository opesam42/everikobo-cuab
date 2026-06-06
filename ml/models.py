from typing import List, Optional

from pydantic import BaseModel


class ScoreSignals(BaseModel):
    volatility_score: float
    trend_score: float
    consistency_score: float
    gross_margin_score: float


class ScoreResponse(BaseModel):
    trader_id: str
    everiscore: Optional[float]
    tier: str
    tax_status: Optional[str]
    annualised_turnover: Optional[float] = None
    eligible: bool
    ineligible_reason: Optional[str] = None
    signals: Optional[ScoreSignals] = None


class ScoreRequest(BaseModel):
    trader_id: str
    daily_revenues: List[float]
    total_revenue: float
    total_cogs: float
    total_expenses: float
    consistency_ratio: float
    days_tracked: int


# --- Fraud Check Models/Schema ---

class UploadRecord(BaseModel):
    transaction_date: str
    uploaded_at: str

class DigitalPaymentSource(BaseModel):
    """
    Represents digital inflow data from any open banking or payment provider.
    The caller decides which providers to include —  Mono, Okra, 
    direct bank, or any future integration. The fraud check engine 
    aggregates them without caring about the source names.
    """
    provider: str          # e.g. "mono", "okra", "gtbank_direct"
    daily_avg: float       # average daily inflow in Naira from this provider
    days_with_data: int    # how many days of data this provider covers

class FraudCheckRequest(BaseModel):
    trader_id: str
    daily_revenues: List[float]
    total_revenue: float
    total_expenses: float
    trader_category: str = "general_trade"
    upload_history: List[UploadRecord]
    notebook_revenue_daily_avg: float
    digital_payment_sources: List[DigitalPaymentSource] = []


class FraudFlag(BaseModel):
    type: str
    severity: str
    anomaly_score: Optional[float] = None
    days_gap: Optional[int] = None
    transaction_date: Optional[str] = None
    uploaded_at: Optional[str] = None
    unique_dates_claimed: Optional[int] = None

class FraudCheckResponse(BaseModel):
    trader_id: str
    fraud_flags: List[FraudFlag]
    expense_anomaly: bool
    expense_flag: str
    flag_count: int
    integrity_score: float
    penalty_multiplier: float