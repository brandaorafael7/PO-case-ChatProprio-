from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user
from app.db.session import get_db
from app.models.conversation import Conversation
from app.models.enums import ChannelType, CloseOutcome, ConversationStatus
from app.models.user import User

router = APIRouter(prefix="/analytics", tags=["Painel Gerencial"])


@router.get("/summary")
async def get_analytics_summary(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    convs_res = await db.execute(select(Conversation))
    conversations = list(convs_res.scalars().all())

    users_res = await db.execute(select(User).where(User.is_active.is_(True)).order_by(User.name.asc()))
    users = list(users_res.scalars().all())

    queue_count = sum(
        1 for c in conversations if c.status in (ConversationStatus.WAITING_AGENT, ConversationStatus.BOT_TRIAGE)
    )
    in_progress_count = sum(1 for c in conversations if c.status == ConversationStatus.IN_PROGRESS)
    closed_convs = [c for c in conversations if c.status == ConversationStatus.CLOSED]
    sales_closed = sum(1 for c in closed_convs if c.closed_outcome == CloseOutcome.VENDA_FECHADA.value)

    wa_count = sum(1 for c in conversations if c.channel == ChannelType.WHATSAPP)
    ig_count = sum(1 for c in conversations if c.channel == ChannelType.INSTAGRAM)

    outcomes_breakdown: dict[str, int] = {}
    for c in closed_convs:
        key = c.closed_outcome or "OUTROS"
        outcomes_breakdown[key] = outcomes_breakdown.get(key, 0) + 1

    agents_breakdown: list[dict[str, Any]] = []
    for u in users:
        u_convs = [c for c in conversations if c.assigned_user_id == u.id]
        u_active = sum(1 for c in u_convs if c.status == ConversationStatus.IN_PROGRESS)
        u_closed = sum(1 for c in u_convs if c.status == ConversationStatus.CLOSED)
        u_sales = sum(
            1
            for c in u_convs
            if c.status == ConversationStatus.CLOSED and c.closed_outcome == CloseOutcome.VENDA_FECHADA.value
        )
        agents_breakdown.append(
            {
                "id": str(u.id),
                "name": u.name,
                "email": u.email,
                "role": u.role.value,
                "department": u.department,
                "is_online": u.is_online,
                "active_count": u_active,
                "closed_count": u_closed,
                "sales_closed_count": u_sales,
            }
        )

    conversion_rate = round((sales_closed / len(closed_convs)) * 100, 1) if closed_convs else 0.0

    return {
        "kpis": {
            "total_conversations": len(conversations),
            "queue_count": queue_count,
            "in_progress_count": in_progress_count,
            "closed_count": len(closed_convs),
            "sales_closed_count": sales_closed,
            "conversion_rate_percent": conversion_rate,
            "online_agents_count": sum(1 for u in users if u.is_online),
            "total_agents_count": len(users),
        },
        "channels": {
            "whatsapp": wa_count,
            "instagram": ig_count,
        },
        "outcomes": outcomes_breakdown,
        "agents": agents_breakdown,
    }
