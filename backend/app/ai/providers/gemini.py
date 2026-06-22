import json
import re
from typing import Any

import google.generativeai as genai

from app.config.ai_config import AI_MODEL, MAX_OUTPUT_TOKENS, TEMPERATURE
from app.config.settings import get_settings
from app.ai.providers.base import AIProvider


class GeminiProvider(AIProvider):
    def __init__(self):
        settings = get_settings()
        if settings.gemini_api_key:
            genai.configure(api_key=settings.gemini_api_key)
        self.model_name = AI_MODEL

    def _get_model(self):
        return genai.GenerativeModel(
            self.model_name,
            generation_config={
                "temperature": TEMPERATURE,
                "max_output_tokens": MAX_OUTPUT_TOKENS,
                "response_mime_type": "application/json",
            },
        )

    def _get_text_model(self):
        return genai.GenerativeModel(
            self.model_name,
            generation_config={
                "temperature": TEMPERATURE,
                "max_output_tokens": MAX_OUTPUT_TOKENS,
            },
        )

    def _parse_json(self, text: str) -> dict[str, Any]:
        text = text.strip()
        if text.startswith("```"):
            text = re.sub(r"^```(?:json)?\n?", "", text)
            text = re.sub(r"\n?```$", "", text)
        return json.loads(text)

    async def generate_json(self, system_prompt: str, user_prompt: str) -> dict[str, Any]:
        model = self._get_model()
        prompt = f"{system_prompt}\n\n{user_prompt}"
        response = await model.generate_content_async(prompt)
        return self._parse_json(response.text)

    async def generate_text(self, system_prompt: str, user_prompt: str) -> str:
        model = self._get_text_model()
        prompt = f"{system_prompt}\n\n{user_prompt}"
        response = await model.generate_content_async(prompt)
        return response.text.strip()

    async def transcribe_audio(self, audio_path: str) -> str:
        model = self._get_text_model()
        uploaded = genai.upload_file(audio_path)
        prompt = (
            "Transcribe this field visit voice recording accurately. "
            "Return only the transcript text, no additional commentary."
        )
        response = await model.generate_content_async([uploaded, prompt])
        return response.text.strip()

    async def analyze_image(self, image_path: str, context: str = "") -> dict[str, Any]:
        from PIL import Image

        model = self._get_model()
        img = Image.open(image_path)
        prompt = (
            f"Analyze this field visit image. Context: {context or 'NGO field visit'}. "
            "Return JSON with keys: observation (string), concerns (array of strings), "
            "tags (array of strings)."
        )
        response = await model.generate_content_async([prompt, img])
        return self._parse_json(response.text)
