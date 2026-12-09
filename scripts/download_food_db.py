#!/usr/bin/env python3
"""Download the latest fooddb-* GitHub Release into assets/food for an app build."""
from __future__ import annotations

import gzip
import json
import os
import sqlite3
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "food"
REPO = os.environ.get("GITHUB_REPOSITORY", "iUnrealCoding/RepUno")
API = f"https://api.github.com/repos/{REPO}/releases?per_page=20"


def main() -> None:
    request = urllib.request.Request(
        API,
        headers={"Accept": "application/vnd.github+json", "User-Agent": "RepUno-build"},
    )
    if os.environ.get("GITHUB_TOKEN"):
        request.add_header("Authorization", f"Bearer {os.environ['GITHUB_TOKEN']}")
    with urllib.request.urlopen(request, timeout=60) as response:
        releases = json.load(response)
    release = next((item for item in releases if str(item.get("tag_name", "")).startswith("fooddb-")), None)
    if release is None:
        raise SystemExit(
            "No fooddb-* release yet. Run the Build food databases workflow first, then rerun this iOS build."
        )
    assets = {asset["name"]: asset["browser_download_url"] for asset in release.get("assets", [])}
    OUT.mkdir(parents=True, exist_ok=True)
    for name in ("off_de.sqlite.gz", "generic.sqlite.gz"):
        url = assets.get(name)
        if not url:
            raise SystemExit(f"Release {release['tag_name']} is missing {name}")
        print(f"GET {name}")
        destination = OUT / name.removesuffix(".gz")
        with urllib.request.urlopen(url, timeout=300) as response:
            data = gzip.GzipFile(fileobj=response).read()
        destination.write_bytes(data)
        stamp_build(destination, str(release["tag_name"]))
        print(destination, len(data))
    write_bundled_build(str(release["tag_name"]))


def stamp_build(path: Path, build: str) -> None:
    db = sqlite3.connect(path)
    db.execute(
        "INSERT INTO db_meta (key, value) VALUES ('build', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        (build,),
    )
    db.commit()
    db.close()


def write_bundled_build(build: str) -> None:
    target = ROOT / "src" / "db" / "bundled-build.ts"
    target.write_text(f"/** Written by the IPA build from the food-database release. */\nexport const bundledFoodBuild = {json.dumps(build)};\n", encoding="utf-8")
    print("bundled build", build)


if __name__ == "__main__":
    main()
