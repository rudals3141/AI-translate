import uuid
from typing import Dict, Optional, Set
from fastapi import WebSocket


class ConnectionManager:
    def __init__(self):
        self._rooms: Dict[str, Dict[str, dict]] = {}
        self._room_meta: Dict[str, dict] = {}

    def set_room_meta(self, room_id: str, source_lang: str):
        self._room_meta[room_id] = {"source_lang": source_lang}

    def get_source_lang(self, room_id: str) -> Optional[str]:
        return self._room_meta.get(room_id, {}).get("source_lang")

    async def connect(
        self,
        room_id: str,
        ws: WebSocket,
        role: str,
        target_lang: Optional[str] = None,
    ) -> str:
        await ws.accept()
        session_id = str(uuid.uuid4())
        if room_id not in self._rooms:
            self._rooms[room_id] = {}
        self._rooms[room_id][session_id] = {
            "ws": ws,
            "role": role,
            "target_lang": target_lang,
        }
        return session_id

    def disconnect(self, room_id: str, session_id: str):
        if room_id in self._rooms:
            self._rooms[room_id].pop(session_id, None)
            if not self._rooms[room_id]:
                self._rooms.pop(room_id, None)
                self._room_meta.pop(room_id, None)

    def update_guest_lang(self, room_id: str, session_id: str, new_lang: str):
        if room_id in self._rooms and session_id in self._rooms[room_id]:
            self._rooms[room_id][session_id]["target_lang"] = new_lang

    def get_guest_count(self, room_id: str) -> int:
        if room_id not in self._rooms:
            return 0
        return sum(1 for c in self._rooms[room_id].values() if c["role"] == "guest")

    def get_unique_guest_languages(self, room_id: str) -> Set[str]:
        if room_id not in self._rooms:
            return set()
        return {
            c["target_lang"]
            for c in self._rooms[room_id].values()
            if c["role"] == "guest" and c["target_lang"]
        }

    def is_host_connected(self, room_id: str) -> bool:
        if room_id not in self._rooms:
            return False
        return any(c["role"] == "host" for c in self._rooms[room_id].values())

    async def send_to(self, room_id: str, session_id: str, message: dict):
        conn = self._rooms.get(room_id, {}).get(session_id)
        if conn:
            try:
                await conn["ws"].send_json(message)
            except Exception:
                pass

    async def broadcast_to_hosts(self, room_id: str, message: dict):
        for conn in list(self._rooms.get(room_id, {}).values()):
            if conn["role"] == "host":
                try:
                    await conn["ws"].send_json(message)
                except Exception:
                    pass

    async def broadcast_to_guests_by_lang(self, room_id: str, target_lang: str, message: dict):
        for conn in list(self._rooms.get(room_id, {}).values()):
            if conn["role"] == "guest" and conn["target_lang"] == target_lang:
                try:
                    await conn["ws"].send_json(message)
                except Exception:
                    pass

    async def broadcast_to_all_guests(self, room_id: str, message: dict):
        for conn in list(self._rooms.get(room_id, {}).values()):
            if conn["role"] == "guest":
                try:
                    await conn["ws"].send_json(message)
                except Exception:
                    pass


manager = ConnectionManager()
