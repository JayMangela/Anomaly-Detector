import logging
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.services.dashboard_service import dashboard_service
from app.schemas.dashboard import DashboardData

logger = logging.getLogger("smart_log_analyzer.api.dashboard")
router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

@router.get("/stats", response_model=DashboardData)
def get_dashboard_data(db: Session = Depends(get_db)):
    """Retrieves full aggregated statistics, timeline, and anomaly distribution for the dashboard."""
    return dashboard_service.get_dashboard_summary(db)
