#!/usr/bin/env python3
"""Download the BLS 4.0 zip. The Open Food Facts parquet is fetched by the workflow."""
from __future__ import annotations

import html
import re
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCES = ROOT / "data" / "sources"
UA = "RepUno-data-pipeline/1.0 (offline nutrition app)"


def download(url: str, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 100_000:
        print(f"have {dest}")
        return
    print(f"GET {url}")
    request = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(request, timeout=120) as response, dest.open("wb") as handle:
        while True:
            chunk = response.read(1024 * 1024)
            if not chunk:
                break
            handle.write(chunk)
    print(dest, dest.stat().st_size)


def bls_zip_url() -> str:
    request = urllib.request.Request("https://blsdb.de/download", headers={"User-Agent": UA})
    page = urllib.request.urlopen(request, timeout=60).read().decode("utf-8", "replace")
    match = re.search(r"(/assets/uploads/BLS[^\"']+\.zip\?token=[^\"']+)", html.unescape(page))
    if not match:
        encoded = re.search(r"(&#47;assets&#47;uploads&#47;BLS[^\"']+)", page)
        if not encoded:
            raise SystemExit("Could not find the BLS zip link. Commit the zip under data/sources/ and rerun.")
        path = html.unescape(encoded.group(1))
    else:
        path = match.group(1)
    if not path.startswith("http"):
        path = "https://blsdb.de" + path
    return path


def main() -> None:
    download(bls_zip_url(), SOURCES / "BLS_4_0_2025_DE.zip")


if __name__ == "__main__":
    main()
