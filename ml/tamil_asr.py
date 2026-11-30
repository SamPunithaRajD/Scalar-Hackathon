import argparse
import json
import pathlib
import time

import av
import numpy as np
from faster_whisper import WhisperModel

SAMPLE_RATE = 16000


def read_audio(path: pathlib.Path) -> np.ndarray:
    with av.open(str(path)) as container:
        resampler = av.AudioResampler(format="flt", layout="mono", rate=SAMPLE_RATE)
        frames = [chunk for frame in container.decode(audio=0) for chunk in resampler.resample(frame)]
        frames += resampler.resample(None)
    return np.concatenate([frame.to_ndarray().reshape(-1) for frame in frames]) if frames else np.zeros(0, np.float32)


class TamilTranscriber:
    def __init__(self, model: str | pathlib.Path, threads: int = 8, compute_type: str = "int8"):
        self.name = pathlib.Path(model).name
        self.model = WhisperModel(str(model), device="cpu", compute_type=compute_type, cpu_threads=threads)

    def transcribe(self, audio: np.ndarray | str | pathlib.Path, beam_size: int = 5) -> dict:
        samples = audio if isinstance(audio, np.ndarray) else read_audio(pathlib.Path(audio))
        started = time.time()
        segments, _ = self.model.transcribe(samples, language="ta", beam_size=beam_size, vad_filter=True, condition_on_previous_text=False)
        text = " ".join(segment.text.strip() for segment in segments).strip()
        return {"text": text, "model": self.name, "audio_seconds": round(len(samples) / SAMPLE_RATE, 2), "seconds": round(time.time() - started, 2)}


def main() -> None:
    parser = argparse.ArgumentParser(description="Transcribe Tamil audio files with a local CTranslate2 Whisper model.")
    parser.add_argument("--model", required=True, help="CTranslate2 model directory")
    parser.add_argument("audio", nargs="+", type=pathlib.Path)
    args = parser.parse_args()
    transcriber = TamilTranscriber(args.model)
    for path in args.audio:
        print(json.dumps({"file": path.name, **transcriber.transcribe(path)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
