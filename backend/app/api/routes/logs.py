import json
import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.services.log_service import log_service
from app.schemas.log import PaginatedLogsResponse, LogResponse, LogUploadStats, AnomalyBrief

logger = logging.getLogger("smart_log_analyzer.api.logs")
router = APIRouter(prefix="/api/logs", tags=["Logs"])

def serialize_log(log) -> LogResponse:
    anomaly_brief = None
    if log.anomaly:
        signals = json.loads(log.anomaly.detection_signals) if log.anomaly.detection_signals else []
        anomaly_brief = AnomalyBrief(
            id=log.anomaly.id,
            anomaly_score=log.anomaly.anomaly_score,
            anomaly_category=log.anomaly.anomaly_category or "General Anomaly",
            detection_signals=signals,
            has_ai_explanation=bool(log.anomaly.ai_explanation),
            ai_explanation=log.anomaly.ai_explanation,
            likely_root_cause=log.anomaly.likely_root_cause,
            recommended_action=log.anomaly.recommended_action
        )

    return LogResponse(
        id=log.id,
        timestamp=log.timestamp,
        source_ip=log.source_ip,
        event_type=log.event_type,
        endpoint=log.endpoint,
        method=log.method,
        status_code=log.status_code,
        severity=log.severity,
        response_time_ms=log.response_time_ms,
        message=log.message,
        created_at=log.created_at,
        anomaly=anomaly_brief,
        is_anomaly=bool(log.anomaly)
    )

@router.get("", response_model=PaginatedLogsResponse)
def get_logs(
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(50, ge=1, le=200, description="Items per page"),
    severity: Optional[str] = Query(None, description="Filter by severity (INFO, WARN, ERROR, CRITICAL)"),
    anomaly: Optional[bool] = Query(None, description="Filter only anomalies (true) or normal logs (false)"),
    source_ip: Optional[str] = Query(None, description="Filter by source IP"),
    status_code: Optional[int] = Query(None, description="Filter by HTTP status code"),
    endpoint: Optional[str] = Query(None, description="Filter by endpoint"),
    search: Optional[str] = Query(None, description="Global text search across message, endpoint, and IP"),
    db: Session = Depends(get_db)
):
    """Fetches paginated and filtered logs with embedded anomaly detection metadata."""
    logs, total = log_service.get_logs(
        db=db,
        page=page,
        page_size=page_size,
        severity=severity,
        is_anomaly=anomaly,
        source_ip=source_ip,
        status_code=status_code,
        endpoint=endpoint,
        search=search
    )

    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    items = [serialize_log(l) for l in logs]
    return PaginatedLogsResponse(
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        items=items
    )

@router.get("/{log_id}", response_model=LogResponse)
def get_log(log_id: int, db: Session = Depends(get_db)):
    """Fetches a specific log record by ID."""
    log = log_service.get_log_by_id(db, log_id)
    if not log:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Log with ID {log_id} not found.")
    return serialize_log(log)

@router.post("/upload", response_model=LogUploadStats)
async def upload_logs(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Uploads and ingests a CSV log file with algorithmic anomaly detection."""
    filename = file.filename or ""
    if not filename.endswith((".csv", ".txt")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file format. Please upload a CSV file."
        )

    content_bytes = await file.read()
    try:
        csv_text = content_bytes.decode("utf-8")
    except UnicodeDecodeError:
        csv_text = content_bytes.decode("latin-1")

    stats = log_service.ingest_csv(db, csv_text)
    return stats

@router.post("/demo", response_model=LogUploadStats)
def load_demo_dataset(db: Session = Depends(get_db)):
    """Loads the pre-generated synthetic demo dataset containing realistic anomalies."""
    stats = log_service.load_demo_dataset(db)
    return stats

@router.delete("/clear")
def clear_all_logs(db: Session = Depends(get_db)):
    """Resets and purges all logs and detected anomalies from the database."""
    log_service.clear_database(db)
    return {"message": "All logs and anomalies have been cleared successfully."}
