import argparse
import csv
import json
import pathlib
from collections import Counter

import ctranslate2
import faster_whisper
import jiwer

from text_norm import for_scoring


def manifest(path: pathlib.Path) -> list[dict]:
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]


def tsv(path: pathlib.Path) -> list[dict]:
    with path.open(encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle, delimiter="\t", quoting=csv.QUOTE_NONE))


def clip_cer(result: dict) -> float | None:
    reference = for_scoring(result["reference"])
    return jiwer.cer(reference, for_scoring(result["hypothesis"])) if reference else None


def main() -> None:
    parser = argparse.ArgumentParser(description="Check that the Tamil benchmark used only untouched official test clips, and break down the comparison.")
    parser.add_argument("--corpus", type=pathlib.Path, required=True)
    parser.add_argument("--prepared", type=pathlib.Path, required=True)
    parser.add_argument("--baseline", type=pathlib.Path, required=True)
    parser.add_argument("--candidate", type=pathlib.Path, required=True)
    parser.add_argument("--training-runs", type=pathlib.Path, nargs="*", default=[])
    parser.add_argument("--out", type=pathlib.Path, required=True)
    args = parser.parse_args()

    official = {name: {row["path"] for row in tsv(args.corpus / f"{name}.tsv")} for name in ("train", "dev", "test")}
    speakers = {name: {row["client_id"] for row in tsv(args.corpus / f"{name}.tsv")} for name in ("train", "dev", "test")}
    test = manifest(args.prepared / "test_subset.jsonl")
    train = manifest(args.prepared / "train_subset.jsonl")
    dev = manifest(args.prepared / "dev_subset.jsonl")
    test_ids = {pathlib.Path(row["audio"]).name for row in test}
    test_speakers = {row["speaker"] for row in test}
    test_sentences = {for_scoring(row["text"]) for row in test}

    used_for_training = []
    for run in args.training_runs:
        history = json.loads((run / "history.json").read_text(encoding="utf-8"))
        used_for_training.append({"run": run.name, "train": history["config"]["train"], "dev": history["config"]["dev"]})

    base = {row["id"]: row for row in json.loads(args.baseline.read_text(encoding="utf-8"))["results"]}
    cand = {row["id"]: row for row in json.loads(args.candidate.read_text(encoding="utf-8"))["results"]}
    outcome = Counter()
    ties = Counter()
    for key, b in base.items():
        c = cand[key]
        x, y = clip_cer(b), clip_cer(c)
        if x > y:
            outcome["candidate_better"] += 1
        elif x < y:
            outcome["candidate_worse"] += 1
        else:
            outcome["tied"] += 1
            if x == 0:
                ties["both_perfect"] += 1
            elif not b["hypothesis"].strip() and not c["hypothesis"].strip():
                ties["both_empty"] += 1
            else:
                ties["identical_text" if for_scoring(b["hypothesis"]) == for_scoring(c["hypothesis"]) else "different_text_same_cer"] += 1

    per_speaker = Counter(row["speaker"] for row in test)
    report = {
        "test_subset": {
            "clips": len(test), "speakers": len(test_speakers), "max_clips_per_speaker": max(per_speaker.values()),
            "audio_hours": round(sum(row["duration"] for row in test) / 3600, 2),
            "all_in_official_test_tsv": test_ids <= official["test"],
            "in_official_train_tsv": len(test_ids & official["train"]), "in_official_dev_tsv": len(test_ids & official["dev"]),
            "speakers_in_official_train": len(test_speakers & speakers["train"]), "speakers_in_official_dev": len(test_speakers & speakers["dev"]),
            "speakers_in_training_subset": len(test_speakers & {row["speaker"] for row in train}),
            "sentences_in_training_subset": len(test_sentences & {for_scoring(row["text"]) for row in train}),
            "sentences_in_dev_subset": len(test_sentences & {for_scoring(row["text"]) for row in dev}),
        },
        "training_runs": used_for_training,
        "comparison": dict(outcome), "ties": dict(ties),
        "software": {"faster_whisper": faster_whisper.__version__, "ctranslate2": ctranslate2.__version__, "jiwer": jiwer.__version__ if hasattr(jiwer, "__version__") else None},
        "benchmark_settings": json.loads(args.candidate.read_text(encoding="utf-8"))["summary"]["settings"],
    }
    args.out.write_text(json.dumps(report, indent=1), encoding="utf-8")
    print(json.dumps(report, indent=1))


if __name__ == "__main__":
    main()
