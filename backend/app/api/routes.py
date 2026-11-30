from fastapi import APIRouter, File, Form, Request, UploadFile
from fastapi.concurrency import run_in_threadpool

from app import __version__
from app.errors import ApiError
from app.schemas import IntentRequest, IntentResponse, TranscriptionResponse
from app.services import audio
from app.services.intent.service import practice_phrases

router = APIRouter(prefix="/api")

LANGUAGES = {"en": "English", "ta": "Tamil"}


def _services(request: Request):
    return request.app.state.settings, request.app.state.whisper, request.app.state.intent


@router.get("/health")
def health():
    return {"status": "ok", "service": "foundationspeech-api", "version": __version__}


@router.get("/config")
def config(request: Request):
    settings, whisper, intent = _services(request)
    return {
        "version": __version__,
        "transcription": {**whisper.status(), "languages": [{"code": "auto", "label": "Detect automatically"}] + [{"code": code, "label": label} for code, label in LANGUAGES.items()]},
        "intent": intent.status(),
        "speech_output": {"location": "browser", "detail": "Confirmed messages are spoken by the device's own text-to-speech voice."},
        "limits": {"max_upload_mb": settings.max_upload_mb, "max_audio_seconds": settings.max_audio_seconds},
        "practice_phrases": practice_phrases(),
    }


@router.post("/transcribe", response_model=TranscriptionResponse)
async def transcribe(request: Request, file: UploadFile = File(...), language: str = Form("auto")):
    settings, whisper, _ = _services(request)
    requested = None if language in ("", "auto") else language
    if requested and requested not in LANGUAGES:
        raise ApiError(422, "UNSUPPORTED_LANGUAGE", f"Language '{language}' is not supported. Use auto, en or ta.")

    data = await file.read(settings.max_upload_mb * 1024 * 1024 + 1)
    audio.check_upload(file.filename, file.content_type, data, settings.max_upload_mb * 1024 * 1024)
    state = whisper.status()
    if not state["available"]:
        raise ApiError(503, "TRANSCRIPTION_UNAVAILABLE", state["detail"])
    samples = await run_in_threadpool(audio.decode, data)
    duration = audio.check_samples(samples, settings.min_audio_seconds, settings.max_audio_seconds)
    result = await run_in_threadpool(whisper.transcribe, samples, requested)
    return TranscriptionResponse(**result, language_requested=requested, duration_seconds=duration)


@router.post("/intent/suggest", response_model=IntentResponse)
def suggest(body: IntentRequest, request: Request):
    return request.app.state.intent.suggest(body)
