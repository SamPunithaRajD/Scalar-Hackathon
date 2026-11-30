import io
import wave

import numpy as np
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.errors import ApiError
from app.main import create_app
from app.services.intent.service import IntentService


def wav_bytes(seconds: float = 1.0, amplitude: float = 0.3, rate: int = 16000) -> bytes:
    t = np.arange(int(seconds * rate)) / rate
    samples = (amplitude * np.sin(2 * np.pi * 220 * t) * 32767).astype(np.int16)
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(rate)
        out.writeframes(samples.tobytes())
    return buffer.getvalue()


class FakeWhisper:
    def __init__(self, available: bool = True, text: str = "I want water please", error: ApiError | None = None):
        self.available = available
        self.text = text
        self.error = error
        self.calls = []

    def status(self) -> dict:
        state = "cached" if self.available else "disabled"
        return {"engine": "faster-whisper", "model": "base", "available": self.available, "state": state, "detail": "test"}

    def transcribe(self, samples, language):
        self.calls.append((len(samples), language))
        if not self.available:
            raise ApiError(503, "TRANSCRIPTION_UNAVAILABLE", "test unavailable")
        if self.error:
            raise self.error
        return {
            "text": self.text,
            "language": language or "en",
            "language_probability": None if language else 0.98,
            "segments": [{"start": 0.0, "end": 1.0, "text": self.text, "no_speech_probability": 0.01}],
            "engine": "faster-whisper",
            "model": "base",
        }


@pytest.fixture
def settings():
    return Settings(_env_file=None, whisper_enabled=True)


@pytest.fixture
def make_client(settings):
    def build(whisper=None, intent=None, **overrides):
        config = settings.model_copy(update=overrides)
        app = create_app(config, whisper=whisper or FakeWhisper(), intent=intent or IntentService())
        return TestClient(app)

    return build


@pytest.fixture
def client(make_client):
    with make_client() as test_client:
        yield test_client
