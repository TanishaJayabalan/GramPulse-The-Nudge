from datetime import datetime
from pydantic import BaseModel, Field


class UserBase(BaseModel):
    name: str
    role: str


class UserResponse(UserBase):
    id: int
    created_at: datetime

    model_config = {"from_attributes": True}


class VisitImageResponse(BaseModel):
    id: int
    visit_id: int
    image_url: str
    ai_observation: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class VisitAudioResponse(BaseModel):
    id: int
    visit_id: int
    audio_url: str
    duration: float | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class AIDebriefBase(BaseModel):
    summary: str | None = None
    key_findings: list[str] = Field(default_factory=list)
    blockers: list[str] = Field(default_factory=list)
    sentiment: str | None = None
    sentiment_confidence: float | None = None
    followups: list[str] = Field(default_factory=list)
    issue_categories: list[str] = Field(default_factory=list)


class AIDebriefResponse(AIDebriefBase):
    id: int
    visit_id: int
    created_at: datetime

    model_config = {"from_attributes": True}


class FieldVisitCreate(BaseModel):
    title: str
    location_name: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    district: str | None = None
    state: str | None = None
    program_area: str | None = None
    visit_date: datetime | None = None
    stakeholders: str | None = None
    raw_notes: str | None = None
    transcript: str | None = None
    status: str = "draft"
    created_by: int | None = 1


class FieldVisitUpdate(BaseModel):
    title: str | None = None
    location_name: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    district: str | None = None
    state: str | None = None
    program_area: str | None = None
    visit_date: datetime | None = None
    stakeholders: str | None = None
    raw_notes: str | None = None
    transcript: str | None = None
    status: str | None = None


class FieldVisitResponse(BaseModel):
    id: int
    title: str
    location_name: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    district: str | None = None
    state: str | None = None
    program_area: str | None = None
    visit_date: datetime | None = None
    stakeholders: str | None = None
    raw_notes: str | None = None
    transcript: str | None = None
    status: str
    created_by: int | None = None
    created_at: datetime
    updated_at: datetime
    images: list[VisitImageResponse] = Field(default_factory=list)
    audio_files: list[VisitAudioResponse] = Field(default_factory=list)
    debrief: AIDebriefResponse | None = None

    model_config = {"from_attributes": True}


class DebriefInput(BaseModel):
    notes: str = ""
    transcript: str = ""
    location: str = ""
    program_area: str = ""
    image_observations: list[str] = Field(default_factory=list)


class DebriefOutput(BaseModel):
    summary: str
    key_findings: list[str]
    blockers: list[str]
    sentiment: str
    sentiment_confidence: float
    followups: list[str]
    issue_categories: list[str]


class TranscribeResponse(BaseModel):
    transcript: str


class ImageAnalysisResponse(BaseModel):
    observation: str
    concerns: list[str] = Field(default_factory=list)
    tags: list[str] = Field(default_factory=list)


class EmergingAlertResponse(BaseModel):
    id: int
    title: str
    description: str | None = None
    severity: str
    affected_districts: list[str] = Field(default_factory=list)
    created_at: datetime

    model_config = {"from_attributes": True}


class DashboardOverview(BaseModel):
    total_visits: int
    active_districts: int
    emerging_issues: int
    avg_sentiment: str
    avg_sentiment_score: float
    pending_reviews: int
    ai_insights: list[str] = Field(default_factory=list)


class SentimentTrendPoint(BaseModel):
    date: str
    positive: int
    neutral: int
    negative: int


class IssueCategoryCount(BaseModel):
    category: str
    count: int


class MapDistrictData(BaseModel):
    district: str
    state: str
    latitude: float
    longitude: float
    visit_count: int
    avg_sentiment: str


class RecentDebriefItem(BaseModel):
    id: int
    visit_id: int
    title: str
    district: str | None
    sentiment: str | None
    summary: str | None
    created_at: datetime
