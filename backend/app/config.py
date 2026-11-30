from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="FSA_", env_file=".env", extra="ignore")

    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:8080"]

    whisper_enabled: bool = True
    whisper_model: str = "small"
    whisper_device: Literal["cpu", "cuda", "auto"] = "cpu"
    whisper_compute_type: str = "int8"
    whisper_allow_download: bool = True
    whisper_preload: bool = False
    model_dir: Path = Path("./models")
    whisper_tamil_model: Path | None = None
    whisper_tamil_name: str | None = None

    max_upload_mb: int = 25
    max_audio_seconds: float = 120.0
    min_audio_seconds: float = 0.3


@lru_cache
def get_settings() -> Settings:
    return Settings()
