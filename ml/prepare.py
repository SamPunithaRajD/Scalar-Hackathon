import argparse
import csv
import json
import pathlib
import random
import sys
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor

import av
import numpy as np
import soundfile

from text_norm import LATIN, TAMIL, clean_sentence

SPLITS = ("train", "dev", "test")
MIN_SECONDS = 0.5
MAX_SECONDS = 30.0
SAMPLE_RATE = 16000

csv.field_size_limit(sys.maxsize if sys.maxsize < 2**31 else 2**31 - 1)


def find_corpus(root: pathlib.Path) -> pathlib.Path:
    matches = sorted(path.parent for path in root.rglob("train.tsv"))
    if not matches:
        sys.exit(f"No Common Voice train.tsv under {root}")
    return matches[0]


def read_tsv(path: pathlib.Path) -> list[dict]:
    if not path.exists():
        return []
    with path.open(encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle, delimiter="\t", quoting=csv.QUOTE_NONE))


def durations(corpus: pathlib.Path) -> dict[str, float]:
    rows = read_tsv(corpus / "clip_durations.tsv")
    return {row["clip"]: int(row["duration[ms]"]) / 1000 for row in rows}


def clean_split(rows: list[dict], corpus: pathlib.Path, lengths: dict[str, float], drop: Counter) -> list[dict]:
    kept = []
    for row in rows:
        text = clean_sentence(row.get("sentence", ""))
        audio = corpus / "clips" / row["path"]
        duration = lengths.get(row["path"])
        if not text:
            drop["empty sentence"] += 1
        elif not TAMIL.search(text):
            drop["no Tamil letters"] += 1
        elif LATIN.search(text):
            drop["Latin letters in sentence"] += 1
        elif not audio.exists():
            drop["missing audio file"] += 1
        elif duration is not None and not MIN_SECONDS <= duration <= MAX_SECONDS:
            drop["duration outside 0.5-30 s"] += 1
        else:
            kept.append({
                "id": row["path"].rsplit(".", 1)[0],
                "audio": str(audio),
                "text": text,
                "speaker": row["client_id"],
                "duration": duration,
                "gender": row.get("gender") or "",
                "age": row.get("age") or "",
            })
    return kept


def remove_leaks(splits: dict[str, list[dict]]) -> dict:
    report = {}
    held_out = {name: (set(r["speaker"] for r in splits[name]), set(r["text"] for r in splits[name])) for name in ("dev", "test")}
    for name in ("dev", "test"):
        speakers, sentences = held_out[name]
        before = len(splits["train"])
        splits["train"] = [r for r in splits["train"] if r["speaker"] not in speakers and r["text"] not in sentences]
        report[f"train rows removed for {name} speaker or sentence overlap"] = before - len(splits["train"])
    test_speakers, test_sentences = held_out["test"]
    before = len(splits["dev"])
    splits["dev"] = [r for r in splits["dev"] if r["speaker"] not in test_speakers and r["text"] not in test_sentences]
    report["dev rows removed for test overlap"] = before - len(splits["dev"])
    return report


def sample(rows: list[dict], count: int, per_speaker: int, seed: int) -> list[dict]:
    by_speaker = defaultdict(list)
    for row in rows:
        by_speaker[row["speaker"]].append(row)
    rng = random.Random(seed)
    pool = []
    for speaker_rows in by_speaker.values():
        rng.shuffle(speaker_rows)
        pool.extend(speaker_rows[:per_speaker])
    rng.shuffle(pool)
    return sorted(pool[:count], key=lambda row: row["id"])


def to_wav(job: tuple[str, str]) -> str | None:
    source, target = job
    if pathlib.Path(target).exists():
        return None
    try:
        with av.open(source) as container:
            resampler = av.AudioResampler(format="s16", layout="mono", rate=SAMPLE_RATE)
            frames = [chunk for frame in container.decode(audio=0) for chunk in resampler.resample(frame)]
            frames += resampler.resample(None)
        samples = np.concatenate([frame.to_ndarray().reshape(-1) for frame in frames]) if frames else np.zeros(0, np.int16)
        soundfile.write(target, samples, SAMPLE_RATE, subtype="PCM_16")
        return None
    except Exception as error:
        return f"{source}: {error}"


