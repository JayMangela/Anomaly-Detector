import datetime
from typing import Optional
from sqlalchemy import String, Float, DateTime, Index, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.database import Base

def utc_now() -> datetime.datetime:
    return datetime.datetime.now(datetime.timezone.utc)

class Log(Base):
    __tablename__ = "logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True, autoincrement=True)
    timestamp: Mapped[datetime.datetime] = mapped_column(DateTime, nullable=False, index=True)
    source_ip: Mapped[str] = mapped_column(String(45), nullable=False, index=True)
    event_type: Mapped[str] = mapped_column(String(50), nullable=False, default="API_REQUEST", index=True)
    endpoint: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    method: Mapped[str] = mapped_column(String(10), nullable=False, default="GET")
    status_code: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    severity: Mapped[str] = mapped_column(String(20), nullable=False, default="INFO", index=True)
    response_time_ms: Mapped[float] = mapped_column(Float, nullable=False)
    message: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=utc_now, nullable=False)

    # 1-to-1 or 1-to-0 relationship with Anomaly
    anomaly: Mapped[Optional["Anomaly"]] = relationship("Anomaly", back_populates="log", uselist=False, cascade="all, delete-orphan")

    __table_args__ = (
        Index("idx_log_timestamp_severity", "timestamp", "severity"),
        Index("idx_log_source_status", "source_ip", "status_code"),
    )
