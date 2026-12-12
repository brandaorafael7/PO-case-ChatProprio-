from datetime import datetime, timezone
from typing import Any, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.bot_config import BotConfig
from app.models.contact import Contact
from app.models.conversation import Conversation, Message
from app.models.enums import (
    ChannelType,
    ConversationStatus,
    MessageType,
    SenderType,
)
from app.models.user import User
from app.schemas.chatproprio import ContactRead, ConversationRead, MessageRead, UserSummary
from app.services.channels.channel_adapter import ChannelOutboundService
from app.services.routing.ws_manager import ws_manager


def _clean_phone(phone: Optional[str]) -> Optional[str]:
    if not phone:
        return None
    digits = "".join(ch for ch in phone if ch.isdigit())
    return digits or phone.strip()


def _clean_instagram(handle: Optional[str]) -> Optional[str]:
    if not handle:
        return None
    cleaned = handle.strip().lstrip("@").lower()
    return f"@{cleaned}" if cleaned else None


async def serialize_conversation(
    db: AsyncSession,
    conversation: Conversation,
    contact: Optional[Contact] = None,
    assigned_user: Optional[User] = None,
) -> ConversationRead:
    if contact is None:
        contact = await db.get(Contact, conversation.contact_id)
    if assigned_user is None and conversation.assigned_user_id:
        assigned_user = await db.get(User, conversation.assigned_user_id)

    return ConversationRead(
        id=conversation.id,
        contact_id=conversation.contact_id,
        external_session_id=conversation.external_session_id,
        channel=conversation.channel,
        status=conversation.status,
        subject=conversation.subject,
        assigned_user_id=conversation.assigned_user_id,
        unread_count=conversation.unread_count,
        last_message_preview=conversation.last_message_preview,
        last_message_at=conversation.last_message_at,
        closed_outcome=conversation.closed_outcome,
        closing_notes=conversation.closing_notes,
        created_at=conversation.created_at,
        updated_at=conversation.updated_at,
        contact=ContactRead.model_validate(contact),
        assigned_user=UserSummary.model_validate(assigned_user) if assigned_user else None,
    )


async def get_or_create_bot_config(db: AsyncSession) -> BotConfig:
    cfg = await db.get(BotConfig, 1)
    if cfg:
        return cfg

    cfg = BotConfig(
        id=1,
        company_name="ChatProprio",
        is_active=True,
        welcome_message=(
            "Olá! Bem-vindo(a) ao atendimento da nossa equipe. "
            "Para agilizar seu atendimento, escolha uma das opções abaixo:"
        ),
        menu_options=[
            {
                "id": "vendas",
                "label": "Quero comprar / Orçamento",
                "description": "Falar com um vendedor sobre produtos e valores",
            },
            {
                "id": "duvida",
                "label": "Dúvida sobre produto",
                "description": "Tirar dúvidas técnicas ou disponibilidade",
            },
            {
                "id": "cliente",
                "label": "Já sou cliente / Pedido",
                "description": "Acompanhar pedido ou suporte pós-venda",
            },
        ],
        handoff_message=(
            "Perfeito! Já recebi sua solicitação e coloquei você na fila de atendimento. "
            "Um de nossos vendedores vai te responder aqui em instantes."
        ),
        offline_message=(
            "Recebemos sua mensagem! Nossa equipe está em pausa no momento, "
            "mas sua conversa já ficou na fila prioritária e responderemos assim que voltarmos."
        ),
    )
    db.add(cfg)
    await db.commit()
    await db.refresh(cfg)
    return cfg


def _match_menu_option(
    options: list[dict[str, Any]],
    selected_option_id: Optional[str],
    text: str,
) -> Optional[dict[str, Any]]:
    if selected_option_id:
        clean_id = selected_option_id.replace("OPT:", "").strip().lower()
        for opt in options:
            if str(opt.get("id", "")).lower() == clean_id:
                return opt

    clean_text = text.strip().lower()
    if clean_text.isdigit():
        idx = int(clean_text) - 1
        if 0 <= idx < len(options):
            return options[idx]

    for opt in options:
        opt_id = str(opt.get("id", "")).lower()
        label = str(opt.get("label", "")).lower()
        if clean_text == opt_id or clean_text in label or label in clean_text:
            return opt

    return None


