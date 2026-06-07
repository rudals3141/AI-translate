from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models.room import Room
from ..connection_manager import manager

router = APIRouter(prefix="/api/rooms", tags=["rooms"])


class CreateRoomRequest(BaseModel):
    title: str
    source_lang: str = "ko"


@router.post("")
async def create_room(body: CreateRoomRequest, db: AsyncSession = Depends(get_db)):
    room = Room(title=body.title, source_lang=body.source_lang)
    db.add(room)
    await db.commit()
    await db.refresh(room)
    return {
        "id": room.id,
        "title": room.title,
        "source_lang": room.source_lang,
        "host_token": room.host_token,
    }


@router.get("/{room_id}")
async def get_room(room_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Room).where(Room.id == room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    return {
        "id": room.id,
        "title": room.title,
        "source_lang": room.source_lang,
        "is_active": room.is_active,
        "guest_count": manager.get_guest_count(room.id),
        "host_connected": manager.is_host_connected(room.id),
    }
