import argparse
import json
import pathlib
import platform

import psutil


def read(path: pathlib.Path) -> dict | list | None:
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else None


def summary(path: pathlib.Path) -> dict | None:
    data = read(path)
    if not data:
        return None
    keep = ("clips", "speakers", "cer", "wer", "speaker_macro_cer", "speaker_macro_wer", "whisper_normalised", "empty_outputs",
            "audio_seconds", "compute_seconds", "real_time_factor", "latency_seconds", "model_size_mb", "settings")
    return {key: data["summary"][key] for key in keep if key in data["summary"]}


def main() -> None:
    parser = argparse.ArgumentParser(description="Collect measured results into one evidence file for the pitch deck.")
    parser.add_argument("--runs", type=pathlib.Path, required=True)
    parser.add_argument("--out", type=pathlib.Path, required=True)
    args = parser.parse_args()
    runs = args.runs

    evidence = {
        "hardware": {
            "cpu": "Intel Core i7-1260P (4 performance + 8 efficiency cores, 16 threads)",
            "ram_gb": round(psutil.virtual_memory().total / 1e9, 1),
            "gpu": "none used (CPU only)",
            "os": f"{platform.system()} {platform.release()}",
            "inference": "faster-whisper on CTranslate2, int8, CPU",
        },
        "models": {
            "whisper_small": {"source": "Systran/faster-whisper-small", "revision": "536b0662742c02347bc0e980a01041f333bce120"},
            "whisper_base": {"source": "Systran/faster-whisper-base", "revision": "ebe41f70d5b6dfa9166e2c581c45c9c0cfc57b66"},
            "vasista22": {"source": "vasista22/whisper-tamil-small", "revision": "ac0d71cd70d4c66aec7126996cd9e56e97e698b7", "conversion": "ctranslate2 4.9.1, int8"},
            "normaliser": {"source": "openai/whisper-small normalizer.json", "revision": "973afd24965f72e36ca33b3055d56a652f456b4d"},
        },
        "tamil": {
            "dataset": "Mozilla Common Voice Tamil 27.0, official test split",
            "test": {"whisper_small": summary(runs / "bench_whisper_small.json"), "vasista22": summary(runs / "bench_vasista22.json")},
            "dev": {"whisper_small": summary(runs / "dev_whisper_small.json"), "vasista22": summary(runs / "dev_vasista22.json")},
            "audit": read(runs / "tamil_audit.json"),
            "fine_tuning": {"interrupted": read(runs / "lora_vasista22_interrupted" / "history.json"), "latest": read(runs / "lora_vasista22" / "history.json")},
        },
        "english": {
            "dataset": "LibriSpeech test-clean (read audiobook English, mostly US speakers), 25 clips per speaker",
            "whisper_base": summary(runs / "en_base.json"),
            "whisper_small": summary(runs / "en_small.json"),
            "indian_english": summary(runs / "svarah_small.json"),
            "indian_english_base": summary(runs / "svarah_base.json"),
        },
        "language_check": read(runs / "language_check.json"),
        "intent": {
            "heldout_first_run": read(runs / "intent_heldout_first_run.json"),
            "heldout_after_fixes": read(runs / "intent_heldout_after_fixes.json"),
        },
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(evidence, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"wrote {args.out}")


if __name__ == "__main__":
    main()
