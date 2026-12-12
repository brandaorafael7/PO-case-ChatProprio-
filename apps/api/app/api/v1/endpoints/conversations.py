from datetime import datetime, timezone
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user
from app.db.session import get_db
from app.models.contact import Contact
from app.models.conversation import Conversation, Message
from app.models.enums import (
    ChannelType,
    ConversationStatus,
    MessageType,
    SenderType,
)
from app.models.user import User
from app.schemas.chatproprio import (
    AgentMessageCreateRequest,
    CloseConversationRequest,
    ConversationDetailRead,
    ConversationListResponse,
    ConversationRead,
    InboxCounts,
    MessageRead,
    TransferConversationRequest,
)
from app.services.channels.channel_adapter import ChannelOutboundService
from app.services.chat.inbound_service import serialize_conversation
from app.services.routing.ws_manager import ws_manager

router = APIRouter(prefix="/conversations", tags=["Central de Atendimentos"])

OUTCOME_LABELS = {
    "VENDA_FECHADA": "Venda Fechada",
    "ORCAMENTO_ENVIADO": "Orçamento Enviado",
    "EM_NEGOCIACAO": "Em Negociação",
    "DUVIDA_ATENDIDA": "Dúvida Atendida",
    "SEM_RETORNO": "Sem Retorno",
}


async def _compute_counts(db: AsyncSession, user_id: UUID) -> InboxCounts:
    res = await db.execute(select(Conversation.status, Conversation.assigned_user_id))
    rows = res.all()
    queue = sum(1 for st, _ in rows if st in (ConversationStatus.WAITING_AGENT, ConversationStatus.BOT_TRIAGE))
    mine = sum(1 for st, uid in rows if st == ConversationStatus.IN_PROGRESS and uid == user_id)
    all_active = sum(1 for st, _ in rows if st != ConversationStatus.CLOSED)
    closed = sum(1 for st, _ in rows if st == ConversationStatus.CLOSED)
    return InboxCounts(queue=queue, mine=mine, all_active=all_active, closed=closed)


@router.get("", response_model=ConversationListResponse)
async def list_conversations(
    tab: str = Query(default="queue", pattern="^(queue|mine|all|closed)$"),
    channel: Optional[ChannelType] = Query(default=None),
    search: Optional[str] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ConversationListResponse:
    stmt = select(Conversation, Contact).join(Contact, Contact.id == Conversation.contact_id)

    if tab == "queue":
        stmt = stmt.where(
            Conversation.status.in_([ConversationStatus.WAITING_AGENT, ConversationStatus.BOT_TRIAGE])
        )
    elif tab == "mine":
        stmt = stmt.where(
            Conversation.status == ConversationStatus.IN_PROGRESS,
            Conversation.assigned_user_id == current_user.id,
        )
    elif tab == "all":
        stmt = stmt.where(Conversation.status != ConversationStatus.CLOSED)
    elif tab == "closed":
        stmt = stmt.where(Conversation.status == ConversationStatus.CLOSED)

    if channel is not None:
        stmt = stmt.where(Conversation.channel == channel)

    if search and search.strip():
        q = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Contact.name.ilike(q),
                Contact.phone.ilike(q),
                Contact.instagram_handle.ilike(q),
                Conversation.subject.ilike(q),
                Conversation.last_message_preview.ilike(q),
            )
        )

    stmt = stmt.order_by(Conversation.last_message_at.desc())
    res = await db.execute(stmt)
    rows = res.all()

    user_ids = {conv.assigned_user_id for conv, _ in rows if conv.assigned_user_id}
    users_map: dict[UUID, User] = {}
    if user_ids:
        u_res = await db.execute(select(User).where(User.id.in_(user_ids)))
        users_map = {u.id: u for u in u_res.scalars().all()}

    items = [
        await serialize_conversation(
            db,
            conv,
            contact=contact,
            assigned_user=users_map.get(conv.assigned_user_id) if conv.assigned_user_id else None,
        )
        for conv, contact in rows
    ]
    counts = await _compute_counts(db, current_user.id)
    return ConversationListResponse(items=items, counts=counts)


