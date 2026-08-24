import datetime
from typing import Optional, List, Any, Dict
from pydantic import BaseModel, Field, ConfigDict

class LogBase(BaseModel):
    timestamp: datetime.datetime
    source_ip: str = Field(..., max_length=45)
    event_type: str = Field(default="API_REQUEST", max_length=50)
    endpoint: str = Field(..., max_length=255)
    method: str = Field(default="GET", max_length=10)
    status_code: int = Field(..., ge=100, le=599)
    severity: str = Field(default="INFO", max_length=20)
    response_time_ms: float = Field(..., ge=0)
    message: Optional[str] = Field(default=None, max_length=500)

class LogCreate(LogBase):
    pass

class AnomalyBrief(BaseModel):
    id: int
    anomaly_score: float
    anomaly_category: Optional[str] = "General Anomaly"
    detection_signals: List[str] = []
    has_ai_explanation: bool = False
    ai_explanation: Optional[str] = None
    likely_root_cause: Optional[str] = None
    recommended_action: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class LogResponse(LogBase):
    id: int
    created_at: datetime.datetime
    anomaly: Optional[AnomalyBrief] = None
    is_anomaly: bool = False

    model_config = ConfigDict(from_attributes=True)

class PaginatedLogsResponse(BaseModel):
    total: int
    page: int
    page_size: int
    total_pages: int
    items: List[LogResponse]

class LogUploadStats(BaseModel):
    total_rows: int
    valid_rows: int
    invalid_rows: int
    anomalies_detected: int
    errors: List[Dict[str, Any]] = []
