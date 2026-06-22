import os
import uuid
import shutil
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.models import FieldVisit, AIDebrief, VisitImage, VisitAudio
from app.repositories.visit_repository import VisitRepository
from app.schemas.schemas import (
    FieldVisitCreate,
    FieldVisitUpdate,
    FieldVisitResponse,
    AIDebriefBase,
    AIDebriefResponse,
    DebriefInput,
    DebriefOutput,
    TranscribeResponse,
    ImageAnalysisResponse,
    EmergingAlertResponse,
    DashboardOverview,
    SentimentTrendPoint,
    IssueCategoryCount,
    MapDistrictData,
    RecentDebriefItem,
)
from app.services.visit_service import AIService, DashboardService, EmergingAlertService
from app.config.settings import get_settings

router = APIRouter()
settings = get_settings()


def _visit_to_response(visit: FieldVisit) -> FieldVisitResponse:
    debrief = None
    if visit.debrief:
        debrief = AIDebriefResponse(
            id=visit.debrief.id,
            visit_id=visit.debrief.visit_id,
            summary=visit.debrief.summary,
            key_findings=visit.debrief.key_findings_json or [],
            blockers=visit.debrief.blockers_json or [],
            sentiment=visit.debrief.sentiment,
            sentiment_confidence=visit.debrief.sentiment_confidence,
            followups=visit.debrief.followups_json or [],
            issue_categories=visit.debrief.issue_categories_json or [],
            created_at=visit.debrief.created_at,
        )
    return FieldVisitResponse(
        id=visit.id,
        title=visit.title,
        location_name=visit.location_name,
        latitude=visit.latitude,
        longitude=visit.longitude,
        district=visit.district,
        state=visit.state,
        program_area=visit.program_area,
        visit_date=visit.visit_date,
        stakeholders=visit.stakeholders,
        raw_notes=visit.raw_notes,
        transcript=visit.transcript,
        status=visit.status,
        created_by=visit.created_by,
        created_at=visit.created_at,
        updated_at=visit.updated_at,
        images=visit.images,
        audio_files=visit.audio_files,
        debrief=debrief,
    )


@router.get("/visits", response_model=list[FieldVisitResponse])
def list_visits(
    status: str | None = None,
    created_by: int | None = None,
    db: Session = Depends(get_db),
):
    repo = VisitRepository(db)
    visits = repo.get_all(status=status, created_by=created_by)
    return [_visit_to_response(v) for v in visits]


@router.post("/visits", response_model=FieldVisitResponse, status_code=201)
def create_visit(data: FieldVisitCreate, db: Session = Depends(get_db)):
    repo = VisitRepository(db)
    visit = FieldVisit(**data.model_dump())
    visit = repo.create(visit)
    return _visit_to_response(visit)


