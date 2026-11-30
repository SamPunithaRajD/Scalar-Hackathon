import argparse
import json
import os
import pathlib
import shutil
import sys
import tarfile
import urllib.request

API = "https://mozilladatacollective.com/api/datasets/{dataset}/download"
DEFAULT_DATASET = "cmu5x7cbc00dqo1071wdidlpf"
USER_AGENT = "FoundationSpeech-dataset-downloader/1.0"


def api_key() -> str:
    key = os.environ.get("MDC_API_KEY")
    if not key and sys.platform == "win32":
        import winreg

        try:
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as env:
                key = winreg.QueryValueEx(env, "MDC_API_KEY")[0]
        except OSError:
            key = None
    if not key:
        sys.exit("Set MDC_API_KEY to your Mozilla Data Collective API key.")
    return key


def download_url(dataset: str) -> str:
    request = urllib.request.Request(
        API.format(dataset=dataset),
        method="POST",
        data=b"{}",
        headers={"Authorization": f"Bearer {api_key()}", "Content-Type": "application/json", "User-Agent": USER_AGENT},
    )
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.load(response)["downloadUrl"]


def remote_size(url: str) -> int | None:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Range": "bytes=0-0"})
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            return int(response.headers.get("Content-Range", "/0").rsplit("/", 1)[1]) or None
    except Exception:
        return None


def fetch(url: str, target: pathlib.Path) -> None:
    partial = target.with_suffix(target.suffix + ".part")
    done = partial.stat().st_size if partial.exists() else 0
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, **({"Range": f"bytes={done}-"} if done else {})})
    with urllib.request.urlopen(request, timeout=120) as response, partial.open("ab" if done else "wb") as out:
        total = done + int(response.headers.get("Content-Length") or 0)
        while chunk := response.read(1 << 22):
            out.write(chunk)
            done += len(chunk)
            print(f"\r{done / 1e9:.2f} / {total / 1e9:.2f} GB", end="", flush=True)
    print()
    partial.rename(target)


def extract(archive: pathlib.Path, root: pathlib.Path) -> None:
    root = root.resolve()
    with tarfile.open(archive) as tar:
        for member in tar:
            destination = (root / member.name).resolve()
            if root not in destination.parents and destination != root:
                sys.exit(f"Refusing unsafe path in archive: {member.name}")
            if member.issym() or member.islnk():
                continue
            tar.extract(member, root, filter="data")


def main() -> None:
    parser = argparse.ArgumentParser(description="Download and extract Common Voice Tamil from Mozilla Data Collective.")
    parser.add_argument("--dataset", default=DEFAULT_DATASET)
    parser.add_argument("--out", type=pathlib.Path, required=True, help="Datasets directory outside the repository")
    parser.add_argument("--size-only", action="store_true")
    args = parser.parse_args()

    url = download_url(args.dataset)
    size = remote_size(url)
    print(f"Archive size: {size / 1e9:.2f} GB" if size else "Archive size: unknown")
    if args.size_only:
        return

    args.out.mkdir(parents=True, exist_ok=True)
    free = shutil.disk_usage(args.out).free
    if size and free < size * 3:
        sys.exit(f"Need about {size * 3 / 1e9:.1f} GB free for the archive and extraction; {free / 1e9:.1f} GB available.")
    archive = args.out / f"{args.dataset}.tar.gz"
    if not archive.exists():
        fetch(url, archive)
    extract(archive, args.out / "common_voice_ta")
    print("Extracted to", args.out / "common_voice_ta")


if __name__ == "__main__":
    main()