class InboundChatService:
    """Processa toda mensagem recebida (WhatsApp, Instagram ou Simulador) com triagem e broadcast."""

    @classmethod
    async def handle_inbound_message(
        cls,
        db: AsyncSession,
        channel: ChannelType,
        customer_name: str,
        text: str,
        phone: Optional[str] = None,
        instagram_handle: Optional[str] = None,
        selected_option_id: Optional[str] = None,
        force_new_conversation: bool = False,
    ) -> tuple[ConversationRead, MessageRead, Optional[MessageRead], Optional[dict[str, Any]]]:
        now = datetime.now(timezone.utc)
        norm_phone = _clean_phone(phone)
        norm_ig = _clean_instagram(instagram_handle)

        if channel == ChannelType.WHATSAPP:
            session_key = f"wa:{norm_phone or customer_name.lower().replace(' ', '_')}"
        else:
            session_key = f"ig:{norm_ig or customer_name.lower().replace(' ', '_')}"

        # 1. Localiza ou cria Contact
        contact: Optional[Contact] = None
        if channel == ChannelType.WHATSAPP and norm_phone:
            res = await db.execute(select(Contact).where(Contact.phone == norm_phone))
            contact = res.scalars().first()
        elif channel == ChannelType.INSTAGRAM and norm_ig:
            res = await db.execute(select(Contact).where(Contact.instagram_handle == norm_ig))
            contact = res.scalars().first()

        if contact is None:
            contact = Contact(
                name=customer_name.strip() or "Novo Cliente",
                phone=norm_phone,
                instagram_handle=norm_ig,
                origin_channel=channel,
                tags=["Instagram" if channel == ChannelType.INSTAGRAM else "WhatsApp"],
                notes="",
                created_at=now,
                updated_at=now,
            )
            db.add(contact)
            await db.flush()
        else:
            updated = False
            if customer_name.strip() and contact.name in ("Novo Cliente", "Visitante"):
                contact.name = customer_name.strip()
                updated = True
            if norm_phone and not contact.phone:
                contact.phone = norm_phone
                updated = True
            if norm_ig and not contact.instagram_handle:
                contact.instagram_handle = norm_ig
                updated = True
            if updated:
                contact.updated_at = now

        # 2. Localiza conversa ativa ou cria nova
        conversation: Optional[Conversation] = None
        if not force_new_conversation:
            conv_res = await db.execute(
                select(Conversation)
                .where(
                    Conversation.external_session_id == session_key,
                    Conversation.status != ConversationStatus.CLOSED,
                )
                .order_by(Conversation.created_at.desc())
            )
            conversation = conv_res.scalars().first()

        is_new_conversation = conversation is None
        bot_config = await get_or_create_bot_config(db)

        if conversation is None:
            initial_status = (
                ConversationStatus.BOT_TRIAGE if bot_config.is_active else ConversationStatus.WAITING_AGENT
            )
            conversation = Conversation(
                contact_id=contact.id,
                external_session_id=session_key,
                channel=channel,
                status=initial_status,
                unread_count=0,
                last_message_preview=text[:280],
                last_message_at=now,
                created_at=now,
                updated_at=now,
            )
            db.add(conversation)
            await db.flush()

        # 3. Persiste mensagem do cliente
        customer_msg = Message(
            conversation_id=conversation.id,
            sender_type=SenderType.CUSTOMER,
            sender_id=str(contact.id),
            sender_name=contact.name,
            message_type=MessageType.TEXT,
            content=text.strip(),
            payload={"selected_option_id": selected_option_id} if selected_option_id else {},
            is_internal=False,
            created_at=now,
        )
        db.add(customer_msg)

        conversation.unread_count += 1
        conversation.last_message_preview = text.strip()[:280]
        conversation.last_message_at = now
        conversation.updated_at = now

        # 4. Máquina de estado do chatbot de triagem
        bot_reply_msg: Optional[Message] = None
        outbound_preview: Optional[dict[str, Any]] = None
        entered_queue = False

        if bot_config.is_active and conversation.status == ConversationStatus.BOT_TRIAGE:
            # Verifica se o menu de boas-vindas já foi enviado nessa conversa
            existing_menu_res = await db.execute(
                select(Message).where(
                    Message.conversation_id == conversation.id,
                    Message.message_type == MessageType.MENU_OPTIONS,
                )
            )
            menu_already_sent = existing_menu_res.scalars().first() is not None

            matched_opt = _match_menu_option(bot_config.menu_options, selected_option_id, text)

            if not menu_already_sent and not selected_option_id:
                # Primeiro contato: envia boas-vindas + opções
                bot_reply_msg = Message(
                    conversation_id=conversation.id,
                    sender_type=SenderType.BOT,
                    sender_id="bot",
                    sender_name=bot_config.company_name,
                    message_type=MessageType.MENU_OPTIONS,
                    content=bot_config.welcome_message,
                    payload={"options": bot_config.menu_options},
                    is_internal=False,
                    created_at=datetime.now(timezone.utc),
                )
                db.add(bot_reply_msg)
            else:
                # Segunda interação ou clique direto na opção: define assunto e envia para fila!
                chosen_label = matched_opt["label"] if matched_opt else "Atendimento Comercial"
                conversation.subject = chosen_label
                conversation.status = ConversationStatus.WAITING_AGENT
                entered_queue = True

                # Verifica se há vendedores online
                online_res = await db.execute(
                    select(User).where(User.is_active.is_(True), User.is_online.is_(True)).limit(1)
                )
                has_online_agent = online_res.scalars().first() is not None
                reply_text = bot_config.handoff_message if has_online_agent else bot_config.offline_message

                bot_reply_msg = Message(
                    conversation_id=conversation.id,
                    sender_type=SenderType.BOT,
                    sender_id="bot",
                    sender_name=bot_config.company_name,
                    message_type=MessageType.TEXT,
                    content=reply_text,
                    payload={"routed_subject": chosen_label, "has_online_agent": has_online_agent},
                    is_internal=False,
                    created_at=datetime.now(timezone.utc),
                )
                db.add(bot_reply_msg)
        elif not bot_config.is_active and is_new_conversation:
            conversation.subject = "Atendimento Direto"
            entered_queue = True

        await db.commit()
        await db.refresh(conversation)
        await db.refresh(contact)
        await db.refresh(customer_msg)
        if bot_reply_msg:
            await db.refresh(bot_reply_msg)
            outbound_preview = await ChannelOutboundService.dispatch(conversation, contact, bot_reply_msg)

        conv_read = await serialize_conversation(db, conversation, contact=contact)
        cust_msg_read = MessageRead.model_validate(customer_msg)
        bot_msg_read = MessageRead.model_validate(bot_reply_msg) if bot_reply_msg else None

        # 5. Broadcast em tempo real via WebSocket
        conv_event = {
            "event": "NEW_MESSAGE",
            "conversation_id": str(conversation.id),
            "conversation": conv_read.model_dump(mode="json"),
            "message": cust_msg_read.model_dump(mode="json"),
            "bot_reply": bot_msg_read.model_dump(mode="json") if bot_msg_read else None,
            "entered_queue": entered_queue,
        }
        await ws_manager.broadcast_conversation(conversation.id, conv_event)
        await ws_manager.broadcast_inbox(
            {
                **conv_event,
                "event": "QUEUE_NEW_LEAD" if entered_queue else "INBOX_UPDATED",
            }
        )

        return conv_read, cust_msg_read, bot_msg_read, outbound_preview
