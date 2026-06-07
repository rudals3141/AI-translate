import asyncio
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from sqlalchemy import select, func as sqlfunc

from ..database import AsyncSessionLocal
from ..models.room import Room, Transcript, TranslationCache
from ..graph.translation_graph import translate_text_stream
from ..connection_manager import manager

router = APIRouter()


async def _get_or_translate(transcript: Transcript, target_lang: str, source_lang: str) -> str:
    """Return cached translation or translate and cache."""
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(TranslationCache).where(
                TranslationCache.transcript_id == transcript.id,
                TranslationCache.target_lang == target_lang,
            )
        )
        cached = result.scalar_one_or_none()
        if cached:
            return cached.translated_text

        if target_lang == source_lang:
            translated = transcript.original_text
        else:
            chunks: list[str] = []
            async for chunk in translate_text_stream(transcript.original_text, source_lang, target_lang):
                chunks.append(chunk)
            translated = "".join(chunks)

        try:
            db.add(TranslationCache(
                transcript_id=transcript.id,
                target_lang=target_lang,
                translated_text=translated,
            ))
            await db.commit()
        except Exception:
            pass

        return translated


async def _translate_and_stream(
    room_id: str,
    transcript_id: int,
    original_text: str,
    source_lang: str,
    target_lang: str,
):
    """Stream translation to guests with target_lang, then cache."""
    await manager.broadcast_to_guests_by_lang(room_id, target_lang, {
        "type": "translation_start",
        "transcript_id": transcript_id,
        "original": original_text,
    })

    if target_lang == source_lang:
        await manager.broadcast_to_guests_by_lang(room_id, target_lang, {
            "type": "translation_complete",
            "transcript_id": transcript_id,
            "translated": original_text,
        })
        return

    full_translation = ""
    try:
        async for chunk in translate_text_stream(original_text, source_lang, target_lang):
            full_translation += chunk
            await manager.broadcast_to_guests_by_lang(room_id, target_lang, {
                "type": "translation_chunk",
                "transcript_id": transcript_id,
                "chunk": chunk,
            })
    except Exception as e:
        await manager.broadcast_to_guests_by_lang(room_id, target_lang, {
            "type": "translation_error",
            "transcript_id": transcript_id,
            "error": str(e),
        })
        return

    try:
        async with AsyncSessionLocal() as db:
            existing = await db.execute(
                select(TranslationCache).where(
                    TranslationCache.transcript_id == transcript_id,
                    TranslationCache.target_lang == target_lang,
                )
            )
            if not existing.scalar_one_or_none():
                db.add(TranslationCache(
                    transcript_id=transcript_id,
                    target_lang=target_lang,
                    translated_text=full_translation,
                ))
                await db.commit()
    except Exception:
        pass

    await manager.broadcast_to_guests_by_lang(room_id, target_lang, {
        "type": "translation_complete",
        "transcript_id": transcript_id,
        "translated": full_translation,
    })


@router.websocket("/ws/host/{room_id}")
async def host_websocket(
    websocket: WebSocket,
    room_id: str,
    token: str = Query(...),
):
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Room).where(Room.id == room_id))
        room = result.scalar_one_or_none()

    if not room or room.host_token != token:
        await websocket.close(code=4003, reason="Invalid room or token")
        return

    source_lang = room.source_lang
    session_id = await manager.connect(room_id, websocket, role="host")
    manager.set_room_meta(room_id, source_lang)

    try:
        await websocket.send_json({
            "type": "connected",
            "room_id": room_id,
            "title": room.title,
            "source_lang": source_lang,
            "guest_count": manager.get_guest_count(room_id),
        })

        while True:
            data = await websocket.receive_json()
            msg_type = data.get("type")

            if msg_type == "transcript":
                text = (data.get("text") or "").strip()
                if not text:
                    continue

                async with AsyncSessionLocal() as db:
                    seq_result = await db.execute(
                        select(sqlfunc.count()).where(Transcript.room_id == room_id)
                    )
                    count = seq_result.scalar() or 0

                    transcript = Transcript(room_id=room_id, original_text=text, sequence=count)
                    db.add(transcript)
                    await db.commit()
                    await db.refresh(transcript)

                await websocket.send_json({
                    "type": "transcript_saved",
                    "id": transcript.id,
                    "text": text,
                    "sequence": transcript.sequence,
                    "guest_count": manager.get_guest_count(room_id),
                })

                for lang in manager.get_unique_guest_languages(room_id):
                    asyncio.create_task(
                        _translate_and_stream(room_id, transcript.id, text, source_lang, lang)
                    )

            elif msg_type == "ping":
                await websocket.send_json({"type": "pong"})

    except WebSocketDisconnect:
        pass
    finally:
        manager.disconnect(room_id, session_id)
        await manager.broadcast_to_all_guests(room_id, {"type": "host_disconnected"})


@router.websocket("/ws/guest/{room_id}")
async def guest_websocket(
    websocket: WebSocket,
    room_id: str,
    lang: str = Query(default="en"),
):
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Room).where(Room.id == room_id))
        room = result.scalar_one_or_none()

    if not room:
        await websocket.close(code=4004, reason="Room not found")
        return

    source_lang = room.source_lang
    session_id = await manager.connect(room_id, websocket, role="guest", target_lang=lang)

    try:
        await websocket.send_json({
            "type": "connected",
            "room_id": room_id,
            "title": room.title,
            "source_lang": source_lang,
            "target_lang": lang,
            "host_connected": manager.is_host_connected(room_id),
        })

        # Send full transcript history translated to guest's language
        async with AsyncSessionLocal() as db:
            history_result = await db.execute(
                select(Transcript)
                .where(Transcript.room_id == room_id)
                .order_by(Transcript.sequence)
            )
            transcripts = history_result.scalars().all()

        for t in transcripts:
            translated = await _get_or_translate(t, lang, source_lang)
            await websocket.send_json({
                "type": "history_item",
                "transcript_id": t.id,
                "original": t.original_text,
                "translated": translated,
                "sequence": t.sequence,
            })

        await websocket.send_json({"type": "history_complete", "count": len(transcripts)})

        # Notify host of new guest
        await manager.broadcast_to_hosts(room_id, {
            "type": "guest_count",
            "count": manager.get_guest_count(room_id),
        })

        while True:
            data = await websocket.receive_json()
            msg_type = data.get("type")

            if msg_type == "ping":
                await websocket.send_json({"type": "pong"})
            elif msg_type == "change_lang":
                new_lang = data.get("lang", lang)
                lang = new_lang
                manager.update_guest_lang(room_id, session_id, new_lang)
                await websocket.send_json({"type": "lang_changed", "lang": new_lang})

    except WebSocketDisconnect:
        pass
    finally:
        manager.disconnect(room_id, session_id)
        await manager.broadcast_to_hosts(room_id, {
            "type": "guest_count",
            "count": manager.get_guest_count(room_id),
        })
