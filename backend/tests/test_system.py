import numpy as np

from app.config import Settings
from app.services.transcription import WhisperEngine
from tests.conftest import FakeWhisper


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_config_reports_capabilities(client):
    body = client.get("/api/config").json()
    assert body["transcription"]["available"] is True
    assert body["intent"]["mode"] == "rule_based"
    assert body["intent"]["languages"] == ["ta-IN", "en-IN"]
    assert body["speech_output"]["location"] == "browser"
    assert {item["language"] for item in body["practice_phrases"]} == {"en", "ta"}
    assert {lang["code"] for lang in body["transcription"]["languages"]} == {"auto", "en", "ta"}


def test_config_reports_unavailable_transcription(make_client):
    with make_client(whisper=FakeWhisper(available=False)) as client:
        body = client.get("/api/config").json()
    assert body["transcription"]["available"] is False


def test_disabled_whisper_engine_reports_reason():
    status = WhisperEngine(Settings(_env_file=None, whisper_enabled=False)).status()
    assert status["available"] is False
    assert status["state"] == "disabled"


def test_settings_need_no_external_credentials():
    fields = Settings.model_fields
    assert not any("key" in name or "anthropic" in name or "gemini" in name for name in fields)


def test_cached_whisper_weights_load_without_network(monkeypatch, tmp_path):
    engine = WhisperEngine(Settings(_env_file=None, model_dir=tmp_path))
    calls = {}

    class Model:
        def __init__(self, name, **options):
            calls.update(options)

    monkeypatch.setattr(engine, "_cached", lambda: True)
    monkeypatch.setattr("faster_whisper.WhisperModel", Model)
    engine.load()
    assert calls["local_files_only"] is True


def test_unknown_api_route_returns_json_404(client):
    response = client.get("/api/nothing-here")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "NOT_FOUND"


class RecordingModel:
    opened = []

    def __init__(self, name, **options):
        self.name = name
        RecordingModel.opened.append(name)

    def transcribe(self, samples, **options):
        segment = type("Segment", (), {"text": f" heard by {self.name}", "no_speech_prob": 0.01, "start": 0.0, "end": 1.0})()
        info = type("Info", (), {"language": options["language"] or "en", "language_probability": 0.9})()
        return [segment], info


def test_tamil_requests_use_the_dedicated_model(monkeypatch, tmp_path):
    tamil_dir = tmp_path / "whisper-small-ta"
    tamil_dir.mkdir()
    (tamil_dir / "model.bin").write_bytes(b"0")
    engine = WhisperEngine(Settings(_env_file=None, model_dir=tmp_path, whisper_tamil_model=tamil_dir))
    monkeypatch.setattr(engine, "_cached", lambda: True)
    monkeypatch.setattr("faster_whisper.WhisperModel", RecordingModel)
    samples = np.zeros(16000, dtype="float32")

    tamil = engine.transcribe(samples, "ta")
    english = engine.transcribe(samples, "en")
    assert tamil["model"] == "whisper-small-ta" and str(tamil_dir) in tamil["text"]
    assert english["model"] == "small" and "small" in english["text"]
    assert engine.status()["tamil_model"]["available"] is True


class TamilSpeakerModel(RecordingModel):
    def transcribe(self, samples, **options):
        return super().transcribe(samples, **{**options, "language": options["language"] or "ta"})


def test_detected_tamil_is_retranscribed_with_the_tamil_model(monkeypatch, tmp_path):
    tamil_dir = tmp_path / "whisper-small-ta"
    tamil_dir.mkdir()
    (tamil_dir / "model.bin").write_bytes(b"0")
    engine = WhisperEngine(Settings(_env_file=None, model_dir=tmp_path, whisper_tamil_model=tamil_dir, whisper_tamil_name="vasista22/whisper-tamil-small"))
    monkeypatch.setattr(engine, "_cached", lambda: True)
    monkeypatch.setattr("faster_whisper.WhisperModel", TamilSpeakerModel)

    result = engine.transcribe(np.zeros(16000, dtype="float32"), None)
    assert result["language"] == "ta"
    assert result["model"] == "vasista22/whisper-tamil-small" and str(tamil_dir) in result["text"]


class ConfidentTamilModel(RecordingModel):
    def detect_language(self, samples, **options):
        return "ta", 0.95, []


def test_tamil_speech_in_english_mode_stays_english_and_offers_tamil(monkeypatch, tmp_path):
    tamil_dir = tmp_path / "whisper-small-ta"
    tamil_dir.mkdir()
    (tamil_dir / "model.bin").write_bytes(b"0")
    engine = WhisperEngine(Settings(_env_file=None, model_dir=tmp_path, whisper_tamil_model=tamil_dir))
    monkeypatch.setattr(engine, "_cached", lambda: True)
    monkeypatch.setattr("faster_whisper.WhisperModel", ConfidentTamilModel)

    result = engine.transcribe(np.zeros(16000, dtype="float32"), "en")
    assert result["language"] == "en" and "small" in result["text"]
    assert result["suggested_language"] == "ta" and result["suggested_language_probability"] == 0.95


def test_english_mode_stays_english_when_detection_is_unsure(monkeypatch, tmp_path):
    engine = WhisperEngine(Settings(_env_file=None, model_dir=tmp_path))
    monkeypatch.setattr(engine, "_cached", lambda: True)
    monkeypatch.setattr("faster_whisper.WhisperModel", RecordingModel)

    result = engine.transcribe(np.zeros(16000, dtype="float32"), "en")
    assert result["language"] == "en" and result["suggested_language"] is None


def test_missing_tamil_model_falls_back_to_default(tmp_path):
    engine = WhisperEngine(Settings(_env_file=None, model_dir=tmp_path, whisper_tamil_model=tmp_path / "absent"))
    status = engine.tamil_status()
    assert status == {"configured": True, "available": False, "detail": f"No model found at {tmp_path / 'absent'}. Tamil uses the default Whisper model."}
