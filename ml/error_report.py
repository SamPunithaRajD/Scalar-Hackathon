import argparse
import json
import pathlib
import re
from collections import Counter

import jiwer

from tamil_asr import TamilTranscriber
from text_norm import for_scoring


def load(path: pathlib.Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def word_errors(results: list[dict]) -> Counter:
    errors = Counter()
    for result in results:
        reference, hypothesis = for_scoring(result["reference"]), for_scoring(result["hypothesis"])
        if not reference:
            continue
        output = jiwer.process_words(reference, hypothesis or "-")
        ref_words, hyp_words = output.references[0], output.hypotheses[0]
        for chunk in output.alignments[0]:
            if chunk.type == "substitute":
                for offset in range(chunk.ref_end_idx - chunk.ref_start_idx):
                    errors[(ref_words[chunk.ref_start_idx + offset], hyp_words[chunk.hyp_start_idx + offset])] += 1
            elif chunk.type == "delete":
                for word in ref_words[chunk.ref_start_idx:chunk.ref_end_idx]:
                    errors[(word, "∅")] += 1
    return errors


def clip_cer(result: dict) -> float:
    reference = for_scoring(result["reference"])
    return jiwer.cer(reference, for_scoring(result["hypothesis"])) if reference else 0.0


def recordings(folder: pathlib.Path) -> list[tuple[str, str]]:
    rows = []
    for line in (folder / "sentences.txt").read_text(encoding="utf-8").splitlines():
        match = re.match(r"(rec_\d\d)\s+(.+)", line.strip())
        if match and re.search(r"[஀-௿]", match.group(2)):
            audio = next((p for p in folder.glob(f"{match.group(1)}.*") if p.suffix not in {".txt"}), None)
            if audio:
                rows.append((str(audio), match.group(2)))
    return rows


def main() -> None:
    parser = argparse.ArgumentParser(description="Error analysis for two benchmark runs, plus optional colloquial recordings.")
    parser.add_argument("--baseline", type=pathlib.Path, required=True)
    parser.add_argument("--candidate", type=pathlib.Path, required=True)
    parser.add_argument("--recordings", type=pathlib.Path, help="Folder with rec_*.m4a and sentences.txt")
    parser.add_argument("--baseline-model", help="Model for the recordings (size name or CT2 dir)")
    parser.add_argument("--candidate-model")
    parser.add_argument("--out", type=pathlib.Path, required=True)
    args = parser.parse_args()

    base, cand = load(args.baseline), load(args.candidate)
    by_id = {r["id"]: r for r in cand["results"]}
    pairs = [(b, by_id[b["id"]]) for b in base["results"] if b["id"] in by_id]
    differences = sorted(pairs, key=lambda pair: clip_cer(pair[0]) - clip_cer(pair[1]), reverse=True)
    report = {
        "baseline": base["summary"],
        "candidate": cand["summary"],
        "clips_better_with_candidate": sum(clip_cer(b) > clip_cer(c) for b, c in pairs),
        "clips_worse_with_candidate": sum(clip_cer(b) < clip_cer(c) for b, c in pairs),
        "top_word_errors": {
            "baseline": [{"reference": r, "heard": h, "count": n} for (r, h), n in word_errors(base["results"]).most_common(15)],
            "candidate": [{"reference": r, "heard": h, "count": n} for (r, h), n in word_errors(cand["results"]).most_common(15)],
        },
        "largest_gains": [{"reference": b["reference"], "baseline": b["hypothesis"], "candidate": c["hypothesis"]} for b, c in differences[:6]],
        "largest_losses": [{"reference": b["reference"], "baseline": b["hypothesis"], "candidate": c["hypothesis"]} for b, c in differences[-4:]],
    }

    if args.recordings and args.baseline_model and args.candidate_model:
        clips = recordings(args.recordings)
        models = {"baseline": TamilTranscriber(args.baseline_model), "candidate": TamilTranscriber(args.candidate_model)}
        rows = []
        for audio, reference in clips:
            heard = {name: model.transcribe(audio)["text"] for name, model in models.items()}
            rows.append({"file": pathlib.Path(audio).name, "reference": reference, **heard,
                         **{f"{name}_cer": round(jiwer.cer(for_scoring(reference), for_scoring(text)), 3) for name, text in heard.items()}})
        report["colloquial_recordings"] = rows

    args.out.write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
