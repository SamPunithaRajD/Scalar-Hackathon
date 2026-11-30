import importlib.util
import logging
import threading
from pathlib import Path

import numpy as np

from app.config import Settings
from app.errors import ApiError

log = logging.getLogger(__name__)

NO_SPEECH_THRESHOLD = 0.6
TAMIL_SWITCH = 0.8


class WhisperEngine:
    engine = "faster-whisper"

    def __init__(self, settings: Settings):
        self.settings = settings
        self._models: dict[str, object] = {}
        self._error: str | None = None
        self._tamil_error: str | None = None
        self._lock = threading.Lock()

    def _installed(self) -> bool:
        return importlib.util.find_spec("faster_whisper") is not None

    def _cached(self) -> bool:
        from faster_whisper.utils import download_model

        try:
            download_model(self.settings.whisper_model, local_files_only=True, cache_dir=str(self.settings.model_dir))
        except Exception:
            return False
        return True

    def tamil_model_path(self) -> Path | None:
        path = self.settings.whisper_tamil_model
        if path and not self._tamil_error and (path / "model.bin").exists():
            return path
        return None

    def tamil_name(self) -> str:
        return self.settings.whisper_tamil_name or self.settings.whisper_tamil_model.name

    def tamil_status(self) -> dict:
        path = self.settings.whisper_tamil_model
        if not path:
            return {"configured": False, "available": False, "detail": "Tamil uses the default Whisper model."}
        if self.tamil_model_path():
            return {"configured": True, "available": True, "name": self.tamil_name(), "detail": "Tamil speech uses a dedicated local Tamil Whisper model."}
        reason = self._tamil_error or f"No model found at {path}."
        return {"configured": True, "available": False, "detail": f"{reason} Tamil uses the default Whisper model."}

    def status(self) -> dict:
        info = {"engine": self.engine, "model": self.settings.whisper_model, "tamil_model": self.tamil_status()}
        if not self.settings.whisper_enabled:
            return {**info, "available": False, "state": "disabled", "detail": "Server transcription is turned off (FSA_WHISPER_ENABLED=false)."}
        if not self._installed():
            return {**info, "available": False, "state": "not_installed", "detail": "faster-whisper is not installed on the server."}
        if "default" in self._models:
            return {**info, "available": True, "state": "ready", "detail": "Whisper is loaded."}
        if self._error:
            return {**info, "available": False, "state": "failed", "detail": self._error}
        if self._cached():
            return {**info, "available": True, "state": "cached", "detail": "Whisper weights are on disk and load on first use."}
        if self.settings.whisper_allow_download:
            return {**info, "available": True, "state": "download_on_first_use", "detail": "Whisper weights download on the first transcription."}
        return {**info, "available": False, "state": "not_downloaded", "detail": "Whisper weights are not on disk and downloads are disabled."}

    def _open(self, name: str):
        from faster_whisper import WhisperModel

        options = {"device": self.settings.whisper_device, "compute_type": self.settings.whisper_compute_type}
        if name == "ta":
            return WhisperModel(str(self.settings.whisper_tamil_model), **options)
        return WhisperModel(
            self.settings.whisper_model,
            download_root=str(self.settings.model_dir),
            local_files_only=self._cached() or not self.settings.whisper_allow_download,
            **options,
        )

    def load(self, name: str = "default"):
        if name in self._models:
            return self._models[name]
        with self._lock:
            if name not in self._models:
                log.info("loading whisper model %s", name)
                try:
                    self._models[name] = self._open(name)
                except Exception as error:
                    log.exception("whisper load failed")
                    if name == "ta":
                        self._tamil_error = f"The Tamil model could not be loaded: {error}"
                        return self.load()
                    self._error = f"Whisper could not be loaded: {error}"
                    raise ApiError(503, "TRANSCRIPTION_UNAVAILABLE", self._error) from error
                if name == "default":
                    self._error = None
        return self._models[name]

    def _run(self, model, samples: np.ndarray, language: str | None):
        try:
            segments, info = model.transcribe(
                samples,
                language=language,
                beam_size=5,
                vad_filter=True,
                condition_on_previous_text=False,
            )
            return [s for s in segments if s.text.strip() and s.no_speech_prob < NO_SPEECH_THRESHOLD], info
        except Exception as error:
            log.exception("transcription failed")
            raise ApiError(500, "TRANSCRIPTION_FAILED", "The recording could not be transcribed.") from error

    def _tamil_likelihood(self, samples: np.ndarray) -> float | None:
        try:
            detected, probability, _ = self.load().detect_language(samples, vad_filter=True)
        except Exception:
            log.warning("language check failed", exc_info=True)
            return None
        return round(float(probability), 4) if detected == "ta" and probability >= TAMIL_SWITCH else None

    def transcribe(self, samples: np.ndarray, language: str | None) -> dict:
        status = self.status()
        if not status["available"]:
            raise ApiError(503, "TRANSCRIPTION_UNAVAILABLE", status["detail"])
        hint = self._tamil_likelihood(samples) if language == "en" else None
        tamil = language == "ta" and self.tamil_model_path() is not None
        model = self.load("ta" if tamil else "default")
        tamil = tamil and self.tamil_model_path() is not None
        kept, info = self._run(model, samples, language)
        if language is None and info.language == "ta" and self.tamil_model_path() is not None:
            model = self.load("ta")
            if self.tamil_model_path() is not None:
                kept, tamil = self._run(model, samples, "ta")[0], True

        text = " ".join(s.text.strip() for s in kept).strip()
        if not text:
            raise ApiError(422, "NO_SPEECH", "No words were recognised in the recording.")
        return {
            "text": text,
            "language": info.language,
            "language_probability": round(float(info.language_probability), 4) if info.language_probability is not None else None,
            "segments": [
                {"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip(), "no_speech_probability": round(float(s.no_speech_prob), 4)}
                for s in kept
            ],
            "engine": self.engine,
            "model": self.tamil_name() if tamil else self.settings.whisper_model,
            "suggested_language": "ta" if hint else None,
            "suggested_language_probability": hint,
        }
