from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from sqlalchemy import select
from .database import init_db, AsyncSessionLocal
from .models import Session
from .routers import sessions, ws
from .services import save_audio
from .config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(title="Real-time Translation API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_url,
        "http://localhost:3000",
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(sessions.router)
app.include_router(ws.router)


@app.post("/sessions/{session_id}/audio")
async def upload_audio(session_id: str, audio: UploadFile = File(...)):
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Session).where(Session.id == session_id))
        session = result.scalar_one_or_none()
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")

        audio_data = await audio.read()
        file_path = await save_audio(session_id, audio_data)

        session.audio_file_path = file_path
        await db.commit()

    return {"message": "Audio uploaded successfully", "path": file_path}


@app.get("/health")
async def health():
    return {"status": "ok"}
