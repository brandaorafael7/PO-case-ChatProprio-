import logging
from typing import Any

import httpx

from app.core.config import settings
from app.models.contact import Contact
from app.models.conversation import Conversation, Message
from app.models.enums import ChannelType, MessageType

logger = logging.getLogger("uvicorn.error")


class ChannelOutboundService:
    """Adapta e envia respostas do ChatProprio para WhatsApp (Meta / Evolution) e Instagram Direct (Meta)."""

    @staticmethod
    def build_whatsapp_payload(recipient_phone: str, message: Message) -> dict[str, Any]:
        if message.message_type == MessageType.MENU_OPTIONS:
            options = message.payload.get("options", [])
            if 1 <= len(options) <= 3:
                return {
                    "messaging_product": "whatsapp",
                    "to": recipient_phone,
                    "type": "interactive",
                    "interactive": {
                        "type": "button",
                        "body": {"text": message.content[:1024]},
                        "action": {
                            "buttons": [
                                {
                                    "type": "reply",
                                    "reply": {
                                        "id": f"OPT:{opt['id']}",
                                        "title": str(opt["label"])[:20],
                                    },
                                }
                                for opt in options
                            ]
                        },
                    },
                }
            return {
                "messaging_product": "whatsapp",
                "to": recipient_phone,
                "type": "interactive",
                "interactive": {
                    "type": "list",
                    "body": {"text": message.content[:1024]},
                    "action": {
                        "button": "Escolher opção",
                        "sections": [
                            {
                                "title": "Atendimento",
                                "rows": [
                                    {
                                        "id": f"OPT:{opt['id']}",
                                        "title": str(opt["label"])[:24],
                                        "description": str(opt.get("description", ""))[:72],
                                    }
                                    for opt in options[:10]
                                ],
                            }
                        ],
                    },
                },
            }

        return {
            "messaging_product": "whatsapp",
            "to": recipient_phone,
            "type": "text",
            "text": {"preview_url": False, "body": message.content[:4096]},
        }

    @staticmethod
    def build_instagram_payload(recipient_ig_id: str, message: Message) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "recipient": {"id": recipient_ig_id},
            "message": {"text": message.content[:1000]},
        }
        if message.message_type == MessageType.MENU_OPTIONS:
            options = message.payload.get("options", [])
            if options:
                payload["message"]["quick_replies"] = [
                    {
                        "content_type": "text",
                        "title": str(opt["label"])[:20],
                        "payload": f"OPT:{opt['id']}",
                    }
                    for opt in options[:13]
                ]
        return payload

    @classmethod
    async def dispatch(
        cls,
        conversation: Conversation,
        contact: Contact,
        message: Message,
    ) -> dict[str, Any]:
        if message.is_internal:
            return {"sent": False, "provider": "INTERNAL_ONLY"}

        if conversation.channel == ChannelType.WHATSAPP:
            recipient = contact.phone or conversation.external_session_id.replace("wa:", "")
            wa_payload = cls.build_whatsapp_payload(recipient, message)
            provider = settings.WHATSAPP_PROVIDER.upper()

            if provider == "META" and settings.WHATSAPP_ACCESS_TOKEN and settings.WHATSAPP_PHONE_NUMBER_ID:
                url = (
                    f"https://graph.facebook.com/{settings.WHATSAPP_CLOUD_API_VERSION}/"
                    f"{settings.WHATSAPP_PHONE_NUMBER_ID}/messages"
                )
                headers = {
                    "Authorization": f"Bearer {settings.WHATSAPP_ACCESS_TOKEN}",
                    "Content-Type": "application/json",
                }
                async with httpx.AsyncClient(timeout=15.0) as client:
                    res = await client.post(url, json=wa_payload, headers=headers)
                    return {
                        "sent": res.is_success,
                        "channel": "WHATSAPP",
                        "provider": "META_CLOUD_API",
                        "status_code": res.status_code,
                    }

            if provider == "EVOLUTION" and settings.EVOLUTION_API_URL and settings.EVOLUTION_API_KEY:
                url = f"{settings.EVOLUTION_API_URL.rstrip('/')}/message/sendText/{settings.EVOLUTION_INSTANCE}"
                headers = {
                    "apikey": settings.EVOLUTION_API_KEY,
                    "Content-Type": "application/json",
                }
                async with httpx.AsyncClient(timeout=15.0) as client:
                    res = await client.post(
                        url,
                        json={"number": recipient, "text": message.content},
                        headers=headers,
                    )
                    return {
                        "sent": res.is_success,
                        "channel": "WHATSAPP",
                        "provider": "EVOLUTION_API",
                        "status_code": res.status_code,
                    }

            logger.info("[ChatProprio MOCK WhatsApp] -> %s: %s", recipient, message.content[:80])
            return {
                "sent": True,
                "channel": "WHATSAPP",
                "provider": "MOCK",
                "recipient": recipient,
                "payload": wa_payload,
            }

        # Instagram Direct
        recipient_ig = contact.instagram_handle or conversation.external_session_id.replace("ig:", "")
        ig_payload = cls.build_instagram_payload(recipient_ig, message)
        provider = settings.INSTAGRAM_PROVIDER.upper()

        if provider == "META" and settings.INSTAGRAM_ACCESS_TOKEN and settings.INSTAGRAM_PAGE_ID:
            url = f"https://graph.facebook.com/v21.0/{settings.INSTAGRAM_PAGE_ID}/messages"
            headers = {
                "Authorization": f"Bearer {settings.INSTAGRAM_ACCESS_TOKEN}",
                "Content-Type": "application/json",
            }
            async with httpx.AsyncClient(timeout=15.0) as client:
                res = await client.post(url, json=ig_payload, headers=headers)
                return {
                    "sent": res.is_success,
                    "channel": "INSTAGRAM",
                    "provider": "META_INSTAGRAM_API",
                    "status_code": res.status_code,
                }

        logger.info("[ChatProprio MOCK Instagram] -> %s: %s", recipient_ig, message.content[:80])
        return {
            "sent": True,
            "channel": "INSTAGRAM",
            "provider": "MOCK",
            "recipient": recipient_ig,
            "payload": ig_payload,
        }
