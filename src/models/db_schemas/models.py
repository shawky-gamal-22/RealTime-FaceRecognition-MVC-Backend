# pyrefly: ignore [missing-import]
from sqlalchemy import Column, Integer, String, ForeignKey, DateTime

# pyrefly: ignore [missing-import]
from sqlalchemy.orm import relationship

# pyrefly: ignore [missing-import]
from pgvector.sqlalchemy import Vector
import datetime
from src.models.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    embeddings = relationship(
        "FaceEmbedding", back_populates="user", cascade="all, delete"
    )
    logs = relationship("AttendanceLog", back_populates="user", cascade="all, delete")


class FaceEmbedding(Base):
    __tablename__ = "face_embeddings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"))
    embedding = Column(Vector(512), nullable=False)

    user = relationship("User", back_populates="embeddings")


def get_egypt_time():
    egypt_tz = datetime.timezone(datetime.timedelta(hours=3))
    return datetime.datetime.now(egypt_tz).replace(tzinfo=None)


class AttendanceLog(Base):
    __tablename__ = "attendance_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"))
    checked_in_at = Column(DateTime, default=get_egypt_time)

    user = relationship("User", back_populates="logs")
