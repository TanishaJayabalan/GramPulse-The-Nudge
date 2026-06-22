from sqlalchemy.orm import Session, joinedload

from app.models.models import FieldVisit, AIDebrief, EmergingAlert, VisitImage, VisitAudio


class VisitRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_all(self, status: str | None = None, created_by: int | None = None) -> list[FieldVisit]:
        query = self.db.query(FieldVisit).options(
            joinedload(FieldVisit.images),
            joinedload(FieldVisit.audio_files),
            joinedload(FieldVisit.debrief),
        )
        if status:
            query = query.filter(FieldVisit.status == status)
        if created_by:
            query = query.filter(FieldVisit.created_by == created_by)
        return query.order_by(FieldVisit.created_at.desc()).all()

    def get_by_id(self, visit_id: int) -> FieldVisit | None:
        return (
            self.db.query(FieldVisit)
            .options(
                joinedload(FieldVisit.images),
                joinedload(FieldVisit.audio_files),
                joinedload(FieldVisit.debrief),
            )
            .filter(FieldVisit.id == visit_id)
            .first()
        )

    def create(self, visit: FieldVisit) -> FieldVisit:
        self.db.add(visit)
        self.db.commit()
        self.db.refresh(visit)
        return visit

    def update(self, visit: FieldVisit) -> FieldVisit:
        self.db.commit()
        self.db.refresh(visit)
        return visit

    def delete(self, visit: FieldVisit) -> None:
        self.db.delete(visit)
        self.db.commit()

    def add_image(self, image: VisitImage) -> VisitImage:
        self.db.add(image)
        self.db.commit()
        self.db.refresh(image)
        return image

    def add_audio(self, audio: VisitAudio) -> VisitAudio:
        self.db.add(audio)
        self.db.commit()
        self.db.refresh(audio)
        return audio

    def save_debrief(self, debrief: AIDebrief) -> AIDebrief:
        self.db.add(debrief)
        self.db.commit()
        self.db.refresh(debrief)
        return debrief

    def update_debrief(self, debrief: AIDebrief) -> AIDebrief:
        self.db.commit()
        self.db.refresh(debrief)
        return debrief


class AlertRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_all(self) -> list[EmergingAlert]:
        return self.db.query(EmergingAlert).order_by(EmergingAlert.created_at.desc()).all()

    def create(self, alert: EmergingAlert) -> EmergingAlert:
        self.db.add(alert)
        self.db.commit()
        self.db.refresh(alert)
        return alert

    def clear_all(self) -> None:
        self.db.query(EmergingAlert).delete()
        self.db.commit()
