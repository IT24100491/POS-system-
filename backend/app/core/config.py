import os
import json
from typing import List
from pydantic import BaseModel

class Settings(BaseModel):
    PROJECT_NAME: str = "Enterprise POS System"
    API_V1_STR: str = "/api/v1"
    
    # Database
    POSTGRES_USER: str = os.getenv("POSTGRES_USER", "pos_user")
    POSTGRES_PASSWORD: str = os.getenv("POSTGRES_PASSWORD", "pos_password")
    POSTGRES_DB: str = os.getenv("POSTGRES_DB", "pos_db")
    POSTGRES_HOST: str = os.getenv("POSTGRES_HOST", "localhost")
    POSTGRES_PORT: str = os.getenv("POSTGRES_PORT", "5432")
    
    @property
    def DATABASE_URL(self) -> str:
        if self.POSTGRES_HOST == "db" or os.getenv("DOCKER_ENV") == "true":
            return f"postgresql+psycopg://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        return "sqlite+aiosqlite:///./pos.db"
    
    # Security
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "9a6d0cbf747124e4d5885e3d7a8e96bf16a5efd7e3d162a04554b5dfa0256847")
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "480"))
    
    # CORS
    CORS_ORIGINS: List[str] = json.loads(os.getenv("CORS_ORIGINS", '["http://localhost:5173", "http://localhost", "http://127.0.0.1:5173"]'))
    
    # Seed Details
    INITIAL_ADMIN_EMAIL: str = os.getenv("INITIAL_ADMIN_EMAIL", "admin@pos.com")
    INITIAL_ADMIN_PASSWORD: str = os.getenv("INITIAL_ADMIN_PASSWORD", "AdminPassword123!")
    INITIAL_CASHIER_EMAIL: str = os.getenv("INITIAL_CASHIER_EMAIL", "cashier@pos.com")
    INITIAL_CASHIER_PASSWORD: str = os.getenv("INITIAL_CASHIER_PASSWORD", "CashierPassword123!")

settings = Settings()
