import json
import logging
from pathlib import Path
from typing import List, Dict, Any, Optional, Tuple
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, desc

from app.models.log import Log
from app.models.anomaly import Anomaly
from app.detection.anomaly_detector import AnomalyDetector
from app.utils.validation import validate_and_parse_csv_content
from app.core.config import DATA_DIR

logger = logging.getLogger("smart_log_analyzer.log_service")

class LogService:
    def __init__(self):
        self.detector = AnomalyDetector()

    def process_and_ingest(
        self,
        db: Session,
        valid_records: List[Dict[str, Any]],
        batch_size: int = 1000
    ) -> Tuple[int, int]:
        """
        Persists validated log records, runs the programmatic anomaly detector,
        and persists detected anomalies with their scores and signals.
        """
        if not valid_records:
            return 0, 0

        total_inserted = 0
        total_anomalies = 0

        # Step 1: Run algorithmic anomaly detection across the dataset batch
        logger.info(f"Running programmatic anomaly detection on {len(valid_records)} log records...")
        detection_results = self.detector.detect(valid_records)

        # Step 2: Insert Logs and Anomalies in efficient transactions
        log_objects = []
        for rec in valid_records:
            log_obj = Log(
                timestamp=rec["timestamp"],
                source_ip=rec["source_ip"],
                event_type=rec.get("event_type", "API_REQUEST"),
                endpoint=rec["endpoint"],
                method=rec.get("method", "GET"),
                status_code=rec["status_code"],
                severity=rec.get("severity", "INFO"),
                response_time_ms=rec["response_time_ms"],
                message=rec.get("message")
            )
            log_objects.append(log_obj)

        db.bulk_save_objects(log_objects, return_defaults=True)
        db.commit()

        # Step 3: Insert Flagged Anomalies matching persisted Log IDs
        anomaly_objects = []
        for i, det in enumerate(detection_results):
            if det.get("is_anomaly", False):
                created_log = log_objects[i]
                signals = det.get("detection_signals", [])
                anomaly_obj = Anomaly(
                    log_id=created_log.id,
                    anomaly_score=det["anomaly_score"],
                    anomaly_category=det.get("anomaly_category", "General Anomaly"),
                    detection_signals=json.dumps(signals)
                )
                anomaly_objects.append(anomaly_obj)

        if anomaly_objects:
            db.bulk_save_objects(anomaly_objects)
            db.commit()
            total_anomalies = len(anomaly_objects)

        total_inserted = len(log_objects)
        logger.info(f"Ingestion complete: {total_inserted} logs saved, {total_anomalies} anomalies flagged.")
        return total_inserted, total_anomalies

    def ingest_csv(self, db: Session, csv_content: str) -> Dict[str, Any]:
        """Validates and ingests raw CSV text."""
        valid_records, invalid_records = validate_and_parse_csv_content(csv_content)
        
        inserted_count, anomaly_count = self.process_and_ingest(db, valid_records)

        return {
            "total_rows": len(valid_records) + len(invalid_records),
            "valid_rows": len(valid_records),
            "invalid_rows": len(invalid_records),
            "anomalies_detected": anomaly_count,
            "errors": invalid_records[:25]  # Sample first 25 errors for UI display
        }

    def load_demo_dataset(self, db: Session) -> Dict[str, Any]:
        """Loads sample_logs.csv from the data directory."""
        demo_file = DATA_DIR / "sample_logs.csv"
        if not demo_file.exists():
            # If not yet generated, trigger generator
            from data.generate_synthetic_logs import generate_logs
            generate_logs(str(demo_file))

        with open(demo_file, "r", encoding="utf-8") as f:
            content = f.read()

        return self.ingest_csv(db, content)

    def get_logs(
        self,
        db: Session,
        page: int = 1,
        page_size: int = 50,
        severity: Optional[str] = None,
        is_anomaly: Optional[bool] = None,
        source_ip: Optional[str] = None,
        status_code: Optional[int] = None,
        endpoint: Optional[str] = None,
        search: Optional[str] = None
    ) -> Tuple[List[Log], int]:
        """Fetches paginated and filtered logs with associated anomaly details."""
        query = db.query(Log).options(joinedload(Log.anomaly))

        if severity:
            query = query.filter(Log.severity == severity.upper())
        if source_ip:
            query = query.filter(Log.source_ip.ilike(f"%{source_ip}%"))
        if status_code:
            query = query.filter(Log.status_code == status_code)
        if endpoint:
            query = query.filter(Log.endpoint.ilike(f"%{endpoint}%"))
        if search:
            search_pattern = f"%{search}%"
            query = query.filter(
                (Log.message.ilike(search_pattern)) |
                (Log.endpoint.ilike(search_pattern)) |
                (Log.source_ip.ilike(search_pattern)) |
                (Log.event_type.ilike(search_pattern))
            )
        if is_anomaly is not None:
            if is_anomaly:
                query = query.join(Log.anomaly)
            else:
                query = query.outerjoin(Log.anomaly).filter(Anomaly.id.is_(None))

        total = query.count()
        logs = query.order_by(desc(Log.timestamp)).offset((page - 1) * page_size).limit(page_size).all()

        return logs, total

    def get_log_by_id(self, db: Session, log_id: int) -> Optional[Log]:
        return db.query(Log).options(joinedload(Log.anomaly)).filter(Log.id == log_id).first()

    def clear_database(self, db: Session) -> None:
        """Clears all logs and anomalies."""
        db.query(Anomaly).delete()
        db.query(Log).delete()
        db.commit()

log_service = LogService()
