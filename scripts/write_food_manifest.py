#!/usr/bin/env python3
"""Write food-db.json with sha256 checksums of the gzip food databases."""
from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

REPO = "iUnrealCoding/RepUno"


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    digest.update(path.read_bytes())
    return digest.hexdigest()


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("usage: write_food_manifest.py <tag> <out-dir>")
    tag = sys.argv[1]
    out = Path(sys.argv[2])
    base = f"https://github.com/{REPO}/releases/download/{tag}"
    manifest = {
        "tag": tag,
        "off": {"url": f"{base}/off_de.sqlite.gz", "sha256": sha256(out / "off_de.sqlite.gz")},
        "generic": {"url": f"{base}/generic.sqlite.gz", "sha256": sha256(out / "generic.sqlite.gz")},
    }
    (out / "food-db.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {out / 'food-db.json'} for {tag}")


if __name__ == "__main__":
    main()