@router.get("/visits/{visit_id}", response_model=FieldVisitResponse)
def get_visit(visit_id: int, db: Session = Depends(get_db)):
    repo = VisitRepository(db)
    visit = repo.get_by_id(visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Visit not found")
    return _visit_to_response(visit)


@router.put("/visits/{visit_id}", response_model=FieldVisitResponse)
def update_visit(visit_id: int, data: FieldVisitUpdate, db: Session = Depends(get_db)):
    repo = VisitRepository(db)
    visit = repo.get_by_id(visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Visit not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(visit, key, value)
    visit.updated_at = datetime.utcnow()
    visit = repo.update(visit)
    return _visit_to_response(visit)


@router.post("/visits/{visit_id}/images", response_model=FieldVisitResponse)
async def upload_images(
    visit_id: int,
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
):
    repo = VisitRepository(db)
    visit = repo.get_by_id(visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Visit not found")

    os.makedirs(f"{settings.upload_dir}/images", exist_ok=True)
    ai_service = AIService()

    for file in files:
        ext = os.path.splitext(file.filename or "img.jpg")[1] or ".jpg"
        filename = f"{uuid.uuid4()}{ext}"
        filepath = os.path.join(settings.upload_dir, "images", filename)
        with open(filepath, "wb") as f:
            shutil.copyfileobj(file.file, f)

        try:
            analysis = await ai_service.analyze_image(filepath, visit.program_area or "")
            observation = analysis.get("observation", "")
        except Exception:
            observation = "Image uploaded successfully."

        image = VisitImage(
            visit_id=visit_id,
            image_url=f"/uploads/images/{filename}",
            ai_observation=observation,
        )
        repo.add_image(image)

    visit = repo.get_by_id(visit_id)
    return _visit_to_response(visit)


@router.post("/visits/{visit_id}/audio", response_model=FieldVisitResponse)
async def upload_audio(
    visit_id: int,
    file: UploadFile = File(...),
    duration: float = Form(0),
    db: Session = Depends(get_db),
):
    repo = VisitRepository(db)
    visit = repo.get_by_id(visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Visit not found")

    os.makedirs(f"{settings.upload_dir}/audio", exist_ok=True)
    ext = os.path.splitext(file.filename or "audio.webm")[1] or ".webm"
    filename = f"{uuid.uuid4()}{ext}"
    filepath = os.path.join(settings.upload_dir, "audio", filename)
    with open(filepath, "wb") as f:
        shutil.copyfileobj(file.file, f)

    ai_service = AIService()
    try:
        transcript = await ai_service.transcribe(filepath)
        visit.transcript = (visit.transcript or "") + "\n" + transcript
        visit.updated_at = datetime.utcnow()
        repo.update(visit)
    except Exception:
        pass

    audio = VisitAudio(
        visit_id=visit_id,
        audio_url=f"/uploads/audio/{filename}",
        duration=duration,
    )
    repo.add_audio(audio)

    visit = repo.get_by_id(visit_id)
    return _visit_to_response(visit)


@router.post("/visits/{visit_id}/debrief", response_model=AIDebriefResponse)
async def save_debrief(
    visit_id: int,
    data: AIDebriefBase,
    db: Session = Depends(get_db),
):
    repo = VisitRepository(db)
    visit = repo.get_by_id(visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Visit not found")

    if visit.debrief:
        visit.debrief.summary = data.summary
        visit.debrief.key_findings_json = data.key_findings
        visit.debrief.blockers_json = data.blockers
        visit.debrief.sentiment = data.sentiment
        visit.debrief.sentiment_confidence = data.sentiment_confidence
        visit.debrief.followups_json = data.followups
        visit.debrief.issue_categories_json = data.issue_categories
        debrief = repo.update_debrief(visit.debrief)
    else:
        debrief = AIDebrief(
            visit_id=visit_id,
            summary=data.summary,
            key_findings_json=data.key_findings,
            blockers_json=data.blockers,
            sentiment=data.sentiment,
            sentiment_confidence=data.sentiment_confidence,
            followups_json=data.followups,
            issue_categories_json=data.issue_categories,
        )
        debrief = repo.save_debrief(debrief)

    visit.status = "completed"
    visit.updated_at = datetime.utcnow()
    repo.update(visit)

    return AIDebriefResponse(
        id=debrief.id,
        visit_id=debrief.visit_id,
        summary=debrief.summary,
        key_findings=debrief.key_findings_json or [],
        blockers=debrief.blockers_json or [],
        sentiment=debrief.sentiment,
        sentiment_confidence=debrief.sentiment_confidence,
        followups=debrief.followups_json or [],
        issue_categories=debrief.issue_categories_json or [],
        created_at=debrief.created_at,
    )


ai_router = APIRouter(prefix="/ai", tags=["ai"])


@ai_router.post("/transcribe", response_model=TranscribeResponse)
async def transcribe_audio(file: UploadFile = File(...)):
    os.makedirs(f"{settings.upload_dir}/audio", exist_ok=True)
    ext = os.path.splitext(file.filename or "audio.webm")[1] or ".webm"
    filename = f"{uuid.uuid4()}{ext}"
    filepath = os.path.join(settings.upload_dir, "audio", filename)
    with open(filepath, "wb") as f:
        shutil.copyfileobj(file.file, f)

    ai_service = AIService()
    transcript = await ai_service.transcribe(filepath)
    return TranscribeResponse(transcript=transcript)


@ai_router.post("/image-analysis", response_model=ImageAnalysisResponse)
async def analyze_image(
    file: UploadFile = File(...),
    context: str = Form(""),
):
    os.makedirs(f"{settings.upload_dir}/images", exist_ok=True)
    ext = os.path.splitext(file.filename or "img.jpg")[1] or ".jpg"
    filename = f"{uuid.uuid4()}{ext}"
    filepath = os.path.join(settings.upload_dir, "images", filename)
    with open(filepath, "wb") as f:
        shutil.copyfileobj(file.file, f)

    ai_service = AIService()
    result = await ai_service.analyze_image(filepath, context)
    return ImageAnalysisResponse(
        observation=result.get("observation", ""),
        concerns=result.get("concerns", []),
        tags=result.get("tags", []),
    )


@ai_router.post("/generate-debrief", response_model=DebriefOutput)
async def generate_debrief(data: DebriefInput):
    ai_service = AIService()
    return await ai_service.generate_debrief(data)


@ai_router.get("/emerging-alerts", response_model=list[EmergingAlertResponse])
def get_emerging_alerts(db: Session = Depends(get_db)):
    service = EmergingAlertService(db)
    alerts = service.get_alerts()
    return [
        EmergingAlertResponse(
            id=a.id,
            title=a.title,
            description=a.description,
            severity=a.severity,
            affected_districts=a.affected_districts_json or [],
            created_at=a.created_at,
        )
        for a in alerts
    ]


dashboard_router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@dashboard_router.get("/overview", response_model=DashboardOverview)
async def dashboard_overview(db: Session = Depends(get_db)):
    service = DashboardService(db)
    return await service.get_overview()


@dashboard_router.get("/sentiment", response_model=list[SentimentTrendPoint])
def dashboard_sentiment(db: Session = Depends(get_db)):
    service = DashboardService(db)
    return service.get_sentiment_trend()


@dashboard_router.get("/issues", response_model=list[IssueCategoryCount])
def dashboard_issues(db: Session = Depends(get_db)):
    service = DashboardService(db)
    return service.get_issue_distribution()


@dashboard_router.get("/map", response_model=list[MapDistrictData])
def dashboard_map(db: Session = Depends(get_db)):
    service = DashboardService(db)
    return service.get_map_data()


@dashboard_router.get("/recent-debriefs", response_model=list[RecentDebriefItem])
def dashboard_recent_debriefs(db: Session = Depends(get_db)):
    service = DashboardService(db)
    return service.get_recent_debriefs()
