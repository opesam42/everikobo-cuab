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