from datetime import datetime
from sqlalchemy import String, Text, Float, Integer, DateTime, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(50), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    field_visits: Mapped[list["FieldVisit"]] = relationship(back_populates="creator")


class FieldVisit(Base):
    __tablename__ = "field_visits"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    location_name: Mapped[str | None] = mapped_column(String(500), nullable=True)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    district: Mapped[str | None] = mapped_column(String(255), nullable=True)
    state: Mapped[str | None] = mapped_column(String(255), nullable=True)
    program_area: Mapped[str | None] = mapped_column(String(255), nullable=True)
    visit_date: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    stakeholders: Mapped[str | None] = mapped_column(Text, nullable=True)
    raw_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    transcript: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="draft")
    created_by: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    creator: Mapped["User | None"] = relationship(back_populates="field_visits")
    images: Mapped[list["VisitImage"]] = relationship(
        back_populates="visit", cascade="all, delete-orphan"
    )
    audio_files: Mapped[list["VisitAudio"]] = relationship(
        back_populates="visit", cascade="all, delete-orphan"
    )
    debrief: Mapped["AIDebrief | None"] = relationship(
        back_populates="visit", cascade="all, delete-orphan", uselist=False
    )


class VisitImage(Base):
    __tablename__ = "visit_images"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    visit_id: Mapped[int] = mapped_column(Integer, ForeignKey("field_visits.id"), nullable=False)
    image_url: Mapped[str] = mapped_column(String(1000), nullable=False)
    ai_observation: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    visit: Mapped["FieldVisit"] = relationship(back_populates="images")


class VisitAudio(Base):
    __tablename__ = "visit_audio"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    visit_id: Mapped[int] = mapped_column(Integer, ForeignKey("field_visits.id"), nullable=False)
    audio_url: Mapped[str] = mapped_column(String(1000), nullable=False)
    duration: Mapped[float | None] = mapped_column(Float, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    visit: Mapped["FieldVisit"] = relationship(back_populates="audio_files")


class AIDebrief(Base):
    __tablename__ = "ai_debriefs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    visit_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("field_visits.id"), nullable=False, unique=True
    )
    summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    key_findings_json: Mapped[list | None] = mapped_column(JSON, nullable=True)
    blockers_json: Mapped[list | None] = mapped_column(JSON, nullable=True)
    sentiment: Mapped[str | None] = mapped_column(String(50), nullable=True)
    sentiment_confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    followups_json: Mapped[list | None] = mapped_column(JSON, nullable=True)
    issue_categories_json: Mapped[list | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    visit: Mapped["FieldVisit"] = relationship(back_populates="debrief")


class EmergingAlert(Base):
    __tablename__ = "emerging_alerts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    severity: Mapped[str] = mapped_column(String(50), default="medium")
    affected_districts_json: Mapped[list | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
