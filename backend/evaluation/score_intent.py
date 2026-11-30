import argparse
import json
import pathlib
import statistics
import sys
import time
import urllib.request

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))

from app.schemas import IntentRequest
from app.services.intent.service import IntentService


def check(case: dict, body: dict) -> list[str]:
    problems = []
    found = {f"{item['kind']}:{item['concept']}" for item in body["analysis"]["recognised"]}
    found |= {f"{kind}:{key}" for kind, keys in (("negation", ["no"] if body["analysis"]["negated"] else []),) for key in keys}
    if body["status"] != case["status"]:
        problems.append(f"status {body['status']} != {case['status']}")
    missing = [concept for concept in case.get("concepts", []) if concept not in found and not concept.startswith("polite:")]
    if missing:
        problems.append(f"missing {missing}")
    wrong = [concept for concept in case.get("forbidden", []) if concept in found]
    if wrong:
        problems.append(f"misread as {wrong}")
    first = body["suggestions"][0]["text"] if body["suggestions"] else ""
    if "first" in case and case["first"].lower() not in first.lower():
        problems.append(f"first suggestion {first!r} lacks {case['first']!r}")
    question = (body.get("clarification") or {}).get("id", "")
    if "question" in case and not question.startswith(case["question"]):
        problems.append(f"question {question!r} != {case['question']!r}")
    return problems


def http_latency(url: str, texts: list[str], rounds: int) -> dict:
    timings = []
    for _ in range(rounds):
        for text in texts:
            request = urllib.request.Request(url, data=json.dumps({"transcript": text}).encode(), headers={"Content-Type": "application/json"})
            began = time.perf_counter()
            urllib.request.urlopen(request).read()
            timings.append((time.perf_counter() - began) * 1000)
    timings.sort()
    return {"requests": len(timings), "p50_ms": round(statistics.median(timings), 1), "p95_ms": round(timings[int(0.95 * (len(timings) - 1))], 1), "max_ms": round(timings[-1], 1)}


def main() -> None:
    parser = argparse.ArgumentParser(description="Score IntentBridge on labelled cases: coverage, semantic correctness and latency.")
    parser.add_argument("--cases", type=pathlib.Path, default=pathlib.Path(__file__).with_name("intent_heldout.json"))
    parser.add_argument("--url", help="Also time the live endpoint, e.g. http://localhost:8080/api/intent/suggest")
    parser.add_argument("--out", type=pathlib.Path)
    args = parser.parse_args()

    cases = json.loads(args.cases.read_text(encoding="utf-8"))
    service = IntentService()
    rows, timings = [], []
    for case in cases:
        began = time.perf_counter()
        body = service.suggest(IntentRequest(transcript=case["input"])).model_dump()
        timings.append((time.perf_counter() - began) * 1000)
        problems = check(case, body)
        rows.append({"input": case["input"], "expected": case["status"], "got": body["status"], "first": body["suggestions"][0]["text"] if body["suggestions"] else None,
                     "question": (body.get("clarification") or {}).get("id"), "correct": not problems, "problems": problems})
        if not body["confirmed"] is False or not all(item["requires_user_confirmation"] for item in body["suggestions"]):
            raise SystemExit(f"confirmation contract broken for {case['input']!r}")

    expect_answer = [row for row in rows if row["expected"] != "no_match"]
    report = {
        "cases": len(rows),
        "coverage": round(sum(row["got"] != "no_match" for row in expect_answer) / len(expect_answer), 3),
        "semantic_correctness": round(sum(row["correct"] for row in rows) / len(rows), 3),
        "clarification_cases": sum(row["expected"] == "needs_clarification" for row in rows),
        "clarification_correct": sum(row["correct"] for row in rows if row["expected"] == "needs_clarification"),
        "rejection_cases": sum(row["expected"] == "no_match" for row in rows),
        "rejection_correct": sum(row["correct"] for row in rows if row["expected"] == "no_match"),
        "misreadings": sum(any(problem.startswith("misread") for problem in row["problems"]) for row in rows),
        "in_process_ms": {"p50": round(statistics.median(timings), 2), "p95": round(sorted(timings)[int(0.95 * (len(timings) - 1))], 2)},
        "failures": [row for row in rows if not row["correct"]],
    }
    if args.url:
        report["http"] = http_latency(args.url, [case["input"] for case in cases], 5)
    text = json.dumps(report, ensure_ascii=False, indent=1)
    if args.out:
        args.out.write_text(text, encoding="utf-8")
    print(text)


if __name__ == "__main__":
    main()
