from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.db.session import get_db
from app.models.enums import ChannelType
from app.schemas.chatproprio import InboundTurnResponse, SimulatorInboundRequest
from app.services.chat.inbound_service import InboundChatService

router = APIRouter(tags=["Canais (WhatsApp, Instagram) & Simulador"])


class WhatsAppInboundPayload(BaseModel):
    from_phone: str = Field(..., description="Telefone E.164 do cliente (ex: 5511999998888)")
    customer_name: Optional[str] = "Cliente WhatsApp"
    text: Optional[str] = None
    interactive_reply_id: Optional[str] = None


class InstagramInboundPayload(BaseModel):
    sender_id: str = Field(..., description="IGSID ou @usuario do Instagram")
    customer_name: Optional[str] = "Cliente Instagram"
    instagram_handle: Optional[str] = None
    text: Optional[str] = None
    quick_reply_payload: Optional[str] = None


@router.get("/webhooks/whatsapp/verify")
async def verify_whatsapp_webhook(
    hub_mode: Optional[str] = Query(default=None, alias="hub.mode"),
    hub_verify_token: Optional[str] = Query(default=None, alias="hub.verify_token"),
    hub_challenge: Optional[str] = Query(default=None, alias="hub.challenge"),
) -> Response:
    if hub_mode == "subscribe" and hub_verify_token == settings.WHATSAPP_VERIFY_TOKEN and hub_challenge:
        return Response(content=hub_challenge, media_type="text/plain")
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Token de verificação WhatsApp inválido.")


@router.post("/webhooks/whatsapp/inbound", response_model=InboundTurnResponse)
async def whatsapp_inbound_webhook(
    payload: WhatsAppInboundPayload,
    db: AsyncSession = Depends(get_db),
) -> InboundTurnResponse:
    conv, cust_msg, bot_reply, preview = await InboundChatService.handle_inbound_message(
        db=db,
        channel=ChannelType.WHATSAPP,
        customer_name=payload.customer_name or "Cliente WhatsApp",
        phone=payload.from_phone,
        text=payload.text or payload.interactive_reply_id or "Olá",
        selected_option_id=payload.interactive_reply_id,
    )
    return InboundTurnResponse(
        conversation=conv,
        customer_message=cust_msg,
        bot_reply=bot_reply,
        outbound_preview=preview,
    )


@router.get("/webhooks/instagram/verify")
async def verify_instagram_webhook(
    hub_mode: Optional[str] = Query(default=None, alias="hub.mode"),
    hub_verify_token: Optional[str] = Query(default=None, alias="hub.verify_token"),
    hub_challenge: Optional[str] = Query(default=None, alias="hub.challenge"),
) -> Response:
    if hub_mode == "subscribe" and hub_verify_token == settings.INSTAGRAM_VERIFY_TOKEN and hub_challenge:
        return Response(content=hub_challenge, media_type="text/plain")
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Token de verificação Instagram inválido.")


@router.post("/webhooks/instagram/inbound", response_model=InboundTurnResponse)
async def instagram_inbound_webhook(
    payload: InstagramInboundPayload,
    db: AsyncSession = Depends(get_db),
) -> InboundTurnResponse:
    handle = payload.instagram_handle or payload.sender_id
    conv, cust_msg, bot_reply, preview = await InboundChatService.handle_inbound_message(
        db=db,
        channel=ChannelType.INSTAGRAM,
        customer_name=payload.customer_name or handle,
        instagram_handle=handle,
        text=payload.text or payload.quick_reply_payload or "Olá",
        selected_option_id=payload.quick_reply_payload,
    )
    return InboundTurnResponse(
        conversation=conv,
        customer_message=cust_msg,
        bot_reply=bot_reply,
        outbound_preview=preview,
    )


@router.post("/simulator/inbound", response_model=InboundTurnResponse)
async def simulator_inbound_message(
    payload: SimulatorInboundRequest,
    db: AsyncSession = Depends(get_db),
) -> InboundTurnResponse:
    """Endpoint do Simulador de Cliente (WhatsApp & Instagram) usando exatamente o mesmo fluxo dos webhooks."""
    conv, cust_msg, bot_reply, preview = await InboundChatService.handle_inbound_message(
        db=db,
        channel=payload.channel,
        customer_name=payload.customer_name,
        phone=payload.phone,
        instagram_handle=payload.instagram_handle,
        text=payload.text,
        selected_option_id=payload.selected_option_id,
        force_new_conversation=payload.force_new_conversation,
    )
    return InboundTurnResponse(
        conversation=conv,
        customer_message=cust_msg,
        bot_reply=bot_reply,
        outbound_preview=preview,
    )
