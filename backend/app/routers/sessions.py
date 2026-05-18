from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from ..database import get_db
from ..models import Session, Transcript
import os

router = APIRouter(prefix="/sessions", tags=["sessions"])


@router.get("")
async def list_sessions(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Session).order_by(Session.created_at.desc()))
    sessions = result.scalars().all()
    return [
        {
            "id": s.id,
            "title": s.title,
            "source_lang": s.source_lang,
            "target_lang": s.target_lang,
            "created_at": s.created_at.isoformat() if s.created_at else None,
            "ended_at": s.ended_at.isoformat() if s.ended_at else None,
            "has_audio": bool(s.audio_file_path),
            "has_summary": bool(s.ai_summary),
        }
        for s in sessions
    ]


@router.get("/{session_id}")
async def get_session(session_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Session)
        .options(selectinload(Session.transcripts))
        .where(Session.id == session_id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    return {
        "id": session.id,
        "title": session.title,
        "source_lang": session.source_lang,
        "target_lang": session.target_lang,
        "created_at": session.created_at.isoformat() if session.created_at else None,
        "ended_at": session.ended_at.isoformat() if session.ended_at else None,
        "has_audio": bool(session.audio_file_path),
        "ai_summary": session.ai_summary,
        "transcripts": [
            {
                "id": t.id,
                "original_text": t.original_text,
                "translated_text": t.translated_text,
                "timestamp": t.timestamp.isoformat() if t.timestamp else None,
            }
            for t in session.transcripts
        ],
    }


@router.get("/{session_id}/audio")
async def get_audio(session_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Session).where(Session.id == session_id))
    session = result.scalar_one_or_none()
    if not session or not session.audio_file_path:
        raise HTTPException(status_code=404, detail="Audio not found")
    if not os.path.exists(session.audio_file_path):
        raise HTTPException(status_code=404, detail="Audio file not found on disk")

    return FileResponse(
        session.audio_file_path,
        media_type="audio/webm",
        filename=f"session_{session_id}.webm",
    )


@router.delete("/{session_id}")
async def delete_session(session_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Session)
        .options(selectinload(Session.transcripts))
        .where(Session.id == session_id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    for t in session.transcripts:
        await db.delete(t)

    if session.audio_file_path and os.path.exists(session.audio_file_path):
        os.remove(session.audio_file_path)

    await db.delete(session)
    await db.commit()
    return {"message": "Session deleted"}
