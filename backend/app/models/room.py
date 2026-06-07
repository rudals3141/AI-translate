import random
import string
import uuid
from sqlalchemy import Column, String, DateTime, Boolean, Integer, Text, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..database import Base


def _generate_room_code() -> str:
    chars = string.ascii_uppercase + string.digits
    return "".join(random.choices(chars, k=6))


class Room(Base):
    __tablename__ = "rooms"

    id = Column(String(6), primary_key=True, default=_generate_room_code)
    title = Column(String(200), nullable=False)
    source_lang = Column(String(10), nullable=False, default="ko")
    host_token = Column(String(36), nullable=False, default=lambda: str(uuid.uuid4()))
    is_active = Column(Boolean, default=True, nullable=False)
    ai_summary = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    transcripts = relationship("Transcript", back_populates="room", cascade="all, delete-orphan")


class Transcript(Base):
    __tablename__ = "transcripts"

    id = Column(Integer, primary_key=True, autoincrement=True)
    room_id = Column(String(6), ForeignKey("rooms.id", ondelete="CASCADE"), nullable=False)
    original_text = Column(Text, nullable=False)
    sequence = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    room = relationship("Room", back_populates="transcripts")
    translations = relationship("TranslationCache", back_populates="transcript", cascade="all, delete-orphan")


class TranslationCache(Base):
    __tablename__ = "translation_cache"

    id = Column(Integer, primary_key=True, autoincrement=True)
    transcript_id = Column(Integer, ForeignKey("transcripts.id", ondelete="CASCADE"), nullable=False)
    target_lang = Column(String(10), nullable=False)
    translated_text = Column(Text, nullable=False)

    transcript = relationship("Transcript", back_populates="translations")

    __table_args__ = (UniqueConstraint("transcript_id", "target_lang", name="uq_transcript_lang"),)
