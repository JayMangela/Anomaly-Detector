import json
import logging
from datetime import datetime, timezone
from typing import List, Optional, Tuple, Dict, Any
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import desc

from app.models.anomaly import Anomaly
from app.services.ai_explanation_service import ai_explanation_service

logger = logging.getLogger("smart_log_analyzer.anomaly_service")

class AnomalyService:
    def get_anomalies(
        self,
        db: Session,
        page: int = 1,
        page_size: int = 50,
        category: Optional[str] = None
    ) -> Tuple[List[Anomaly], int]:
        """Returns paginated flagged anomalies sorted by anomaly score."""
        query = db.query(Anomaly).options(joinedload(Anomaly.log))

        if category:
            query = query.filter(Anomaly.anomaly_category == category)

        total = query.count()
        anomalies = query.order_by(desc(Anomaly.anomaly_score), desc(Anomaly.detected_at)).offset((page - 1) * page_size).limit(page_size).all()
        return anomalies, total

    def get_anomaly_by_id(self, db: Session, anomaly_id: int) -> Optional[Anomaly]:
        return db.query(Anomaly).options(joinedload(Anomaly.log)).filter(Anomaly.id == anomaly_id).first()

    def get_anomaly_by_log_id(self, db: Session, log_id: int) -> Optional[Anomaly]:
        return db.query(Anomaly).options(joinedload(Anomaly.log)).filter(Anomaly.log_id == log_id).first()

    async def explain_anomaly(self, db: Session, anomaly_id: int, force_refresh: bool = False) -> Dict[str, Any]:
        """
        Generates and persists an AI root-cause explanation for an already detected anomaly.
        If an explanation was already generated and force_refresh is False, returns the cached explanation.
        """
        anomaly = self.get_anomaly_by_id(db, anomaly_id)
        if not anomaly:
            raise ValueError(f"Anomaly with ID {anomaly_id} not found.")

        # Check cached explanation
        if anomaly.ai_explanation and not force_refresh:
            return {
                "anomaly_id": anomaly.id,
                "log_id": anomaly.log_id,
                "ai_explanation": anomaly.ai_explanation,
                "likely_root_cause": anomaly.likely_root_cause or "N/A",
                "recommended_action": anomaly.recommended_action or "N/A",
                "ai_generated_at": anomaly.ai_generated_at or anomaly.detected_at,
                "provider": "cache",
                "model": "persisted",
                "cached": True
            }

        # Prepare context payload for AIExplanationService
        log = anomaly.log
        log_data = {
            "timestamp": log.timestamp.isoformat() if log and log.timestamp else "N/A",
            "source_ip": str(log.source_ip) if log else "N/A",
            "endpoint": str(log.endpoint) if log else "N/A",
            "method": str(log.method) if log else "GET",
            "status_code": int(log.status_code) if log else 200,
            "severity": str(log.severity) if log else "INFO",
            "response_time_ms": float(log.response_time_ms) if log else 0.0,
            "message": str(log.message) if log and log.message else ""
        }

        signals_str = anomaly.detection_signals if anomaly.detection_signals else "[]"
        try:
            signals = json.loads(signals_str)
        except Exception:
            signals = []

        score_val = float(anomaly.anomaly_score)
        category_val = str(anomaly.anomaly_category or "General Anomaly")

        # Request AI explanation strictly using detected anomaly facts
        ai_result = await ai_explanation_service.explain_anomaly(
            log_data=log_data,
            detection_signals=signals,
            anomaly_score=score_val,
            anomaly_category=category_val
        )

        # Persist explanation to database
        anomaly.ai_explanation = str(ai_result.get("explanation") or "")
        anomaly.likely_root_cause = str(ai_result.get("likely_root_cause") or "")
        anomaly.recommended_action = str(ai_result.get("recommended_action") or "")
        anomaly.ai_generated_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(anomaly)

        return {
            "anomaly_id": anomaly.id,
            "log_id": anomaly.log_id,
            "ai_explanation": anomaly.ai_explanation,
            "likely_root_cause": anomaly.likely_root_cause or "",
            "recommended_action": anomaly.recommended_action or "",
            "ai_generated_at": anomaly.ai_generated_at,
            "provider": str(ai_result.get("provider", "unknown")),
            "model": str(ai_result.get("model", "unknown")),
            "cached": False
        }

anomaly_service = AnomalyService()
