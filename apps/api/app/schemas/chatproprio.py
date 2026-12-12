from datetime import datetime
from typing import Any, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import (
    ChannelType,
    CloseOutcome,
    ConversationStatus,
    MessageType,
    SenderType,
    UserRole,
)


# --- Users & Auth ---


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    email: str
    role: UserRole
    department: str
    is_online: bool
    is_active: bool
    created_at: datetime


class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    email: str
    role: UserRole
    department: str
    is_online: bool


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=1)


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead


class UserCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=4, max_length=100)
    role: UserRole = UserRole.AGENT
    department: str = Field(default="Vendas Online", max_length=80)


class UserUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    role: Optional[UserRole] = None
    department: Optional[str] = Field(default=None, max_length=80)
    is_active: Optional[bool] = None
    is_online: Optional[bool] = None
    password: Optional[str] = Field(default=None, min_length=4, max_length=100)


class ToggleOnlineRequest(BaseModel):
    is_online: bool


# --- Contacts ---


class ContactRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    phone: Optional[str] = None
    instagram_handle: Optional[str] = None
    email: Optional[str] = None
    origin_channel: ChannelType
    tags: list[str]
    notes: str
    created_at: datetime
    updated_at: datetime


class ContactUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=140)
    phone: Optional[str] = Field(default=None, max_length=40)
    instagram_handle: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=150)
    tags: Optional[list[str]] = None
    notes: Optional[str] = None


# --- Messages & Conversations ---


class MessageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    conversation_id: UUID
    sender_type: SenderType
    sender_id: Optional[str] = None
    sender_name: Optional[str] = None
    message_type: MessageType
    content: str
    payload: dict[str, Any]
    is_internal: bool
    created_at: datetime


class ConversationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    contact_id: UUID
    external_session_id: str
    channel: ChannelType
    status: ConversationStatus
    subject: Optional[str] = None
    assigned_user_id: Optional[UUID] = None
    unread_count: int
    last_message_preview: str
    last_message_at: datetime
    closed_outcome: Optional[str] = None
    closing_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    contact: ContactRead
    assigned_user: Optional[UserSummary] = None


class ConversationDetailRead(ConversationRead):
    messages: list[MessageRead] = Field(default_factory=list)


class InboxCounts(BaseModel):
    queue: int
    mine: int
    all_active: int
    closed: int


class ConversationListResponse(BaseModel):
    items: list[ConversationRead]
    counts: InboxCounts


class AgentMessageCreateRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=4000)
    is_internal: bool = False


class TransferConversationRequest(BaseModel):
    target_user_id: Optional[UUID] = None
    return_to_queue: bool = False
    note: Optional[str] = Field(default=None, max_length=500)


class CloseConversationRequest(BaseModel):
    outcome: CloseOutcome = CloseOutcome.VENDA_FECHADA
    closing_notes: Optional[str] = Field(default=None, max_length=1000)


# --- Bot Configuration ---


class BotMenuOption(BaseModel):
    id: str = Field(..., min_length=1, max_length=40)
    label: str = Field(..., min_length=1, max_length=80)
    description: str = Field(default="", max_length=160)


class BotConfigRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    company_name: str
    is_active: bool
    welcome_message: str
    menu_options: list[BotMenuOption]
    handoff_message: str
    offline_message: str
    updated_at: datetime


class BotConfigUpdateRequest(BaseModel):
    company_name: str = Field(..., min_length=1, max_length=120)
    is_active: bool
    welcome_message: str = Field(..., min_length=5, max_length=1000)
    menu_options: list[BotMenuOption] = Field(..., min_length=1, max_length=6)
    handoff_message: str = Field(..., min_length=5, max_length=1000)
    offline_message: str = Field(..., min_length=5, max_length=1000)


# --- Inbound Webhooks & Simulator ---


class SimulatorInboundRequest(BaseModel):
    channel: ChannelType
    customer_name: str = Field(..., min_length=1, max_length=120)
    phone: Optional[str] = Field(default=None, max_length=40)
    instagram_handle: Optional[str] = Field(default=None, max_length=100)
    text: str = Field(..., min_length=1, max_length=2000)
    selected_option_id: Optional[str] = None
    force_new_conversation: bool = False


class InboundTurnResponse(BaseModel):
    conversation: ConversationRead
    customer_message: MessageRead
    bot_reply: Optional[MessageRead] = None
    outbound_preview: Optional[dict[str, Any]] = None