def write_jsonl(path: pathlib.Path, rows: list[dict]) -> None:
    with path.open("w", encoding="utf-8") as handle:
        for row in rows:
            handle.write(json.dumps(row, ensure_ascii=False) + "\n")


def summary(rows: list[dict]) -> dict:
    hours = sum(r["duration"] or 0 for r in rows) / 3600
    return {"clips": len(rows), "speakers": len({r["speaker"] for r in rows}), "hours": round(hours, 2), "gender": dict(Counter(r["gender"] or "unknown" for r in rows))}


def main() -> None:
    parser = argparse.ArgumentParser(description="Clean Common Voice Tamil, keep the official splits and build 16 kHz subsets.")
    parser.add_argument("--dataset", type=pathlib.Path, required=True, help="Extracted Common Voice directory")
    parser.add_argument("--out", type=pathlib.Path, required=True)
    parser.add_argument("--train-clips", type=int, default=3000)
    parser.add_argument("--dev-clips", type=int, default=150)
    parser.add_argument("--test-clips", type=int, default=600)
    parser.add_argument("--per-speaker", type=int, default=5, help="Cap per speaker in evaluation subsets")
    parser.add_argument("--train-per-speaker", type=int, default=40)
    parser.add_argument("--workers", type=int, default=8)
    parser.add_argument("--seed", type=int, default=13)
    args = parser.parse_args()

    corpus = find_corpus(args.dataset)
    lengths = durations(corpus)
    args.out.mkdir(parents=True, exist_ok=True)
    drops, splits = {}, {}
    for name in SPLITS:
        drop = Counter()
        raw = read_tsv(corpus / f"{name}.tsv")
        splits[name] = clean_split(raw, corpus, lengths, drop)
        drops[name] = {"official rows": len(raw), "kept": len(splits[name]), **drop}

    leaks = remove_leaks(splits)
    subsets = {
        "train_subset": sample(splits["train"], args.train_clips, args.train_per_speaker, args.seed),
        "dev_subset": sample(splits["dev"], args.dev_clips, args.per_speaker, args.seed),
        "test_subset": sample(splits["test"], args.test_clips, args.per_speaker, args.seed),
    }

    wav_dir = args.out / "wav"
    wav_dir.mkdir(exist_ok=True)
    for rows in subsets.values():
        for row in rows:
            row["wav"] = str(wav_dir / f"{row['id']}.wav")
    jobs = [(row["audio"], row["wav"]) for rows in subsets.values() for row in rows]
    with ProcessPoolExecutor(args.workers) as pool:
        failures = [error for error in pool.map(to_wav, jobs, chunksize=16) if error]
    failed = {error.split(":", 1)[0] for error in failures}
    for name, rows in subsets.items():
        subsets[name] = [row for row in rows if row["audio"] not in failed]

    for name, rows in {**splits, **subsets}.items():
        write_jsonl(args.out / f"{name}.jsonl", rows)
    stats = {
        "corpus": str(corpus),
        "cleaning": drops,
        "leak_checks": leaks,
        "speaker_overlap_after_cleaning": {
            f"{a}-{b}": len({r["speaker"] for r in splits[a]} & {r["speaker"] for r in splits[b]})
            for a, b in (("train", "dev"), ("train", "test"), ("dev", "test"))
        },
        "splits": {name: summary(rows) for name, rows in splits.items()},
        "subsets": {name: summary(rows) for name, rows in subsets.items()},
        "audio_conversion_failures": failures[:20],
    }
    (args.out / "stats.json").write_text(json.dumps(stats, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(stats, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
