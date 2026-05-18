import os
import aiofiles
from ..config import settings


async def save_audio(session_id: str, audio_data: bytes) -> str:
    os.makedirs(settings.upload_dir, exist_ok=True)
    file_path = os.path.join(settings.upload_dir, f"{session_id}.webm")
    async with aiofiles.open(file_path, "wb") as f:
        await f.write(audio_data)
    return file_path
