import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))
os.environ.setdefault("FSA_WHISPER_ENABLED", "false")
os.environ.setdefault("FSA_WHISPER_ALLOW_DOWNLOAD", "false")

from app.config import get_settings
from app.main import app
from app.services.intent.service import IntentService
from app.services.transcription import WhisperEngine

settings = get_settings()
app.state.settings = settings
app.state.whisper = WhisperEngine(settings)
app.state.intent = IntentService()
