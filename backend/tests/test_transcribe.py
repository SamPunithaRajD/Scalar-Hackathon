import pytest

from app.errors import ApiError
from tests.conftest import FakeWhisper, wav_bytes


def upload(client, data: bytes, name: str = "speech.wav", media: str = "audio/wav", **form):
    return client.post("/api/transcribe", files={"file": (name, data, media)}, data=form)


def test_valid_recording_is_transcribed(make_client):
    whisper = FakeWhisper(text="I want water please")
    with make_client(whisper=whisper) as client:
        response = upload(client, wav_bytes(1.5))
    assert response.status_code == 200
    body = response.json()
    assert body["text"] == "I want water please"
    assert body["duration_seconds"] == pytest.approx(1.5, abs=0.05)
    assert body["language_requested"] is None
    assert body["source"] == "automatic speech recognition"
    assert whisper.calls[0][0] == pytest.approx(24000, abs=200)


def test_explicit_language_is_passed_to_whisper(make_client):
    whisper = FakeWhisper()
    with make_client(whisper=whisper) as client:
        response = upload(client, wav_bytes(), language="ta")
    assert response.status_code == 200
    assert response.json()["language_requested"] == "ta"
    assert whisper.calls[0][1] == "ta"


def test_unsupported_language_is_rejected(client):
    response = upload(client, wav_bytes(), language="xx")
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "UNSUPPORTED_LANGUAGE"


def test_empty_file_is_rejected(client):
    response = upload(client, b"")
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "EMPTY_AUDIO"


def test_silent_recording_reports_no_speech(make_client):
    whisper = FakeWhisper()
    with make_client(whisper=whisper) as client:
        response = upload(client, wav_bytes(1.0, amplitude=0.0))
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "NO_SPEECH"
    assert whisper.calls == []


def test_too_short_recording_is_rejected(client):
    response = upload(client, wav_bytes(0.1))
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "AUDIO_TOO_SHORT"


def test_unsupported_file_type_is_rejected(client):
    response = upload(client, b"%PDF-1.4 not audio", name="notes.pdf", media="application/pdf")
    assert response.status_code == 415
    assert response.json()["error"]["code"] == "UNSUPPORTED_AUDIO"


def test_corrupt_audio_is_rejected(client):
    response = upload(client, b"RIFF this is not really a wave file", name="broken.wav")
    assert response.status_code == 415
    assert response.json()["error"]["code"] == "UNSUPPORTED_AUDIO"


def test_oversized_upload_is_rejected(make_client):
    with make_client(max_upload_mb=1) as client:
        response = upload(client, wav_bytes(40))
    assert response.status_code == 413
    assert response.json()["error"]["code"] == "AUDIO_TOO_LARGE"


def test_missing_file_field_is_invalid(client):
    response = client.post("/api/transcribe", data={"language": "en"})
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "INVALID_REQUEST"


def test_unavailable_engine_returns_503(make_client):
    with make_client(whisper=FakeWhisper(available=False)) as client:
        response = upload(client, wav_bytes())
    assert response.status_code == 503
    assert response.json()["error"]["code"] == "TRANSCRIPTION_UNAVAILABLE"


def test_transcription_failure_is_reported(make_client):
    whisper = FakeWhisper(error=ApiError(500, "TRANSCRIPTION_FAILED", "The recording could not be transcribed."))
    with make_client(whisper=whisper) as client:
        response = upload(client, wav_bytes())
    assert response.status_code == 500
    assert response.json()["error"]["code"] == "TRANSCRIPTION_FAILED"
