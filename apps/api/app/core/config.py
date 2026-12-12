from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "ChatProprio"
    ENVIRONMENT: str = "development"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = "chatproprio-dev-secret-key-change-in-production"
    ACCESS_TOKEN_EXPIRE_HOURS: int = 12

    # Database (SQLite local zero-config by default; PostgreSQL supported automatically)
    POSTGRES_USER: str = "chatproprio"
    POSTGRES_PASSWORD: str = "chatproprio_secret_2026"
    POSTGRES_DB: str = "chatproprio"
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = 5432
    DATABASE_URL: str = "postgresql+asyncpg://chatproprio:chatproprio_secret_2026@localhost:5432/chatproprio"
    SQLITE_DATABASE_URL: str = "sqlite+aiosqlite:///./chatproprio.db"

    # WhatsApp Integration (META | EVOLUTION | MOCK)
    WHATSAPP_PROVIDER: str = "MOCK"
    WHATSAPP_CLOUD_API_VERSION: str = "v21.0"
    WHATSAPP_PHONE_NUMBER_ID: str = ""
    WHATSAPP_ACCESS_TOKEN: str = ""
    WHATSAPP_VERIFY_TOKEN: str = "chatproprio-whatsapp-verify-token"

    # Evolution API v2 (Optional)
    EVOLUTION_API_URL: str = "http://localhost:8080"
    EVOLUTION_API_KEY: str = ""
    EVOLUTION_INSTANCE: str = "chatproprio-principal"

    # Instagram Direct Integration (META | MOCK)
    INSTAGRAM_PROVIDER: str = "MOCK"
    INSTAGRAM_PAGE_ID: str = ""
    INSTAGRAM_ACCESS_TOKEN: str = ""
    INSTAGRAM_VERIFY_TOKEN: str = "chatproprio-instagram-verify-token"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
