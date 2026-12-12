from datetime import datetime, timezone
from typing import Any, Optional
from uuid import UUID, uuid4

from sqlalchemy import Column, DateTime, JSON
from sqlalchemy.dialects.postgresql import JSONB
from sqlmodel import Field, SQLModel

from app.models.enums import ChannelType, ConversationStatus, MessageType, SenderType

JSON_VARIANT = JSON().with_variant(JSONB(), "postgresql")


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class Conversation(SQLModel, table=True):
    """Sessão de atendimento omnichannel (WhatsApp ou Instagram) no ChatProprio."""

    __tablename__ = "conversations"

    id: UUID = Field(default_factory=uuid4, primary_key=True, index=True)
    contact_id: UUID = Field(foreign_key="contacts.id", index=True)
    external_session_id: str = Field(max_length=140, index=True)
    channel: ChannelType = Field(default=ChannelType.WHATSAPP, index=True)
    status: ConversationStatus = Field(default=ConversationStatus.BOT_TRIAGE, index=True)
    subject: Optional[str] = Field(default=None, max_length=160)
    assigned_user_id: Optional[UUID] = Field(default=None, foreign_key="users.id", index=True)
    unread_count: int = Field(default=0)
    last_message_preview: str = Field(default="", max_length=300)
    last_message_at: datetime = Field(
        default_factory=utc_now,
        sa_column=Column(DateTime(timezone=True), nullable=False, index=True),
    )
    closed_outcome: Optional[str] = Field(default=None, max_length=60)
    closing_notes: Optional[str] = Field(default=None)
    created_at: datetime = Field(
        default_factory=utc_now,
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )
    updated_at: datetime = Field(
        default_factory=utc_now,
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )


class Message(SQLModel, table=True):
    """Mensagem trocada em uma conversa (cliente, bot, vendedor, nota interna ou alerta)."""

    __tablename__ = "messages"

    id: UUID = Field(default_factory=uuid4, primary_key=True, index=True)
    conversation_id: UUID = Field(foreign_key="conversations.id", index=True)
    sender_type: SenderType = Field(index=True)
    sender_id: Optional[str] = Field(default=None, max_length=100)
    sender_name: Optional[str] = Field(default=None, max_length=120)
    message_type: MessageType = Field(default=MessageType.TEXT, index=True)
    content: str
    payload: dict[str, Any] = Field(
        default_factory=dict,
        sa_column=Column(JSON_VARIANT, nullable=False),
    )
    is_internal: bool = Field(default=False, index=True)
    created_at: datetime = Field(
        default_factory=utc_now,
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )
