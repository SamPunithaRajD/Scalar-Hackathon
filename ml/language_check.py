import argparse
import json
import pathlib
import re

from faster_whisper import WhisperModel

from tamil_asr import read_audio

TAMIL = re.compile(r"[஀-௿]")
LATIN = re.compile(r"[A-Za-z]")


def spoken_language(sentence: str) -> str:
    tamil, latin = bool(TAMIL.search(sentence)), bool(LATIN.search(sentence))
    return "mixed" if tamil and latin else "ta" if tamil else "en"


def main() -> None:
    parser = argparse.ArgumentParser(description="Whisper language detection on the recording sheet, compared with what was actually read.")
    parser.add_argument("--recordings", type=pathlib.Path, required=True)
    parser.add_argument("--model", default="small")
    parser.add_argument("--download-root")
    parser.add_argument("--out", type=pathlib.Path, required=True)
    args = parser.parse_args()

    model = WhisperModel(args.model, device="cpu", compute_type="int8", cpu_threads=4, download_root=args.download_root)
    rows = []
    for line in (args.recordings / "sentences.txt").read_text(encoding="utf-8").splitlines():
        match = re.match(r"(rec_\d\d)\s+(.+)", line.strip())
        if not match:
            continue
        audio = next(args.recordings.glob(f"{match.group(1)}.*"), None)
        if not audio:
            continue
        detected, probability, ranking = model.detect_language(read_audio(audio), vad_filter=True)
        rows.append({
            "file": audio.name, "read_sentence": match.group(2), "read_language": spoken_language(match.group(2)),
            "detected": detected, "probability": round(probability, 3),
            "top3": [(code, round(p, 3)) for code, p in ranking[:3]],
        })
    args.out.write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
    for row in rows:
        print(f"{row['file']}  read={row['read_language']:5}  detected={row['detected']} p={row['probability']}  {row['top3']}")


if __name__ == "__main__":
    main()
