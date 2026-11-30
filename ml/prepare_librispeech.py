import argparse
import json
import pathlib
import random
from collections import defaultdict

import soundfile


def main() -> None:
    parser = argparse.ArgumentParser(description="Speaker-balanced English test manifest from LibriSpeech test-clean.")
    parser.add_argument("--dataset", type=pathlib.Path, required=True, help="LibriSpeech/test-clean folder")
    parser.add_argument("--out", type=pathlib.Path, required=True)
    parser.add_argument("--per-speaker", type=int, default=25)
    parser.add_argument("--seed", type=int, default=13)
    args = parser.parse_args()

    by_speaker = defaultdict(list)
    for transcript in sorted(args.dataset.rglob("*.trans.txt")):
        for line in transcript.read_text(encoding="utf-8").splitlines():
            key, text = line.split(" ", 1)
            audio = transcript.parent / f"{key}.flac"
            if audio.exists():
                by_speaker[key.split("-")[0]].append({"id": key, "text": text, "speaker": key.split("-")[0], "wav": str(audio)})

    chosen = []
    total = sum(len(rows) for rows in by_speaker.values())
    for speaker in sorted(by_speaker):
        rows = by_speaker[speaker]
        chosen += random.Random(f"{args.seed}-{speaker}").sample(rows, min(args.per_speaker, len(rows)))
    for row in chosen:
        row["duration"] = round(soundfile.info(row["wav"]).duration, 3)

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text("".join(json.dumps(row) + "\n" for row in chosen), encoding="utf-8")
    print(json.dumps({"available_clips": total, "speakers": len(by_speaker), "chosen_clips": len(chosen),
                      "chosen_hours": round(sum(row["duration"] for row in chosen) / 3600, 2)}, indent=1))


if __name__ == "__main__":
    main()
