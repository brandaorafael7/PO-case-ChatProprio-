from collections import defaultdict
from typing import Any
from uuid import UUID

from fastapi import WebSocket


class ConnectionManager:
    """Gerencia conexões WebSocket da central compartilhada ChatProprio e das sessões de conversa."""

    def __init__(self) -> None:
        self.inbox_connections: set[WebSocket] = set()
        self.conversation_connections: dict[str, set[WebSocket]] = defaultdict(set)

    async def connect_inbox(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self.inbox_connections.add(websocket)

    def disconnect_inbox(self, websocket: WebSocket) -> None:
        self.inbox_connections.discard(websocket)

    async def connect_conversation(self, conversation_id: UUID, websocket: WebSocket) -> None:
        await websocket.accept()
        self.conversation_connections[str(conversation_id)].add(websocket)

    def disconnect_conversation(self, conversation_id: UUID, websocket: WebSocket) -> None:
        key = str(conversation_id)
        self.conversation_connections[key].discard(websocket)
        if not self.conversation_connections[key]:
            self.conversation_connections.pop(key, None)

    async def broadcast_inbox(self, event_data: dict[str, Any]) -> None:
        dead: list[WebSocket] = []
        for ws in list(self.inbox_connections):
            try:
                await ws.send_json(event_data)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect_inbox(ws)

    async def broadcast_conversation(self, conversation_id: UUID, event_data: dict[str, Any]) -> None:
        key = str(conversation_id)
        dead: list[WebSocket] = []
        for ws in list(self.conversation_connections.get(key, set())):
            try:
                await ws.send_json(event_data)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect_conversation(conversation_id, ws)


ws_manager = ConnectionManager()
