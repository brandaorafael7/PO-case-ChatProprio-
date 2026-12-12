from fastapi import APIRouter

from app.api.v1 import ws
from app.api.v1.endpoints import analytics, auth, bot, contacts, conversations, users, webhooks

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(conversations.router)
api_router.include_router(contacts.router)
api_router.include_router(bot.router)
api_router.include_router(webhooks.router)
api_router.include_router(analytics.router)
api_router.include_router(ws.router)