@router.get("/{conversation_id}", response_model=ConversationDetailRead)
async def get_conversation_detail(
    conversation_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ConversationDetailRead:
    conv = await db.get(Conversation, conversation_id)
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversa não encontrada.")

    msgs_res = await db.execute(
        select(Message)
        .where(Message.conversation_id == conversation_id)
        .order_by(Message.created_at.asc())
    )
    messages = list(msgs_res.scalars().all())
    conv_read = await serialize_conversation(db, conv)
    return ConversationDetailRead(
        **conv_read.model_dump(),
        messages=[MessageRead.model_validate(m) for m in messages],
    )


@router.post("/{conversation_id}/read", response_model=ConversationRead)
async def mark_conversation_read(
    conversation_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ConversationRead:
    conv = await db.get(Conversation, conversation_id)
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversa não encontrada.")
    if conv.unread_count > 0:
        conv.unread_count = 0
        db.add(conv)
        await db.commit()
        await db.refresh(conv)
    return await serialize_conversation(db, conv)


@router.post("/{conversation_id}/claim", response_model=ConversationRead)
async def claim_conversation(
    conversation_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ConversationRead:
    """Atribui atomicamente uma conversa da fila ao funcionário logado (evita duplicidade)."""
    conv = await db.get(Conversation, conversation_id)
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversa não encontrada.")

    if conv.status == ConversationStatus.CLOSED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Esta conversa já foi finalizada. Reabra para atender novamente.",
        )

    now = datetime.now(timezone.utc)
    stmt = (
        update(Conversation)
        .where(
            Conversation.id == conversation_id,
            Conversation.status.in_([ConversationStatus.WAITING_AGENT, ConversationStatus.BOT_TRIAGE]),
            Conversation.assigned_user_id.is_(None),
        )
        .values(
            assigned_user_id=current_user.id,
            status=ConversationStatus.IN_PROGRESS,
            unread_count=0,
            updated_at=now,
        )
    )
    result = await db.execute(stmt)
    if result.rowcount == 0:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Este atendimento já foi assumido por outro vendedor.",
        )

    sys_msg = Message(
        conversation_id=conversation_id,
        sender_type=SenderType.SYSTEM,
        sender_id=str(current_user.id),
        sender_name="Sistema",
        message_type=MessageType.SYSTEM_ALERT,
        content=f"{current_user.name} assumiu o atendimento.",
        payload={"agent_id": str(current_user.id), "agent_name": current_user.name},
        is_internal=False,
        created_at=now,
    )
    db.add(sys_msg)
    await db.commit()
    await db.refresh(sys_msg)

    conv = await db.get(Conversation, conversation_id)
    assert conv is not None
    conv_read = await serialize_conversation(db, conv, assigned_user=current_user)
    msg_read = MessageRead.model_validate(sys_msg)

    event = {
        "event": "CONVERSATION_CLAIMED",
        "conversation_id": str(conv.id),
        "conversation": conv_read.model_dump(mode="json"),
        "message": msg_read.model_dump(mode="json"),
    }
    await ws_manager.broadcast_inbox(event)
    await ws_manager.broadcast_conversation(conv.id, event)
    return conv_read


@router.post("/{conversation_id}/messages", response_model=MessageRead, status_code=status.HTTP_201_CREATED)
async def send_agent_message(
    conversation_id: UUID,
    payload: AgentMessageCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> MessageRead:
    conv = await db.get(Conversation, conversation_id)
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversa não encontrada.")
    if conv.status == ConversationStatus.CLOSED and not payload.is_internal:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Conversa finalizada. Reabra o atendimento para responder ao cliente.",
        )

    now = datetime.now(timezone.utc)
    # Se estiver na fila e o vendedor enviar resposta pública, assume automaticamente de forma atômica
    if not payload.is_internal and conv.assigned_user_id is None:
        conv.assigned_user_id = current_user.id
        conv.status = ConversationStatus.IN_PROGRESS

    msg = Message(
        conversation_id=conv.id,
        sender_type=SenderType.AGENT,
        sender_id=str(current_user.id),
        sender_name=current_user.name,
        message_type=MessageType.INTERNAL_NOTE if payload.is_internal else MessageType.TEXT,
        content=payload.content.strip(),
        payload={},
        is_internal=payload.is_internal,
        created_at=now,
    )
    db.add(msg)

    if not payload.is_internal:
        conv.last_message_preview = payload.content.strip()[:280]
        conv.last_message_at = now
        conv.unread_count = 0
    conv.updated_at = now
    db.add(conv)
    await db.commit()
    await db.refresh(msg)
    await db.refresh(conv)

    contact = await db.get(Contact, conv.contact_id)
    outbound_info = None
    if not payload.is_internal and contact is not None:
        outbound_info = await ChannelOutboundService.dispatch(conv, contact, msg)
        msg.payload = {"delivery": outbound_info}
        db.add(msg)
        await db.commit()
        await db.refresh(msg)

    conv_read = await serialize_conversation(db, conv, contact=contact)
    msg_read = MessageRead.model_validate(msg)

    event = {
        "event": "NEW_MESSAGE",
        "conversation_id": str(conv.id),
        "conversation": conv_read.model_dump(mode="json"),
        "message": msg_read.model_dump(mode="json"),
    }
    await ws_manager.broadcast_inbox(event)
    if not payload.is_internal:
        await ws_manager.broadcast_conversation(conv.id, event)
    return msg_read


@router.post("/{conversation_id}/transfer", response_model=ConversationRead)
async def transfer_conversation(
    conversation_id: UUID,
    payload: TransferConversationRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ConversationRead:
    conv = await db.get(Conversation, conversation_id)
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversa não encontrada.")

    now = datetime.now(timezone.utc)
    target_user: Optional[User] = None
    if payload.return_to_queue or payload.target_user_id is None:
        conv.assigned_user_id = None
        conv.status = ConversationStatus.WAITING_AGENT
        sys_text = f"{current_user.name} devolveu o atendimento para a fila compartilhada."
    else:
        target_user = await db.get(User, payload.target_user_id)
        if not target_user or not target_user.is_active:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Funcionário de destino não encontrado.")
        conv.assigned_user_id = target_user.id
        conv.status = ConversationStatus.IN_PROGRESS
        sys_text = f"{current_user.name} transferiu o atendimento para {target_user.name}."

    if payload.note and payload.note.strip():
        sys_text += f" Obs: {payload.note.strip()}"

    conv.updated_at = now
    sys_msg = Message(
        conversation_id=conv.id,
        sender_type=SenderType.SYSTEM,
        sender_id=str(current_user.id),
        sender_name="Sistema",
        message_type=MessageType.SYSTEM_ALERT,
        content=sys_text,
        payload={
            "transferred_by": current_user.name,
            "target_user_id": str(target_user.id) if target_user else None,
            "target_user_name": target_user.name if target_user else None,
        },
        is_internal=True,
        created_at=now,
    )
    db.add(conv)
    db.add(sys_msg)
    await db.commit()
    await db.refresh(conv)
    await db.refresh(sys_msg)

    conv_read = await serialize_conversation(db, conv, assigned_user=target_user)
    msg_read = MessageRead.model_validate(sys_msg)
    event = {
        "event": "CONVERSATION_TRANSFERRED",
        "conversation_id": str(conv.id),
        "conversation": conv_read.model_dump(mode="json"),
        "message": msg_read.model_dump(mode="json"),
    }
    await ws_manager.broadcast_inbox(event)
    return conv_read


@router.post("/{conversation_id}/close", response_model=ConversationRead)
async def close_conversation(
    conversation_id: UUID,
    payload: CloseConversationRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ConversationRead:
    conv = await db.get(Conversation, conversation_id)
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversa não encontrada.")

    now = datetime.now(timezone.utc)
    outcome_label = OUTCOME_LABELS.get(payload.outcome.value, payload.outcome.value)
    conv.status = ConversationStatus.CLOSED
    conv.closed_outcome = payload.outcome.value
    conv.closing_notes = payload.closing_notes.strip() if payload.closing_notes else None
    conv.unread_count = 0
    conv.last_message_preview = f"Atendimento finalizado ({outcome_label})."
    conv.last_message_at = now
    conv.updated_at = now
    if conv.assigned_user_id is None:
        conv.assigned_user_id = current_user.id

    sys_content = f"Atendimento finalizado por {current_user.name} ({outcome_label})."
    if conv.closing_notes:
        sys_content += f" {conv.closing_notes}"

    sys_msg = Message(
        conversation_id=conv.id,
        sender_type=SenderType.SYSTEM,
        sender_id=str(current_user.id),
        sender_name="Sistema",
        message_type=MessageType.SYSTEM_ALERT,
        content=sys_content,
        payload={"outcome": payload.outcome.value},
        is_internal=False,
        created_at=now,
    )
    db.add(conv)
    db.add(sys_msg)
    await db.commit()
    await db.refresh(conv)
    await db.refresh(sys_msg)

    conv_read = await serialize_conversation(db, conv)
    msg_read = MessageRead.model_validate(sys_msg)
    event = {
        "event": "CONVERSATION_CLOSED",
        "conversation_id": str(conv.id),
        "conversation": conv_read.model_dump(mode="json"),
        "message": msg_read.model_dump(mode="json"),
    }
    await ws_manager.broadcast_inbox(event)
    await ws_manager.broadcast_conversation(conv.id, event)
    return conv_read


@router.post("/{conversation_id}/reopen", response_model=ConversationRead)
async def reopen_conversation(
    conversation_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ConversationRead:
    conv = await db.get(Conversation, conversation_id)
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversa não encontrada.")

    now = datetime.now(timezone.utc)
    conv.status = ConversationStatus.IN_PROGRESS
    conv.assigned_user_id = current_user.id
    conv.closed_outcome = None
    conv.closing_notes = None
    conv.updated_at = now

    sys_msg = Message(
        conversation_id=conv.id,
        sender_type=SenderType.SYSTEM,
        sender_id=str(current_user.id),
        sender_name="Sistema",
        message_type=MessageType.SYSTEM_ALERT,
        content=f"Atendimento reaberto por {current_user.name}.",
        payload={},
        is_internal=False,
        created_at=now,
    )
    db.add(conv)
    db.add(sys_msg)
    await db.commit()
    await db.refresh(conv)
    await db.refresh(sys_msg)

    conv_read = await serialize_conversation(db, conv, assigned_user=current_user)
    msg_read = MessageRead.model_validate(sys_msg)
    event = {
        "event": "CONVERSATION_REOPENED",
        "conversation_id": str(conv.id),
        "conversation": conv_read.model_dump(mode="json"),
        "message": msg_read.model_dump(mode="json"),
    }
    await ws_manager.broadcast_inbox(event)
    await ws_manager.broadcast_conversation(conv.id, event)
    return conv_read
