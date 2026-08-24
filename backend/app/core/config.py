import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

# Root directory of the repository
BASE_DIR = Path(__file__).resolve().parent.parent.parent.parent
BACKEND_DIR = BASE_DIR / "backend"
DATA_DIR = BASE_DIR / "data"

class Settings(BaseSettings):
    PROJECT_NAME: str = "Smart Log Analyzer & Anomaly Detector"
    ENVIRONMENT: str = "development"
    PORT: int = 8000
    HOST: str = "0.0.0.0"
    
    # Database
    DATABASE_URL: str = f"sqlite:///{BACKEND_DIR}/smart_logs.db"
    
    # CORS
    FRONTEND_URL: str = "http://localhost:5173"
    
    # AI Configuration (Optional / Graceful degradation)
    AI_PROVIDER: str = "gemini"  # "gemini" or "openai"
    AI_API_KEY: str = ""
    AI_BASE_URL: str = "https://api.openai.com/v1"
    AI_MODEL: str = "gemini-1.5-flash"
    AI_TIMEOUT_SECONDS: int = 15

    model_config = SettingsConfigDict(
        env_file=(str(BASE_DIR / ".env"), str(BACKEND_DIR / ".env")),
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()
