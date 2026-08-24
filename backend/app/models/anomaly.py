import datetime
from typing import Optional
from sqlalchemy import Float, DateTime, Text, ForeignKey, String, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.database import Base

def utc_now() -> datetime.datetime:
    return datetime.datetime.now(datetime.timezone.utc)

class Anomaly(Base):
    __tablename__ = "anomalies"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True, autoincrement=True)
    log_id: Mapped[int] = mapped_column(Integer, ForeignKey("logs.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    anomaly_score: Mapped[float] = mapped_column(Float, nullable=False)
    anomaly_category: Mapped[Optional[str]] = mapped_column(String(50), nullable=True, default="General Anomaly")
    detection_signals: Mapped[str] = mapped_column(Text, nullable=False)
    detected_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=utc_now, nullable=False)
    
    # AI Enrichment fields
    ai_explanation: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    likely_root_cause: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    recommended_action: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    ai_generated_at: Mapped[Optional[datetime.datetime]] = mapped_column(DateTime, nullable=True)

    log: Mapped[Optional["Log"]] = relationship("Log", back_populates="anomaly")
