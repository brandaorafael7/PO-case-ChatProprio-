from datetime import datetime, timezone
from typing import Any

from sqlalchemy import Column, DateTime, JSON
from sqlalchemy.dialects.postgresql import JSONB
from sqlmodel import Field, SQLModel

JSON_VARIANT = JSON().with_variant(JSONB(), "postgresql")


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class BotConfig(SQLModel, table=True):
    """Configuração editável do chatbot de triagem do ChatProprio."""

    __tablename__ = "bot_configs"

    id: int = Field(default=1, primary_key=True)
    company_name: str = Field(default="ChatProprio", max_length=120)
    is_active: bool = Field(default=True)
    welcome_message: str
    menu_options: list[dict[str, Any]] = Field(
        default_factory=list,
        sa_column=Column(JSON_VARIANT, nullable=False),
    )
    handoff_message: str
    offline_message: str
    updated_at: datetime = Field(
        default_factory=utc_now,
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )
