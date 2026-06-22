from datetime import datetime, timedelta
import random

from sqlalchemy.orm import Session

from app.models.models import User, FieldVisit, AIDebrief, EmergingAlert


DISTRICTS = [
    ("Tumkur", "Karnataka", 13.3409, 77.1010),
    ("Hassan", "Karnataka", 13.0072, 76.0962),
    ("Kolar", "Karnataka", 13.1360, 78.1290),
    ("Mysuru", "Karnataka", 12.2958, 76.6394),
    ("Mandya", "Karnataka", 12.5218, 76.8951),
    ("Chitradurga", "Karnataka", 14.2251, 76.3980),
    ("Davanagere", "Karnataka", 14.4644, 75.9218),
    ("Shimoga", "Karnataka", 13.9299, 75.5681),
    ("Bellary", "Karnataka", 15.1394, 76.9214),
    ("Raichur", "Karnataka", 16.2076, 77.3463),
]

PROGRAM_AREAS = [
    "Water & Sanitation",
    "Agriculture & Livelihood",
    "Healthcare Outreach",
    "Education Access",
    "Women's Empowerment",
    "Financial Inclusion",
]

TOPICS = {
    "Water scarcity": {
        "categories": ["Water", "Infrastructure"],
        "findings": [
            "Community reports 40% reduction in groundwater levels",
            "Existing borewells failing during peak summer months",
            "Women travel 2+ km daily for drinking water",
        ],
        "blockers": [
            "Delayed approval for new borewell installation",
            "Insufficient budget for pipeline extension",
        ],
    },
    "Crop disease": {
        "categories": ["Agriculture"],
        "findings": [
            "Leaf blight affecting 30% of standing crop",
            "Farmers lack access to diagnostic services",
            "Crop loss estimated at 15-20% in affected fields",
        ],
        "blockers": [
            "Agriculture extension officer visits infrequent",
            "Pesticide availability limited at local shops",
        ],
    },
    "Irrigation challenges": {
        "categories": ["Water", "Agriculture", "Infrastructure"],
        "findings": [
            "Canal irrigation schedule inconsistent",
            "Tail-end farmers receive inadequate water share",
            "Drip irrigation adoption below 10% in target villages",
        ],
        "blockers": [
            "Canal desilting not completed before monsoon",
            "Subsidized drip kits delivery delayed",
        ],
    },
    "Fertilizer access": {
        "categories": ["Agriculture", "Finance"],
        "findings": [
            "Fertilizer prices increased 25% since last season",
            "Cooperative society stock insufficient for demand",
            "Farmers resorting to unverified local suppliers",
        ],
        "blockers": [
            "Subsidy disbursement delayed by 6 weeks",
            "Transport costs prohibitive for small farmers",
        ],
    },
    "Government scheme awareness": {
        "categories": ["Government Support", "Education"],
        "findings": [
            "Only 35% of eligible farmers aware of PM-KISAN",
            "Documentation requirements unclear to community",
            "Successful enrollees not receiving timely payments",
        ],
        "blockers": [
            "Limited outreach by block-level officials",
            "Digital literacy barriers for online applications",
        ],
    },
    "Loan accessibility": {
        "categories": ["Finance", "Livelihood"],
        "findings": [
            "SHG members face rejection due to collateral requirements",
            "Interest rates from informal lenders exceed 36%",
            "Bank branch visits require full day travel",
        ],
        "blockers": [
            "KYC documentation incomplete for many members",
            "No banking correspondent in village",
        ],
    },
    "Market access": {
        "categories": ["Market Access", "Agriculture", "Livelihood"],
        "findings": [
            "Middlemen capture 40% of produce value",
            "No cold storage within 30 km radius",
            "Organic certification process too costly for small farmers",
        ],
        "blockers": [
            "Transport infrastructure poor during monsoon",
            "Farmer Producer Organization not yet operational",
        ],
    },
    "Livelihood programs": {
        "categories": ["Livelihood", "Finance"],
        "findings": [
            "MGNREGA work availability declined 50% this quarter",
            "Skill training programs not aligned with local opportunities",
            "Youth migration to cities increasing",
        ],
        "blockers": [
            "Work allocation delayed at panchayat level",
            "Training center 45 km away with no transport",
        ],
    },
    "Women's self-help groups": {
        "categories": ["Livelihood", "Finance"],
        "findings": [
            "SHG savings discipline strong at 95% repayment rate",
            "Groups seeking expansion into food processing",
            "Leadership rotation improving governance",
        ],
        "blockers": [
            "Market linkage support not yet available",
            "Training on bookkeeping needed",
        ],
    },
    "Healthcare outreach": {
        "categories": ["Healthcare", "Infrastructure"],
        "findings": [
            "Primary health center lacks permanent doctor",
            "Maternal health camp attendance below target",
            "Telemedicine connectivity unreliable",
        ],
        "blockers": [
            "Ambulance service response time exceeds 2 hours",
            "Essential medicines frequently out of stock",
        ],
    },
}

