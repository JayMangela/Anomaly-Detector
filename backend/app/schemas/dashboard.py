from typing import List, Dict, Any
from pydantic import BaseModel

class DashboardStats(BaseModel):
    total_logs: int
    total_anomalies: int
    anomaly_rate: float
    critical_events: int
    avg_response_time_ms: float
    error_rate: float

class TimelinePoint(BaseModel):
    timestamp: str
    total_logs: int
    anomalies: int
    errors: int
    avg_response_time: float

class AnomalyDistributionItem(BaseModel):
    name: str
    count: int
    percentage: float
    color: str

class DashboardData(BaseModel):
    stats: DashboardStats
    timeline: List[TimelinePoint]
    distribution: List[AnomalyDistributionItem]
    recent_anomalies: List[Dict[str, Any]]
