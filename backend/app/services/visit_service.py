import json
from datetime import datetime, timedelta
from collections import Counter, defaultdict

from sqlalchemy.orm import Session

from app.models.models import FieldVisit, AIDebrief, EmergingAlert
from app.repositories.visit_repository import VisitRepository, AlertRepository
from app.schemas.schemas import (
    DebriefInput,
    DebriefOutput,
    DashboardOverview,
    SentimentTrendPoint,
    IssueCategoryCount,
    MapDistrictData,
    RecentDebriefItem,
)
from app.ai.providers import get_ai_provider
from app.ai.prompts.debrief import DEBRIEF_SYSTEM_PROMPT, INSIGHTS_SYSTEM_PROMPT
from app.config.ai_config import MAX_RETRIES


SENTIMENT_SCORES = {"positive": 1.0, "neutral": 0.5, "negative": 0.0}

DISTRICT_COORDS = {
    "Tumkur": (13.3409, 77.1010),
    "Hassan": (13.0072, 76.0962),
    "Kolar": (13.1360, 78.1290),
    "Mysuru": (12.2958, 76.6394),
    "Mandya": (12.5218, 76.8951),
    "Chitradurga": (14.2251, 76.3980),
    "Davanagere": (14.4644, 75.9218),
    "Shimoga": (13.9299, 75.5681),
    "Bellary": (15.1394, 76.9214),
    "Raichur": (16.2076, 77.3463),
}


class AIService:
    def __init__(self):
        self.provider = get_ai_provider()

    async def generate_debrief(self, data: DebriefInput) -> DebriefOutput:
        user_prompt = json.dumps(
            {
                "notes": data.notes,
                "transcript": data.transcript,
                "location": data.location,
                "program_area": data.program_area,
                "image_observations": data.image_observations,
            },
            indent=2,
        )

        last_error = None
        for _ in range(MAX_RETRIES):
            try:
                result = await self.provider.generate_json(DEBRIEF_SYSTEM_PROMPT, user_prompt)
                return DebriefOutput(
                    summary=result.get("summary", ""),
                    key_findings=result.get("key_findings", []),
                    blockers=result.get("blockers", []),
                    sentiment=result.get("sentiment", "neutral"),
                    sentiment_confidence=float(result.get("sentiment_confidence", 0.5)),
                    followups=result.get("followups", []),
                    issue_categories=result.get("issue_categories", []),
                )
            except Exception as e:
                last_error = e
                continue
        raise ValueError(f"Failed to generate debrief after {MAX_RETRIES} retries: {last_error}")

    async def transcribe(self, audio_path: str) -> str:
        return await self.provider.transcribe_audio(audio_path)

    async def analyze_image(self, image_path: str, context: str = "") -> dict:
        return await self.provider.analyze_image(image_path, context)


