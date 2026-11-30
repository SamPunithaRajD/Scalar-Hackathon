import argparse
import json
import pathlib
import statistics
import time
import urllib.error
import urllib.request
import uuid


def transcribe(url: str, path: pathlib.Path, language: str) -> tuple[float, dict]:
    boundary = uuid.uuid4().hex
    body = (
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"language\"\r\n\r\n{language}\r\n"
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"{path.name}\"\r\nContent-Type: application/octet-stream\r\n\r\n"
    ).encode() + path.read_bytes() + f"\r\n--{boundary}--\r\n".encode()
    request = urllib.request.Request(url, data=body, headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})
    began = time.perf_counter()
    try:
        result = json.load(urllib.request.urlopen(request))
    except urllib.error.HTTPError as error:
        result = {"error": error.code}
    return time.perf_counter() - began, result


def main() -> None:
    parser = argparse.ArgumentParser(description="Time the app's transcription endpoint on local recordings.")
    parser.add_argument("--url", default="http://localhost:8080/api/transcribe")
    parser.add_argument("--recordings", type=pathlib.Path, required=True)
    parser.add_argument("--language", required=True)
    parser.add_argument("--files", nargs="+", required=True)
    parser.add_argument("--out", type=pathlib.Path, required=True)
    args = parser.parse_args()

    transcribe(args.url, args.recordings / args.files[0], args.language)
    rows = []
    for name in args.files:
        seconds, result = transcribe(args.url, args.recordings / name, args.language)
        rows.append({"file": name, "seconds": round(seconds, 2), "audio_seconds": result.get("duration_seconds"), "model": result.get("model")})
    timings = [row["seconds"] for row in rows]
    audio = sum(row["audio_seconds"] or 0 for row in rows)
    report = {"language": args.language, "clips": len(rows), "p50_s": round(statistics.median(timings), 2), "max_s": max(timings),
              "real_time_factor": round(sum(timings) / audio, 2) if audio else None, "rows": rows}
    args.out.write_text(json.dumps(report, indent=1), encoding="utf-8")
    print(json.dumps({key: value for key, value in report.items() if key != "rows"}, indent=1))


if __name__ == "__main__":
    main()
