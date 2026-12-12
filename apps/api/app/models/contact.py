from datetime import datetime, timezone
from typing import Optional
from uuid import UUID, uuid4

from sqlalchemy import Column, DateTime, JSON
from sqlalchemy.dialects.postgresql import JSONB
from sqlmodel import Field, SQLModel

from app.models.enums import ChannelType

JSON_VARIANT = JSON().with_variant(JSONB(), "postgresql")


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class Contact(SQLModel, table=True):
    """Ficha persistente do cliente (WhatsApp ou Instagram) compartilhada pela equipe."""

    __tablename__ = "contacts"

    id: UUID = Field(default_factory=uuid4, primary_key=True, index=True)
    name: str = Field(default="Novo Cliente", max_length=140)
    phone: Optional[str] = Field(default=None, max_length=40, index=True)
    instagram_handle: Optional[str] = Field(default=None, max_length=100, index=True)
    email: Optional[str] = Field(default=None, max_length=150)
    origin_channel: ChannelType = Field(default=ChannelType.WHATSAPP, index=True)
    tags: list[str] = Field(
        default_factory=list,
        sa_column=Column(JSON_VARIANT, nullable=False),
    )
    notes: str = Field(default="")
    created_at: datetime = Field(
        default_factory=utc_now,
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )
    updated_at: datetime = Field(
        default_factory=utc_now,
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )
