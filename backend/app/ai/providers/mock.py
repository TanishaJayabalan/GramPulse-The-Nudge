from typing import Any

from app.ai.providers.base import AIProvider


class MockProvider(AIProvider):
    """Fallback provider when no API key is configured."""

    async def generate_json(self, system_prompt: str, user_prompt: str) -> dict[str, Any]:
        return {
            "summary": (
                "Field visit documented community concerns regarding resource access "
                "and program implementation. Stakeholders expressed mixed sentiment "
                "about recent interventions."
            ),
            "key_findings": [
                "Community members report delays in scheme disbursement",
                "Local water infrastructure requires maintenance",
                "Self-help groups show strong engagement with livelihood programs",
            ],
            "blockers": [
                "Limited access to agricultural inputs during peak season",
                "Incomplete documentation blocking subsidy claims",
            ],
            "sentiment": "neutral",
            "sentiment_confidence": 0.72,
            "followups": [
                "Schedule follow-up with block-level agriculture officer",
                "Document water infrastructure gaps for district review",
                "Connect SHG leaders with market linkage program",
            ],
            "issue_categories": ["Water", "Agriculture", "Government Support"],
        }

    async def generate_text(self, system_prompt: str, user_prompt: str) -> str:
        return user_prompt[:500] if user_prompt else "No content provided."

    async def transcribe_audio(self, audio_path: str) -> str:
        return (
            "During today's field visit, community members shared concerns about "
            "water scarcity affecting crop yields. Several farmers mentioned delayed "
            "fertilizer subsidy disbursements. The local SHG group expressed interest "
            "in expanding their livelihood activities."
        )

    async def analyze_image(self, image_path: str, context: str = "") -> dict[str, Any]:
        return {
            "observation": (
                "Image shows agricultural field with visible crop stress, "
                "possibly due to irrigation issues or nutrient deficiency."
            ),
            "concerns": [
                "Signs of water stress on crops",
                "Uneven crop growth patterns",
            ],
            "tags": ["agriculture", "irrigation", "crop-health"],
        }
