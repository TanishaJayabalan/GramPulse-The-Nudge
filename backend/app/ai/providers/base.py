from abc import ABC, abstractmethod
from typing import Any


class AIProvider(ABC):
    @abstractmethod
    async def generate_json(self, system_prompt: str, user_prompt: str) -> dict[str, Any]:
        pass

    @abstractmethod
    async def generate_text(self, system_prompt: str, user_prompt: str) -> str:
        pass

    @abstractmethod
    async def transcribe_audio(self, audio_path: str) -> str:
        pass

    @abstractmethod
    async def analyze_image(self, image_path: str, context: str = "") -> dict[str, Any]:
        pass
