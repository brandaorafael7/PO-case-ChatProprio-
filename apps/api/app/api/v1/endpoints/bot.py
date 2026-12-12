from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import get_current_user, require_admin
from app.db.session import get_db
from app.models.user import User
from app.schemas.chatproprio import BotConfigRead, BotConfigUpdateRequest
from app.services.chat.inbound_service import get_or_create_bot_config

router = APIRouter(prefix="/bot", tags=["Chatbot & Canais"])


@router.get("/config", response_model=BotConfigRead)
async def get_bot_config(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> BotConfigRead:
    cfg = await get_or_create_bot_config(db)
    return BotConfigRead.model_validate(cfg)


@router.put("/config", response_model=BotConfigRead)
async def update_bot_config(
    payload: BotConfigUpdateRequest,
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> BotConfigRead:
    cfg = await get_or_create_bot_config(db)
    cfg.company_name = payload.company_name.strip()
    cfg.is_active = payload.is_active
    cfg.welcome_message = payload.welcome_message.strip()
    cfg.menu_options = [opt.model_dump() for opt in payload.menu_options]
    cfg.handoff_message = payload.handoff_message.strip()
    cfg.offline_message = payload.offline_message.strip()
    cfg.updated_at = datetime.now(timezone.utc)
    db.add(cfg)
    await db.commit()
    await db.refresh(cfg)
    return BotConfigRead.model_validate(cfg)


@router.get("/channels-status")
async def get_channels_status(
    current_user: User = Depends(get_current_user),
) -> dict[str, Any]:
    wa_live = (
        settings.WHATSAPP_PROVIDER.upper() == "META"
        and bool(settings.WHATSAPP_ACCESS_TOKEN)
        and bool(settings.WHATSAPP_PHONE_NUMBER_ID)
    ) or (
        settings.WHATSAPP_PROVIDER.upper() == "EVOLUTION"
        and bool(settings.EVOLUTION_API_KEY)
    )
    ig_live = (
        settings.INSTAGRAM_PROVIDER.upper() == "META"
        and bool(settings.INSTAGRAM_ACCESS_TOKEN)
        and bool(settings.INSTAGRAM_PAGE_ID)
    )
    return {
        "whatsapp": {
            "provider": settings.WHATSAPP_PROVIDER.upper(),
            "connected_live": wa_live,
            "mode_label": "Conectado em Produção" if wa_live else "Modo Simulação (Pronto para conectar)",
            "webhook_path": "/api/v1/webhooks/whatsapp/inbound",
            "verify_path": "/api/v1/webhooks/whatsapp/verify",
        },
        "instagram": {
            "provider": settings.INSTAGRAM_PROVIDER.upper(),
            "connected_live": ig_live,
            "mode_label": "Conectado em Produção" if ig_live else "Modo Simulação (Pronto para conectar)",
            "webhook_path": "/api/v1/webhooks/instagram/inbound",
            "verify_path": "/api/v1/webhooks/instagram/verify",
        },
    }
