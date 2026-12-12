from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect

from app.core.security import decode_access_token
from app.services.routing.ws_manager import ws_manager

router = APIRouter(tags=["WebSockets (Tempo Real)"])


@router.websocket("/ws/inbox")
async def websocket_inbox_endpoint(
    websocket: WebSocket,
    token: Optional[str] = Query(default=None),
) -> None:
    """Canal WebSocket compartilhado para todos os vendedores logados no ChatProprio."""
    if token:
        try:
            decode_access_token(token)
        except Exception:
            await websocket.close(code=4401)
            return

    await ws_manager.connect_inbox(websocket)
    try:
        while True:
            data = await websocket.receive_json()
            if data.get("event") == "PING":
                await websocket.send_json({"event": "PONG"})
    except WebSocketDisconnect:
        ws_manager.disconnect_inbox(websocket)


@router.websocket("/ws/chat/{conversation_id}")
async def websocket_conversation_endpoint(
    websocket: WebSocket,
    conversation_id: UUID,
) -> None:
    """Canal WebSocket por conversa (usado pelo Simulador de Cliente em tempo real)."""
    await ws_manager.connect_conversation(conversation_id, websocket)
    try:
        while True:
            data = await websocket.receive_json()
            if data.get("event") == "PING":
                await websocket.send_json({"event": "PONG"})
    except WebSocketDisconnect:
        ws_manager.disconnect_conversation(conversation_id, websocket)
