import json
import logging
from typing import Dict, Any, List
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, desc, case
from datetime import datetime

from app.models.log import Log
from app.models.anomaly import Anomaly

logger = logging.getLogger("smart_log_analyzer.dashboard_service")

CATEGORY_COLORS = {
    "Latency Spike": "#F59E0B",
    "5xx Outage Cascade": "#EF4444",
    "Traffic Burst / Abuse": "#3B82F6",
    "Authentication Abuse": "#8B5CF6",
    "Restricted Endpoint Probe": "#EC4899",
    "System Outlier": "#10B981",
    "Multi-Signal Anomaly": "#F97316",
    "Statistical Outlier": "#6B7280",
    "General Anomaly": "#64748B"
}

class DashboardService:
    def get_dashboard_summary(self, db: Session) -> Dict[str, Any]:
        total_logs = db.query(func.count(Log.id)).scalar() or 0
        total_anomalies = db.query(func.count(Anomaly.id)).scalar() or 0
        
        if total_logs == 0:
            return {
                "stats": {
                    "total_logs": 0,
                    "total_anomalies": 0,
                    "anomaly_rate": 0.0,
                    "critical_events": 0,
                    "avg_response_time_ms": 0.0,
                    "error_rate": 0.0
                },
                "timeline": [],
                "distribution": [],
                "recent_anomalies": []
            }

        critical_events = db.query(func.count(Log.id)).filter(
            Log.severity.in_(["CRITICAL", "FATAL", "ERROR"])
        ).scalar() or 0

        avg_rt = db.query(func.avg(Log.response_time_ms)).scalar() or 0.0
        error_count = db.query(func.count(Log.id)).filter(Log.status_code >= 400).scalar() or 0

        anomaly_rate = round((total_anomalies / total_logs) * 100, 2)
        error_rate = round((error_count / total_logs) * 100, 2)

        # Timeline aggregation (group by hour or minute intervals)
        # Using SQLite strftime for time-bucket grouping
        timeline_query = db.query(
            func.strftime("%Y-%m-%d %H:%M", Log.timestamp).label("bucket"),
            func.count(Log.id).label("total_logs"),
            func.count(Anomaly.id).label("anomalies"),
            func.sum(case((Log.status_code >= 400, 1), else_=0)).label("errors"),
            func.avg(Log.response_time_ms).label("avg_rt")
        ).outerjoin(Log.anomaly).group_by("bucket").order_by("bucket").all()

        timeline = []
        for row in timeline_query:
            timeline.append({
                "timestamp": row.bucket,
                "total_logs": int(row.total_logs),
                "anomalies": int(row.anomalies or 0),
                "errors": int(row.errors or 0),
                "avg_response_time": round(float(row.avg_rt or 0.0), 1)
            })

        # Category distribution
        dist_query = db.query(
            Anomaly.anomaly_category,
            func.count(Anomaly.id).label("count")
        ).group_by(Anomaly.anomaly_category).order_by(desc("count")).all()

        distribution = []
        for cat, cnt in dist_query:
            category_name = cat or "General Anomaly"
            pct = round((cnt / max(total_anomalies, 1)) * 100, 1)
            distribution.append({
                "name": category_name,
                "count": int(cnt),
                "percentage": pct,
                "color": CATEGORY_COLORS.get(category_name, "#64748B")
            })

        # Recent / top anomalies
        recent_anomalies_rows = db.query(Anomaly).options(
            joinedload(Anomaly.log)
        ).order_by(desc(Anomaly.anomaly_score), desc(Anomaly.detected_at)).limit(10).all()

        recent_anomalies = []
        for a in recent_anomalies_rows:
            signals = json.loads(a.detection_signals) if a.detection_signals else []
            recent_anomalies.append({
                "id": a.id,
                "log_id": a.log_id,
                "anomaly_score": a.anomaly_score,
                "anomaly_category": a.anomaly_category,
                "detection_signals": signals,
                "has_ai_explanation": bool(a.ai_explanation),
                "timestamp": a.log.timestamp.isoformat() if a.log else "N/A",
                "source_ip": a.log.source_ip if a.log else "N/A",
                "endpoint": a.log.endpoint if a.log else "N/A",
                "method": a.log.method if a.log else "N/A",
                "status_code": a.log.status_code if a.log else 200,
                "severity": a.log.severity if a.log else "INFO",
                "response_time_ms": a.log.response_time_ms if a.log else 0.0,
                "message": a.log.message if a.log else ""
            })

        return {
            "stats": {
                "total_logs": total_logs,
                "total_anomalies": total_anomalies,
                "anomaly_rate": anomaly_rate,
                "critical_events": critical_events,
                "avg_response_time_ms": round(float(avg_rt), 1),
                "error_rate": error_rate
            },
            "timeline": timeline,
            "distribution": distribution,
            "recent_anomalies": recent_anomalies
        }

dashboard_service = DashboardService()
