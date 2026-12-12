from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.models.bot_config import BotConfig
from app.models.contact import Contact
from app.models.conversation import Conversation, Message
from app.models.enums import (
    ChannelType,
    CloseOutcome,
    ConversationStatus,
    MessageType,
    SenderType,
    UserRole,
)
from app.models.user import User


async def seed_initial_data(session: AsyncSession) -> dict[str, int]:
    """Popula o ambiente inicial do ChatProprio (equipe, configuração do bot e leads de demonstração)."""
    existing_user = await session.execute(select(User).limit(1))
    if existing_user.scalars().first() is not None:
        return {"users": 0, "conversations": 0}

    now = datetime.now(timezone.utc)
    demo_pw = hash_password("123456")

    admin = User(
        name="Mariana Rocha",
        email="gestor@chatproprio.com",
        password_hash=demo_pw,
        role=UserRole.ADMIN,
        department="Gestão Comercial",
        is_online=True,
        is_active=True,
    )
    ana = User(
        name="Ana Paula",
        email="ana@chatproprio.com",
        password_hash=demo_pw,
        role=UserRole.AGENT,
        department="Vendas Online",
        is_online=True,
        is_active=True,
    )
    carlos = User(
        name="Carlos Mendes",
        email="carlos@chatproprio.com",
        password_hash=demo_pw,
        role=UserRole.AGENT,
        department="Vendas Online",
        is_online=True,
        is_active=True,
    )
    juliana = User(
        name="Juliana Costa",
        email="juliana@chatproprio.com",
        password_hash=demo_pw,
        role=UserRole.AGENT,
        department="Vendas Online",
        is_online=False,
        is_active=True,
    )
    session.add_all([admin, ana, carlos, juliana])

    bot_cfg = BotConfig(
        id=1,
        company_name="ChatProprio",
        is_active=True,
        welcome_message=(
            "Olá! Bem-vindo(a) ao atendimento online. "
            "Para direcionar você ao vendedor certo, escolha uma opção abaixo:"
        ),
        menu_options=[
            {
                "id": "vendas",
                "label": "Quero comprar / Orçamento",
                "description": "Falar com um vendedor sobre produtos, preços e disponibilidade",
            },
            {
                "id": "duvida",
                "label": "Dúvida sobre produto",
                "description": "Tirar dúvidas antes de finalizar a compra",
            },
            {
                "id": "cliente",
                "label": "Já sou cliente / Pedido",
                "description": "Acompanhar entrega ou atendimento pós-venda",
            },
        ],
        handoff_message=(
            "Perfeito! Já recebi seus dados e coloquei você na fila de atendimento. "
            "Um de nossos vendedores vai te responder aqui em instantes."
        ),
        offline_message=(
            "Recebemos sua mensagem! Nossa equipe está em pausa agora, "
            "mas seu atendimento já está garantido na fila prioritária."
        ),
    )
    session.add(bot_cfg)
    await session.flush()

    # Contatos iniciais (Instagram + WhatsApp)
    c_camila = Contact(
        name="Camila Ferreira",
        instagram_handle="@camila.ferreira",
        phone="5511988421090",
        origin_channel=ChannelType.INSTAGRAM,
        tags=["Instagram", "Lead Quente"],
        notes="Veio através de anúncio nos Stories pedindo orçamento.",
        created_at=now - timedelta(minutes=18),
        updated_at=now - timedelta(minutes=4),
    )
    c_lucas = Contact(
        name="Lucas Oliveira",
        phone="5511974318820",
        origin_channel=ChannelType.WHATSAPP,
        tags=["WhatsApp", "Orçamento"],
        notes="Interesse em compra para entrega ainda esta semana.",
        created_at=now - timedelta(minutes=25),
        updated_at=now - timedelta(minutes=7),
    )
    c_fernanda = Contact(
        name="Fernanda Almeida",
        phone="5511991204455",
        email="fernanda.almeida@email.com",
        origin_channel=ChannelType.WHATSAPP,
        tags=["WhatsApp", "Em Negociação"],
        notes="Cliente recorrente — prefere pagamento à vista com desconto.",
        created_at=now - timedelta(hours=1, minutes=10),
        updated_at=now - timedelta(minutes=2),
    )
    c_rafael = Contact(
        name="Rafael Santos",
        instagram_handle="@rafael.santos",
        phone="5511963091122",
        origin_channel=ChannelType.INSTAGRAM,
        tags=["Instagram", "Cliente"],
        notes="Fechou pedido após atendimento rápido via Direct.",
        created_at=now - timedelta(hours=3),
        updated_at=now - timedelta(hours=2),
    )
    session.add_all([c_camila, c_lucas, c_fernanda, c_rafael])
    await session.flush()

    # Conversa 1: Fila (Instagram)
    conv1 = Conversation(
        contact_id=c_camila.id,
        external_session_id="ig:@camila.ferreira",
        channel=ChannelType.INSTAGRAM,
        status=ConversationStatus.WAITING_AGENT,
        subject="Quero comprar / Orçamento",
        unread_count=2,
        last_message_preview="Vi o anúncio no Instagram! Quero saber valores e prazo de envio.",
        last_message_at=now - timedelta(minutes=3),
        created_at=now - timedelta(minutes=6),
        updated_at=now - timedelta(minutes=3),
    )
    # Conversa 2: Fila (WhatsApp)
    conv2 = Conversation(
        contact_id=c_lucas.id,
        external_session_id="wa:5511974318820",
        channel=ChannelType.WHATSAPP,
        status=ConversationStatus.WAITING_AGENT,
        subject="Dúvida sobre produto",
        unread_count=1,
        last_message_preview="Oi, vocês têm pronta entrega e parcelamento no cartão?",
        last_message_at=now - timedelta(minutes=8),
        created_at=now - timedelta(minutes=11),
        updated_at=now - timedelta(minutes=8),
    )
    # Conversa 3: Em atendimento por Ana Paula (WhatsApp)
    conv3 = Conversation(
        contact_id=c_fernanda.id,
        external_session_id="wa:5511991204455",
        channel=ChannelType.WHATSAPP,
        status=ConversationStatus.IN_PROGRESS,
        subject="Quero comprar / Orçamento",
        assigned_user_id=ana.id,
        unread_count=0,
        last_message_preview="Pode fechar no valor combinado! Me manda os dados para confirmar.",
        last_message_at=now - timedelta(minutes=2),
        created_at=now - timedelta(minutes=40),
        updated_at=now - timedelta(minutes=2),
    )
    # Conversa 4: Finalizada por Carlos Mendes (Instagram)
    conv4 = Conversation(
        contact_id=c_rafael.id,
        external_session_id="ig:@rafael.santos",
        channel=ChannelType.INSTAGRAM,
        status=ConversationStatus.CLOSED,
        subject="Quero comprar / Orçamento",
        assigned_user_id=carlos.id,
        unread_count=0,
        last_message_preview="Atendimento finalizado (Venda Fechada).",
        last_message_at=now - timedelta(hours=2),
        closed_outcome=CloseOutcome.VENDA_FECHADA.value,
        closing_notes="Pedido confirmado via Instagram Direct.",
        created_at=now - timedelta(hours=3),
        updated_at=now - timedelta(hours=2),
    )
    session.add_all([conv1, conv2, conv3, conv4])
    await session.flush()

    messages = [
        # Conv 1 (Camila - IG - Na fila)
        Message(
            conversation_id=conv1.id,
            sender_type=SenderType.CUSTOMER,
            sender_id=str(c_camila.id),
            sender_name=c_camila.name,
            message_type=MessageType.TEXT,
            content="Oi! Vi o post de vocês no Instagram",
            created_at=now - timedelta(minutes=6),
        ),
        Message(
            conversation_id=conv1.id,
            sender_type=SenderType.BOT,
            sender_id="bot",
            sender_name="ChatProprio",
            message_type=MessageType.MENU_OPTIONS,
            content=bot_cfg.welcome_message,
            payload={"options": bot_cfg.menu_options},
            created_at=now - timedelta(minutes=5, seconds=50),
        ),
        Message(
            conversation_id=conv1.id,
            sender_type=SenderType.CUSTOMER,
            sender_id=str(c_camila.id),
            sender_name=c_camila.name,
            message_type=MessageType.TEXT,
            content="Quero comprar / Orçamento",
            created_at=now - timedelta(minutes=5),
        ),
        Message(
            conversation_id=conv1.id,
            sender_type=SenderType.BOT,
            sender_id="bot",
            sender_name="ChatProprio",
            message_type=MessageType.TEXT,
            content=bot_cfg.handoff_message,
            created_at=now - timedelta(minutes=4, seconds=55),
        ),
        Message(
            conversation_id=conv1.id,
            sender_type=SenderType.CUSTOMER,
            sender_id=str(c_camila.id),
            sender_name=c_camila.name,
            message_type=MessageType.TEXT,
            content="Vi o anúncio no Instagram! Quero saber valores e prazo de envio.",
            created_at=now - timedelta(minutes=3),
        ),
        # Conv 2 (Lucas - WA - Na fila)
        Message(
            conversation_id=conv2.id,
            sender_type=SenderType.CUSTOMER,
            sender_id=str(c_lucas.id),
            sender_name=c_lucas.name,
            message_type=MessageType.TEXT,
            content="Bom dia",
            created_at=now - timedelta(minutes=11),
        ),
        Message(
            conversation_id=conv2.id,
            sender_type=SenderType.BOT,
            sender_id="bot",
            sender_name="ChatProprio",
            message_type=MessageType.MENU_OPTIONS,
            content=bot_cfg.welcome_message,
            payload={"options": bot_cfg.menu_options},
            created_at=now - timedelta(minutes=10, seconds=50),
        ),
        Message(
            conversation_id=conv2.id,
            sender_type=SenderType.CUSTOMER,
            sender_id=str(c_lucas.id),
            sender_name=c_lucas.name,
            message_type=MessageType.TEXT,
            content="2",
            created_at=now - timedelta(minutes=9),
        ),
        Message(
            conversation_id=conv2.id,
            sender_type=SenderType.BOT,
            sender_id="bot",
            sender_name="ChatProprio",
            message_type=MessageType.TEXT,
            content=bot_cfg.handoff_message,
            created_at=now - timedelta(minutes=8, seconds=55),
        ),
        Message(
            conversation_id=conv2.id,
            sender_type=SenderType.CUSTOMER,
            sender_id=str(c_lucas.id),
            sender_name=c_lucas.name,
            message_type=MessageType.TEXT,
            content="Oi, vocês têm pronta entrega e parcelamento no cartão?",
            created_at=now - timedelta(minutes=8),
        ),
        # Conv 3 (Fernanda - WA - Em atendimento por Ana Paula)
        Message(
            conversation_id=conv3.id,
            sender_type=SenderType.CUSTOMER,
            sender_id=str(c_fernanda.id),
            sender_name=c_fernanda.name,
            message_type=MessageType.TEXT,
            content="Olá! Quero fazer um novo pedido com vocês.",
            created_at=now - timedelta(minutes=40),
        ),
        Message(
            conversation_id=conv3.id,
            sender_type=SenderType.SYSTEM,
            sender_id=str(ana.id),
            sender_name="Sistema",
            message_type=MessageType.SYSTEM_ALERT,
            content="Ana Paula assumiu o atendimento.",
            created_at=now - timedelta(minutes=35),
        ),
        Message(
            conversation_id=conv3.id,
            sender_type=SenderType.AGENT,
            sender_id=str(ana.id),
            sender_name=ana.name,
            message_type=MessageType.TEXT,
            content="Oi Fernanda! Que bom falar com você novamente. Já separei a condição especial que conversamos.",
            created_at=now - timedelta(minutes=15),
        ),
        Message(
            conversation_id=conv3.id,
            sender_type=SenderType.AGENT,
            sender_id=str(ana.id),
            sender_name=ana.name,
            message_type=MessageType.INTERNAL_NOTE,
            content="Cliente fidelizada — gerente autorizou 5% de desconto para pagamento à vista.",
            is_internal=True,
            created_at=now - timedelta(minutes=10),
        ),
        Message(
            conversation_id=conv3.id,
            sender_type=SenderType.CUSTOMER,
            sender_id=str(c_fernanda.id),
            sender_name=c_fernanda.name,
            message_type=MessageType.TEXT,
            content="Pode fechar no valor combinado! Me manda os dados para confirmar.",
            created_at=now - timedelta(minutes=2),
        ),
        # Conv 4 (Rafael - IG - Finalizada por Carlos)
        Message(
            conversation_id=conv4.id,
            sender_type=SenderType.CUSTOMER,
            sender_id=str(c_rafael.id),
            sender_name=c_rafael.name,
            message_type=MessageType.TEXT,
            content="Quero fechar o orçamento que vi no Instagram!",
            created_at=now - timedelta(hours=3),
        ),
        Message(
            conversation_id=conv4.id,
            sender_type=SenderType.AGENT,
            sender_id=str(carlos.id),
            sender_name=carlos.name,
            message_type=MessageType.TEXT,
            content="Excelente Rafael! Pedido confirmado, muito obrigado pela confiança.",
            created_at=now - timedelta(hours=2, minutes=10),
        ),
        Message(
            conversation_id=conv4.id,
            sender_type=SenderType.SYSTEM,
            sender_id=str(carlos.id),
            sender_name="Sistema",
            message_type=MessageType.SYSTEM_ALERT,
            content="Atendimento finalizado por Carlos Mendes (Venda Fechada).",
            created_at=now - timedelta(hours=2),
        ),
    ]
    session.add_all(messages)
    await session.commit()

    return {"users": 4, "conversations": 4}
