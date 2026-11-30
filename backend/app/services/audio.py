import io
from pathlib import PurePath

import numpy as np

from app.errors import ApiError

SAMPLE_RATE = 16000
ALLOWED_EXTENSIONS = {".webm", ".ogg", ".oga", ".wav", ".mp3", ".m4a", ".mp4", ".flac", ".aac"}
SILENCE_RMS = 1e-4


def check_upload(filename: str | None, content_type: str | None, data: bytes, max_bytes: int) -> None:
    if not data:
        raise ApiError(400, "EMPTY_AUDIO", "The recording is empty. Please try recording again.")
    if len(data) > max_bytes:
        raise ApiError(413, "AUDIO_TOO_LARGE", f"The recording is larger than {max_bytes // (1024 * 1024)} MB.")
    extension = PurePath(filename or "").suffix.lower()
    media = (content_type or "").split(";")[0].strip().lower()
    if extension not in ALLOWED_EXTENSIONS and not media.startswith("audio/") and media != "video/webm":
        raise ApiError(415, "UNSUPPORTED_AUDIO", "This file type is not supported. Use WAV, WEBM, OGG, MP3, M4A or FLAC.")


def decode(data: bytes) -> np.ndarray:
    import av

    chunks = []
    try:
        with av.open(io.BytesIO(data)) as container:
            stream = next((s for s in container.streams if s.type == "audio"), None)
            if stream is None:
                raise ApiError(415, "UNSUPPORTED_AUDIO", "The file does not contain an audio track.")
            resampler = av.AudioResampler(format="s16", layout="mono", rate=SAMPLE_RATE)
            for frame in container.decode(stream):
                for out in resampler.resample(frame):
                    chunks.append(out.to_ndarray().reshape(-1))
            for out in resampler.resample(None):
                chunks.append(out.to_ndarray().reshape(-1))
    except ApiError:
        raise
    except Exception as error:
        raise ApiError(415, "UNSUPPORTED_AUDIO", "The recording could not be read as audio.") from error
    if not chunks:
        return np.zeros(0, dtype=np.float32)
    return (np.concatenate(chunks).astype(np.float32) / 32768.0)


def check_samples(samples: np.ndarray, min_seconds: float, max_seconds: float) -> float:
    seconds = len(samples) / SAMPLE_RATE
    if seconds < min_seconds:
        raise ApiError(422, "AUDIO_TOO_SHORT", "The recording is too short. Please speak for a little longer.")
    if seconds > max_seconds:
        raise ApiError(413, "AUDIO_TOO_LONG", f"The recording is longer than {int(max_seconds)} seconds.")
    if float(np.sqrt(np.mean(np.square(samples)))) < SILENCE_RMS:
        raise ApiError(422, "NO_SPEECH", "No speech was heard in the recording.")
    return round(seconds, 2)
