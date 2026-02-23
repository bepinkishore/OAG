from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import Dict, List
import asyncio
import json

router = APIRouter(tags=["websocket"])

# In-memory connection manager (use Redis pub/sub in production)
class ConnectionManager:
    def __init__(self):
        self.active: Dict[int, List[WebSocket]] = {}

    async def connect(self, auction_id: int, ws: WebSocket):
        await ws.accept()
        self.active.setdefault(auction_id, []).append(ws)

    def disconnect(self, auction_id: int, ws: WebSocket):
        if auction_id in self.active:
            self.active[auction_id].discard(ws) if hasattr(self.active[auction_id], 'discard') else None
            try:
                self.active[auction_id].remove(ws)
            except ValueError:
                pass

    async def broadcast(self, auction_id: int, message: dict):
        for ws in list(self.active.get(auction_id, [])):
            try:
                await ws.send_json(message)
            except Exception:
                self.disconnect(auction_id, ws)


manager = ConnectionManager()


@router.websocket("/ws/auction/{auction_id}")
async def auction_ws(websocket: WebSocket, auction_id: int):
    await manager.connect(auction_id, websocket)
    try:
        while True:
            data = await websocket.receive_text()
            # Echo back - events are pushed via manager.broadcast from bid placement
    except WebSocketDisconnect:
        manager.disconnect(auction_id, websocket)
