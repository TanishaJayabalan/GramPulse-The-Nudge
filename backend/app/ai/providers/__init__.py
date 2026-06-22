from app.config.ai_config import AI_PROVIDER
from app.config.settings import get_settings
from app.ai.providers.base import AIProvider
from app.ai.providers.gemini import GeminiProvider
from app.ai.providers.mock import MockProvider


def get_ai_provider() -> AIProvider:
    settings = get_settings()
    if AI_PROVIDER == "gemini" and settings.gemini_api_key:
        return GeminiProvider()
    return MockProvider()