class DashboardService:
    def __init__(self, db: Session):
        self.db = db
        self.visit_repo = VisitRepository(db)
        self.alert_repo = AlertRepository(db)
        self.ai = AIService()

    def _avg_sentiment(self, debriefs: list[AIDebrief]) -> tuple[str, float]:
        if not debriefs:
            return "neutral", 0.5
        scores = [SENTIMENT_SCORES.get(d.sentiment or "neutral", 0.5) for d in debriefs]
        avg = sum(scores) / len(scores)
        if avg >= 0.65:
            return "positive", avg
        if avg <= 0.35:
            return "negative", avg
        return "neutral", avg

    async def get_overview(self) -> DashboardOverview:
        visits = self.visit_repo.get_all()
        debriefs = [v.debrief for v in visits if v.debrief]
        districts = set(v.district for v in visits if v.district)
        alerts = self.alert_repo.get_all()
        avg_label, avg_score = self._avg_sentiment(debriefs)
        pending = len([v for v in visits if v.status in ("draft", "processing")])

        insights = self._generate_insights(visits, debriefs)

        return DashboardOverview(
            total_visits=len(visits),
            active_districts=len(districts),
            emerging_issues=len(alerts),
            avg_sentiment=avg_label,
            avg_sentiment_score=round(avg_score, 2),
            pending_reviews=pending,
            ai_insights=insights,
        )

    def _generate_insights(self, visits: list[FieldVisit], debriefs: list[AIDebrief]) -> list[str]:
        category_counter: Counter = Counter()
        district_issues: defaultdict[str, set] = defaultdict(set)
        now = datetime.utcnow()
        this_month = [v for v in visits if v.created_at and v.created_at >= now - timedelta(days=30)]
        last_month = [
            v
            for v in visits
            if v.created_at
            and now - timedelta(days=60) <= v.created_at < now - timedelta(days=30)
        ]

        for d in debriefs:
            if d.issue_categories_json:
                for cat in d.issue_categories_json:
                    category_counter[cat] += 1
            visit = next((v for v in visits if v.id == d.visit_id), None)
            if visit and visit.district and d.issue_categories_json:
                for cat in d.issue_categories_json:
                    district_issues[cat].add(visit.district)

        insights = []

        if category_counter:
            top_cat, top_count = category_counter.most_common(1)[0]
            pct_change = 0
            if last_month:
                pct_change = int(((len(this_month) - len(last_month)) / max(len(last_month), 1)) * 100)
            insights.append(
                f"{top_cat} issues reported most frequently ({top_count} visits), "
                f"with {abs(pct_change)}% {'increase' if pct_change >= 0 else 'decrease'} in visit volume this month."
            )

        for cat, districts in district_issues.items():
            if len(districts) >= 3:
                district_list = ", ".join(sorted(districts)[:5])
                insights.append(
                    f"{cat} concerns now appear across {len(districts)} districts including {district_list}."
                )

        negative_debriefs = [d for d in debriefs if d.sentiment == "negative"]
        if negative_debriefs:
            neg_districts = set()
            for d in negative_debriefs:
                visit = next((v for v in visits if v.id == d.visit_id), None)
                if visit and visit.district:
                    neg_districts.add(visit.district)
            if neg_districts:
                insights.append(
                    f"Community sentiment declined in {len(neg_districts)} regions "
                    f"({', '.join(sorted(neg_districts)[:3])}) affected by service delivery gaps."
                )

        if not insights:
            insights = [
                "Field visit data is being collected across multiple districts.",
                "Continue monitoring emerging patterns as more debriefs are submitted.",
                "Engage field teams to document observations consistently.",
            ]

        return insights[:5]

    def get_sentiment_trend(self) -> list[SentimentTrendPoint]:
        visits = self.visit_repo.get_all()
        by_date: defaultdict[str, dict] = defaultdict(lambda: {"positive": 0, "neutral": 0, "negative": 0})

        for v in visits:
            if v.debrief and v.visit_date:
                date_key = v.visit_date.strftime("%Y-%m-%d")
                sentiment = v.debrief.sentiment or "neutral"
                by_date[date_key][sentiment] = by_date[date_key].get(sentiment, 0) + 1

        return [
            SentimentTrendPoint(date=k, **by_date[k])
            for k in sorted(by_date.keys())
        ]

    def get_issue_distribution(self) -> list[IssueCategoryCount]:
        visits = self.visit_repo.get_all()
        counter: Counter = Counter()
        for v in visits:
            if v.debrief and v.debrief.issue_categories_json:
                for cat in v.debrief.issue_categories_json:
                    counter[cat] += 1
        return [IssueCategoryCount(category=k, count=v) for k, v in counter.most_common()]

    def get_map_data(self) -> list[MapDistrictData]:
        visits = self.visit_repo.get_all()
        district_data: defaultdict[str, dict] = defaultdict(
            lambda: {"count": 0, "sentiments": [], "state": ""}
        )

        for v in visits:
            if v.district:
                district_data[v.district]["count"] += 1
                district_data[v.district]["state"] = v.state or "Karnataka"
                if v.debrief and v.debrief.sentiment:
                    district_data[v.district]["sentiments"].append(v.debrief.sentiment)

        result = []
        for district, data in district_data.items():
            coords = DISTRICT_COORDS.get(district, (12.9716, 77.5946))
            sentiments = data["sentiments"]
            if sentiments:
                scores = [SENTIMENT_SCORES.get(s, 0.5) for s in sentiments]
                avg = sum(scores) / len(scores)
                label = "positive" if avg >= 0.65 else "negative" if avg <= 0.35 else "neutral"
            else:
                label = "neutral"
            result.append(
                MapDistrictData(
                    district=district,
                    state=data["state"],
                    latitude=coords[0],
                    longitude=coords[1],
                    visit_count=data["count"],
                    avg_sentiment=label,
                )
            )
        return result

    def get_recent_debriefs(self, limit: int = 8) -> list[RecentDebriefItem]:
        visits = self.visit_repo.get_all()
        items = []
        for v in visits:
            if v.debrief:
                items.append(
                    RecentDebriefItem(
                        id=v.debrief.id,
                        visit_id=v.id,
                        title=v.title,
                        district=v.district,
                        sentiment=v.debrief.sentiment,
                        summary=v.debrief.summary,
                        created_at=v.debrief.created_at,
                    )
                )
        return items[:limit]


class EmergingAlertService:
    def __init__(self, db: Session):
        self.db = db
        self.visit_repo = VisitRepository(db)
        self.alert_repo = AlertRepository(db)

    def analyze_and_generate(self) -> list[EmergingAlert]:
        visits = self.visit_repo.get_all()
        now = datetime.utcnow()

        category_by_month: defaultdict[str, defaultdict[str, int]] = defaultdict(lambda: defaultdict(int))
        category_districts: defaultdict[str, set] = defaultdict(set)

        for v in visits:
            if not v.debrief or not v.debrief.issue_categories_json:
                continue
            month_key = (v.created_at or now).strftime("%Y-%m")
            for cat in v.debrief.issue_categories_json:
                category_by_month[cat][month_key] += 1
                if v.district:
                    category_districts[cat].add(v.district)

        current_month = now.strftime("%Y-%m")
        prev_month = (now.replace(day=1) - timedelta(days=1)).strftime("%Y-%m")

        self.alert_repo.clear_all()
        alerts = []

        for category, months in category_by_month.items():
            current = months.get(current_month, 0)
            previous = months.get(prev_month, 0)
            districts = category_districts[category]

            if current >= 2 and len(districts) >= 2:
                growth = 0
                if previous > 0:
                    growth = int(((current - previous) / previous) * 100)
                elif current >= 3:
                    growth = 100

                if growth >= 20 or (current >= 3 and len(districts) >= 3):
                    severity = "high" if growth >= 50 or len(districts) >= 4 else "medium"
                    district_list = sorted(districts)
                    alerts.append(
                        EmergingAlert(
                            title=f"Emerging Issue: {category}",
                            description=(
                                f"{category} reported in {', '.join(district_list[:5])}. "
                                f"Increase: {growth}% month-over-month. "
                                f"Recommended Action: Conduct district-level review."
                            ),
                            severity=severity,
                            affected_districts_json=district_list,
                        )
                    )

        for alert in alerts:
            self.alert_repo.create(alert)

        return alerts

    def get_alerts(self) -> list[EmergingAlert]:
        alerts = self.alert_repo.get_all()
        if not alerts:
            return self.analyze_and_generate()
        return alerts
