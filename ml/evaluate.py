import argparse
import json
import pathlib
import statistics
import time
from collections import defaultdict

import jiwer
import soundfile
from faster_whisper import WhisperModel
from faster_whisper.utils import download_model

from text_norm import for_scoring


def load(path: pathlib.Path, limit: int | None) -> list[dict]:
    rows = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    return rows[:limit] if limit else rows


def folder_size(path: pathlib.Path) -> float | None:
    return round(sum(f.stat().st_size for f in path.rglob("*") if f.is_file()) / 1e6, 1) if path.is_dir() else None


def score(pairs: list[tuple[str, str]], normalise=for_scoring) -> dict:
    kept = [(normalise(ref), normalise(hyp)) for ref, hyp in pairs]
    kept = [(ref, hyp) for ref, hyp in kept if ref]
    refs, hyps = [ref for ref, _ in kept], [hyp for _, hyp in kept]
    return {"cer": round(jiwer.cer(refs, hyps), 4), "wer": round(jiwer.wer(refs, hyps), 4)}


def english_normaliser(path: pathlib.Path):
    from transformers.models.whisper.english_normalizer import EnglishTextNormalizer

    return EnglishTextNormalizer(json.loads(path.read_text(encoding="utf-8")))


def model_size(model: str, download_root: str | None) -> float | None:
    path = pathlib.Path(model)
    if not path.is_dir():
        try:
            path = pathlib.Path(download_model(model, local_files_only=True, cache_dir=download_root))
        except Exception:
            return None
    return folder_size(path.resolve())


def percentile(values: list[float], share: float) -> float:
    ordered = sorted(values)
    return ordered[min(len(ordered) - 1, round(share * (len(ordered) - 1)))]


def main() -> None:
    parser = argparse.ArgumentParser(description="Character error rate of a faster-whisper model on a prepared manifest.")
    parser.add_argument("--model", required=True, help="faster-whisper size name or CTranslate2 model directory")
    parser.add_argument("--manifest", type=pathlib.Path, required=True)
    parser.add_argument("--out", type=pathlib.Path, required=True)
    parser.add_argument("--language", default="ta")
    parser.add_argument("--beam", type=int, default=5)
    parser.add_argument("--threads", type=int, default=8)
    parser.add_argument("--limit", type=int)
    parser.add_argument("--download-root", default=None)
    parser.add_argument("--normalizer", type=pathlib.Path, help="Whisper normalizer.json, adds Whisper-normalised English scores")
    args = parser.parse_args()
    extra = english_normaliser(args.normalizer) if args.normalizer else None

    rows = load(args.manifest, args.limit)
    started = time.time()
    model = WhisperModel(args.model, device="cpu", compute_type="int8", cpu_threads=args.threads, download_root=args.download_root)
    load_seconds = time.time() - started

    results, audio_seconds, compute_seconds = [], 0.0, 0.0
    for index, row in enumerate(rows, 1):
        samples, _ = soundfile.read(row["wav"], dtype="float32")
        began = time.time()
        segments, _ = model.transcribe(samples, language=args.language, beam_size=args.beam, vad_filter=True, condition_on_previous_text=False)
        hypothesis = " ".join(segment.text.strip() for segment in segments).strip()
        spent = time.time() - began
        compute_seconds += spent
        audio_seconds += len(samples) / 16000
        results.append({"id": row["id"], "speaker": row["speaker"], "reference": row["text"], "hypothesis": hypothesis,
                        "seconds": round(spent, 3), "audio_seconds": round(len(samples) / 16000, 2)})
        if index % 25 == 0:
            print(f"{index}/{len(rows)} cer={score([(r['reference'], r['hypothesis']) for r in results])['cer']}", flush=True)

    by_speaker = defaultdict(list)
    for result in results:
        by_speaker[result["speaker"]].append((result["reference"], result["hypothesis"]))
    speaker_scores = [score(pairs) for pairs in by_speaker.values()]
    speaker_cer = [item["cer"] for item in speaker_scores]
    latencies = [r["seconds"] for r in results]
    summary = {
        "model": args.model,
        "manifest": str(args.manifest),
        "clips": len(results),
        "speakers": len(by_speaker),
        **score([(r["reference"], r["hypothesis"]) for r in results]),
        "speaker_macro_cer": round(sum(speaker_cer) / len(speaker_cer), 4),
        "speaker_macro_wer": round(statistics.mean(item["wer"] for item in speaker_scores), 4),
        **({"whisper_normalised": {
            **score([(r["reference"], r["hypothesis"]) for r in results], extra),
            "speaker_macro_wer": round(statistics.mean(score(pairs, extra)["wer"] for pairs in by_speaker.values()), 4),
        }} if extra else {}),
        "latency_seconds": {"mean": round(statistics.mean(latencies), 3), "p50": round(percentile(latencies, 0.5), 3), "p95": round(percentile(latencies, 0.95), 3)},
        "empty_outputs": sum(not r["hypothesis"] for r in results),
        "audio_seconds": round(audio_seconds, 1),
        "compute_seconds": round(compute_seconds, 1),
        "real_time_factor": round(compute_seconds / audio_seconds, 3),
        "load_seconds": round(load_seconds, 1),
        "model_size_mb": model_size(args.model, args.download_root),
        "settings": {"beam": args.beam, "language": args.language, "vad_filter": True, "compute_type": "int8", "threads": args.threads},
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps({"summary": summary, "results": results}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
