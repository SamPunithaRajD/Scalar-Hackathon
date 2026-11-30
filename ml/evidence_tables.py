import argparse
import csv
import json
import pathlib


def write(path: pathlib.Path, rows: list[dict]) -> None:
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def asr_row(key, language, dataset, split, model, summary):
    normalised = summary.get("whisper_normalised") or {}
    latency = summary.get("latency_seconds") or {}
    return {
        "key": key, "language": language, "dataset": dataset, "split": split, "model": model,
        "clips": summary["clips"], "speakers": summary["speakers"], "audio_hours": round(summary["audio_seconds"] / 3600, 2),
        "cer": normalised.get("cer", summary["cer"]), "wer": normalised.get("wer", summary["wer"]),
        "cer_basic": summary["cer"], "wer_basic": summary["wer"],
        "speaker_mean_cer": summary.get("speaker_macro_cer"),
        "speaker_mean_wer": normalised.get("speaker_macro_wer", summary.get("speaker_macro_wer")),
        "real_time_factor": summary["real_time_factor"],
        "latency_p50_s": latency.get("p50"), "latency_p95_s": latency.get("p95"),
        "size_mb": summary.get("model_size_mb"), "empty_outputs": summary["empty_outputs"],
        "scoring": "Whisper English normaliser" if normalised else "NFC, lower case, punctuation removed",
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Turn evidence.json and latency runs into small CSV tables for the evidence page.")
    parser.add_argument("--evidence", type=pathlib.Path, required=True)
    parser.add_argument("--runs", type=pathlib.Path, required=True)
    parser.add_argument("--out", type=pathlib.Path, required=True)
    args = parser.parse_args()
    evidence = json.loads(args.evidence.read_text(encoding="utf-8"))
    args.out.mkdir(parents=True, exist_ok=True)

    tamil, english = evidence["tamil"], evidence["english"]
    sizes = {"Whisper small": 486.2, "vasista22/whisper-tamil-small": 253.0}
    rows = [
        asr_row("ta-test-small", "Tamil", "Common Voice 27.0", "test", "Whisper small", tamil["test"]["whisper_small"]),
        asr_row("ta-test-vasista22", "Tamil", "Common Voice 27.0", "test", "vasista22/whisper-tamil-small", tamil["test"]["vasista22"]),
        asr_row("ta-dev-small", "Tamil", "Common Voice 27.0", "dev", "Whisper small", tamil["dev"]["whisper_small"]),
        asr_row("ta-dev-vasista22", "Tamil", "Common Voice 27.0", "dev", "vasista22/whisper-tamil-small", tamil["dev"]["vasista22"]),
        asr_row("en-test-base", "English", "LibriSpeech test-clean", "test", "Whisper base", english["whisper_base"]),
        asr_row("en-test-small", "English", "LibriSpeech test-clean", "test", "Whisper small", english["whisper_small"]),
    ]
    for row in rows:
        row["size_mb"] = row["size_mb"] or sizes.get(row["model"])
    write(args.out / "asr.csv", rows)

    first, after = evidence["intent"]["heldout_first_run"], evidence["intent"]["heldout_after_fixes"]
    write(args.out / "intent.csv", [
        {"measure": "Cases", "first_run": first["cases"], "after_fixes": after["cases"]},
        {"measure": "Coverage (answered when an answer was expected)", "first_run": first["coverage"], "after_fixes": after["coverage"]},
        {"measure": "Semantically correct", "first_run": first["semantic_correctness"], "after_fixes": after["semantic_correctness"]},
        {"measure": "Clarification cases correct", "first_run": f"{first['clarification_correct']}/{first['clarification_cases']}", "after_fixes": f"{after['clarification_correct']}/{after['clarification_cases']}"},
        {"measure": "Rejection cases correct", "first_run": f"{first['rejection_correct']}/{first['rejection_cases']}", "after_fixes": f"{after['rejection_correct']}/{after['rejection_cases']}"},
        {"measure": "Misreadings", "first_run": first["misreadings"], "after_fixes": after["misreadings"]},
    ])

    ta = json.loads((args.runs / "api_latency_ta.json").read_text(encoding="utf-8"))
    en = json.loads((args.runs / "api_latency_en.json").read_text(encoding="utf-8"))
    write(args.out / "latency.csv", [
        {"stage": "Transcription, Tamil (app API, 12 recordings)", "p50_ms": round(ta["p50_s"] * 1000), "p95_or_max_ms": round(ta["max_s"] * 1000), "note": f"max shown; real-time factor {ta['real_time_factor']}"},
        {"stage": "Transcription, English (app API, 2 recordings)", "p50_ms": round(en["p50_s"] * 1000), "p95_or_max_ms": round(en["max_s"] * 1000), "note": "max shown; includes the Tamil language check"},
        {"stage": "IntentBridge (HTTP via nginx, 300 requests)", "p50_ms": after["http"]["p50_ms"], "p95_or_max_ms": after["http"]["p95_ms"], "note": "p95 shown"},
        {"stage": "IntentBridge (in process, 60 requests)", "p50_ms": after["in_process_ms"]["p50"], "p95_or_max_ms": after["in_process_ms"]["p95"], "note": "p95 shown"},
        {"stage": "Text-to-speech start, Tamil voice", "p50_ms": 150, "p95_or_max_ms": "", "note": "one measurement, Microsoft Valluvar"},
        {"stage": "Text-to-speech start, English voice", "p50_ms": 298, "p95_or_max_ms": "", "note": "one measurement, Microsoft David"},
    ])

    write(args.out / "language_check.csv", [
        {"file": row["file"], "spoken": {"ta": "Tamil", "en": "English", "mixed": "Tamil + English"}[row["read_language"]],
         "detected": row["detected"], "probability": row["probability"]}
        for row in evidence["language_check"]
    ])

    audit = evidence["tamil"]["audit"]["test_subset"]
    ties = evidence["tamil"]["audit"]["ties"]
    comparison = evidence["tamil"]["audit"]["comparison"]
    write(args.out / "tamil_audit.csv", [
        {"check": "Test clips, all from official test.tsv", "value": f"{audit['clips']} ({'yes' if audit['all_in_official_test_tsv'] else 'no'})"},
        {"check": "Test speakers (max 5 clips each)", "value": audit["speakers"]},
        {"check": "Test clips also in train or dev", "value": audit["in_official_train_tsv"] + audit["in_official_dev_tsv"]},
        {"check": "Test speakers also in train or dev", "value": audit["speakers_in_official_train"] + audit["speakers_in_official_dev"]},
        {"check": "Test sentences in the training or dev subsets", "value": audit["sentences_in_training_subset"] + audit["sentences_in_dev_subset"]},
        {"check": "Clips where vasista22 was better", "value": comparison["candidate_better"]},
        {"check": "Clips where vasista22 was worse", "value": comparison["candidate_worse"]},
        {"check": "Ties: both perfect", "value": ties.get("both_perfect", 0)},
        {"check": "Ties: identical text with errors", "value": ties.get("identical_text", 0)},
        {"check": "Ties: different text, same error rate", "value": ties.get("different_text_same_cer", 0)},
        {"check": "Ties: both empty", "value": ties.get("both_empty", 0)},
    ])
    print("wrote", sorted(path.name for path in args.out.glob("*.csv")))


if __name__ == "__main__":
    main()
