import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, ConfigDict
from app.schemas.log import LogResponse

class AnomalyResponse(BaseModel):
    id: int
    log_id: int
    anomaly_score: float  # Normalized 0.0 to 1.0 (or percentage)
    anomaly_category: Optional[str] = "General Anomaly"
    detection_signals: List[str] = []
    detected_at: datetime.datetime
    ai_explanation: Optional[str] = None
    likely_root_cause: Optional[str] = None
    recommended_action: Optional[str] = None
    ai_generated_at: Optional[datetime.datetime] = None
    log: Optional[LogResponse] = None

    model_config = ConfigDict(from_attributes=True)

class AIExplainResponse(BaseModel):
    anomaly_id: int
    log_id: int
    ai_explanation: str
    likely_root_cause: str
    recommended_action: str
    ai_generated_at: datetime.datetime
    provider: str
    model: str
    cached: bool = False
