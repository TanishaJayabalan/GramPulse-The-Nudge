"""Placeholder for future Anthropic integration."""

from typing import Any

from app.ai.providers.base import AIProvider


class AnthropicProvider(AIProvider):
    async def generate_json(self, system_prompt: str, user_prompt: str) -> dict[str, Any]:
        raise NotImplementedError("Anthropic provider not configured")

    async def generate_text(self, system_prompt: str, user_prompt: str) -> str:
        raise NotImplementedError("Anthropic provider not configured")

    async def transcribe_audio(self, audio_path: str) -> str:
        raise NotImplementedError("Anthropic provider not configured")

    async def analyze_image(self, image_path: str, context: str = "") -> dict[str, Any]:
        raise NotImplementedError("Anthropic provider not configured")
