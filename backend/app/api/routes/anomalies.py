import json
import logging
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.services.anomaly_service import anomaly_service
from app.schemas.anomaly import AnomalyResponse, AIExplainResponse
from app.api.routes.logs import serialize_log

logger = logging.getLogger("smart_log_analyzer.api.anomalies")
router = APIRouter(prefix="/api/anomalies", tags=["Anomalies"])

def serialize_anomaly(anomaly) -> AnomalyResponse:
    signals = json.loads(anomaly.detection_signals) if anomaly.detection_signals else []
    log_data = serialize_log(anomaly.log) if anomaly.log else None

    return AnomalyResponse(
        id=anomaly.id,
        log_id=anomaly.log_id,
        anomaly_score=anomaly.anomaly_score,
        anomaly_category=anomaly.anomaly_category or "General Anomaly",
        detection_signals=signals,
        detected_at=anomaly.detected_at,
        ai_explanation=anomaly.ai_explanation,
        likely_root_cause=anomaly.likely_root_cause,
        recommended_action=anomaly.recommended_action,
        ai_generated_at=anomaly.ai_generated_at,
        log=log_data
    )

@router.get("", response_model=List[AnomalyResponse])
def get_anomalies(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    category: Optional[str] = Query(None, description="Filter by anomaly category"),
    db: Session = Depends(get_db)
):
    """Lists all programmatically flagged anomalies with scores and detection signals."""
    anomalies, _ = anomaly_service.get_anomalies(
        db=db,
        page=page,
        page_size=page_size,
        category=category
    )
    return [serialize_anomaly(a) for a in anomalies]

@router.get("/{anomaly_id}", response_model=AnomalyResponse)
def get_anomaly(anomaly_id: int, db: Session = Depends(get_db)):
    """Fetches details of a single flagged anomaly."""
    anomaly = anomaly_service.get_anomaly_by_id(db, anomaly_id)
    if not anomaly:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Anomaly with ID {anomaly_id} not found."
        )
    return serialize_anomaly(anomaly)

@router.post("/{anomaly_id}/explain", response_model=AIExplainResponse)
async def explain_anomaly(
    anomaly_id: int,
    force_refresh: bool = Query(False, description="Re-generate fresh AI analysis even if cached"),
    db: Session = Depends(get_db)
):
    """
    Triggers AI root cause analysis and recommendation generation for an ALREADY DETECTED anomaly.
    AI is strictly prohibited from deciding anomaly status; it only interprets detected signals.
    """
    try:
        result = await anomaly_service.explain_anomaly(db, anomaly_id, force_refresh=force_refresh)
        return AIExplainResponse(**result)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except Exception as e:
        logger.error(f"Error generating AI explanation for anomaly {anomaly_id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate AI explanation. Check backend logs or AI configuration."
        )
