from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from ..database import AsyncSessionLocal
from ..models import Session, Transcript
from ..graph import translate_text_stream, summarize_session
import json
import uuid
from datetime import datetime

router = APIRouter()


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    current_session_id: str | None = None

    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            msg_type = message.get("type")

            if msg_type == "start_session":
                current_session_id = await handle_start_session(
                    websocket, message.get("data", {})
                )
            elif msg_type == "transcript":
                await handle_transcript(websocket, message.get("data", {}))
            elif msg_type == "end_session":
                await handle_end_session(websocket, message.get("data", {}))
                current_session_id = None

    except WebSocketDisconnect:
        pass
    except Exception as e:
        try:
            await websocket.send_json(
                {"type": "error", "data": {"message": str(e)}}
            )
        except Exception:
            pass


async def handle_start_session(websocket: WebSocket, data: dict) -> str:
    session_id = str(uuid.uuid4())
    title = data.get(
        "title", f"Session {datetime.now().strftime('%Y-%m-%d %H:%M')}"
    )

    async with AsyncSessionLocal() as db:
        session = Session(
            id=session_id,
            title=title,
            source_lang=data.get("source_lang", "ko"),
            target_lang=data.get("target_lang", "en"),
            created_at=datetime.utcnow(),
        )
        db.add(session)
        await db.commit()

    await websocket.send_json(
        {"type": "session_started", "data": {"session_id": session_id}}
    )
    return session_id


async def handle_transcript(websocket: WebSocket, data: dict):
    session_id = data.get("session_id", "")
    text = data.get("text", "").strip()

    if not text or not session_id:
        return

    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(Session).where(Session.id == session_id)
        )
        session = result.scalar_one_or_none()
        if not session:
            await websocket.send_json(
                {"type": "error", "data": {"message": "Session not found"}}
            )
            return
        source_lang = session.source_lang
        target_lang = session.target_lang

    await websocket.send_json(
        {"type": "translation_start", "data": {"original": text}}
    )

    full_translated = ""
    try:
        async for chunk in translate_text_stream(text, source_lang, target_lang):
            full_translated += chunk
            await websocket.send_json(
                {"type": "translation_chunk", "data": {"chunk": chunk}}
            )
    except Exception as e:
        await websocket.send_json(
            {"type": "error", "data": {"message": f"Translation failed: {e}"}}
        )
        return

    async with AsyncSessionLocal() as db:
        transcript = Transcript(
            session_id=session_id,
            original_text=text,
            translated_text=full_translated,
            timestamp=datetime.utcnow(),
        )
        db.add(transcript)
        await db.commit()
        await db.refresh(transcript)

    await websocket.send_json(
        {
            "type": "translation_complete",
            "data": {
                "id": transcript.id,
                "original": text,
                "translated": full_translated,
                "timestamp": transcript.timestamp.isoformat(),
            },
        }
    )


async def handle_end_session(websocket: WebSocket, data: dict):
    session_id = data.get("session_id", "")
    if not session_id:
        return

    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(Session)
            .options(selectinload(Session.transcripts))
            .where(Session.id == session_id)
        )
        session = result.scalar_one_or_none()
        if not session:
            return

        session.ended_at = datetime.utcnow()
        await db.commit()

        transcripts_data = [
            {"original": t.original_text, "translated": t.translated_text}
            for t in session.transcripts
        ]
        source_lang = session.source_lang
        target_lang = session.target_lang

    if not transcripts_data:
        await websocket.send_json(
            {"type": "summary", "data": {"session_id": session_id, "summary": None}}
        )
        return

    await websocket.send_json(
        {"type": "summary_generating", "data": {"session_id": session_id}}
    )

    try:
        summary = await summarize_session(transcripts_data, source_lang, target_lang)

        async with AsyncSessionLocal() as db:
            result = await db.execute(
                select(Session).where(Session.id == session_id)
            )
            session = result.scalar_one_or_none()
            if session:
                session.ai_summary = summary
                await db.commit()

        await websocket.send_json(
            {
                "type": "summary",
                "data": {"session_id": session_id, "summary": summary},
            }
        )
    except Exception as e:
        await websocket.send_json(
            {
                "type": "error",
                "data": {"message": f"Summary generation failed: {e}"},
            }
        )