SENTIMENTS = ["positive", "neutral", "negative"]
SENTIMENT_WEIGHTS = [0.25, 0.45, 0.30]

SUMMARIES = {
    "positive": "Community expressed optimism about recent program interventions. Stakeholders actively engaged and reported measurable improvements in access to services.",
    "neutral": "Mixed observations from the field visit. Some progress noted in program delivery while persistent challenges remain in resource access and infrastructure.",
    "negative": "Community frustration evident regarding delayed services and unmet commitments. Urgent intervention recommended to address systemic gaps.",
}

FOLLOWUPS = [
    "Schedule follow-up meeting with district program officer",
    "Document findings for monthly review presentation",
    "Connect community leaders with relevant scheme officers",
    "Arrange technical assessment of infrastructure gaps",
    "Facilitate SHG-bank linkage meeting",
    "Request block-level agriculture officer visit",
    "Submit escalation report to state coordination unit",
    "Organize community awareness session on available schemes",
]


def seed_database(db: Session) -> None:
    existing = db.query(FieldVisit).count()
    if existing > 0:
        return

    field_worker = User(name="Priya Sharma", role="field_worker")
    manager = User(name="Rajesh Kumar", role="manager")
    db.add_all([field_worker, manager])
    db.commit()
    db.refresh(field_worker)

    topic_keys = list(TOPICS.keys())
    now = datetime.utcnow()

    for i in range(40):
        topic = topic_keys[i % len(topic_keys)]
        topic_data = TOPICS[topic]
        district_info = DISTRICTS[i % len(DISTRICTS)]
        district, state, lat, lng = district_info

        days_ago = random.randint(1, 90)
        visit_date = now - timedelta(days=days_ago)
        sentiment = random.choices(SENTIMENTS, weights=SENTIMENT_WEIGHTS)[0]

        visit = FieldVisit(
            title=f"{topic} Assessment - {district}",
            location_name=f"{district} Block, Village {random.randint(1, 20)}",
            latitude=lat + random.uniform(-0.05, 0.05),
            longitude=lng + random.uniform(-0.05, 0.05),
            district=district,
            state=state,
            program_area=random.choice(PROGRAM_AREAS),
            visit_date=visit_date,
            stakeholders=f"Village Panchayat, SHG Leaders, {random.randint(5, 25)} community members",
            raw_notes=(
                f"Conducted field visit to assess {topic.lower()} in {district}. "
                f"Met with local stakeholders and documented community feedback. "
                f"Observed conditions firsthand and recorded participant concerns."
            ),
            transcript=(
                f"During today's visit to {district}, community members highlighted issues "
                f"related to {topic.lower()}. Several participants shared personal experiences "
                f"and suggested potential solutions for program improvement."
            ),
            status="completed",
            created_by=field_worker.id,
            created_at=visit_date,
            updated_at=visit_date,
        )
        db.add(visit)
        db.flush()

        debrief = AIDebrief(
            visit_id=visit.id,
            summary=SUMMARIES[sentiment],
            key_findings_json=topic_data["findings"],
            blockers_json=topic_data["blockers"],
            sentiment=sentiment,
            sentiment_confidence=round(random.uniform(0.65, 0.95), 2),
            followups_json=random.sample(FOLLOWUPS, k=3),
            issue_categories_json=topic_data["categories"],
            created_at=visit_date + timedelta(hours=2),
        )
        db.add(debrief)

    alerts = [
        EmergingAlert(
            title="Emerging Issue: Water",
            description=(
                "Water scarcity reported in Tumkur, Hassan, Kolar. "
                "Increase: 34% month-over-month. "
                "Recommended Action: Conduct district-level review."
            ),
            severity="high",
            affected_districts_json=["Tumkur", "Hassan", "Kolar"],
        ),
        EmergingAlert(
            title="Emerging Issue: Agriculture",
            description=(
                "Agriculture concerns reported in Mandya, Mysuru, Davanagere. "
                "Increase: 28% month-over-month. "
                "Recommended Action: Deploy agriculture extension team."
            ),
            severity="medium",
            affected_districts_json=["Mandya", "Mysuru", "Davanagere"],
        ),
        EmergingAlert(
            title="Emerging Issue: Government Support",
            description=(
                "Government Support issues reported in Chitradurga, Bellary, Raichur. "
                "Increase: 22% month-over-month. "
                "Recommended Action: Review scheme outreach strategy."
            ),
            severity="medium",
            affected_districts_json=["Chitradurga", "Bellary", "Raichur"],
        ),
    ]
    db.add_all(alerts)
    db.commit()
