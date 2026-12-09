#!/usr/bin/env python3
"""Check an unsigned RepUno IPA: app bundle, bundle id, and bundled food databases."""
from __future__ import annotations

import plistlib
import sys
import tempfile
import zipfile
from pathlib import Path

BUNDLE_ID = "com.iunrealcoding.repuno"
MIN_FOOD_DB_BYTES = 5_000_000


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("usage: check_ipa.py RepUno-unsigned.ipa")
    ipa = Path(sys.argv[1])
    if not ipa.is_file():
        raise SystemExit(f"missing {ipa}")
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        with zipfile.ZipFile(ipa) as archive:
            archive.extractall(root)
        app = root / "Payload" / "RepUno.app"
        if not app.is_dir():
            raise SystemExit("Payload/RepUno.app is missing")
        with (app / "Info.plist").open("rb") as handle:
            info = plistlib.load(handle)
        bundle_id = info.get("CFBundleIdentifier")
        if bundle_id != BUNDLE_ID:
            raise SystemExit(f"bundle id is {bundle_id}, expected {BUNDLE_ID}")
        sqlites: list[tuple[str, int]] = []
        for path in app.rglob("*"):
            if not path.is_file() or path.stat().st_size < 16:
                continue
            with path.open("rb") as handle:
                if handle.read(15) == b"SQLite format 3":
                    sqlites.append((str(path.relative_to(app)), path.stat().st_size))
        print(f"bundle_id {bundle_id}")
        print(f"ipa_bytes {ipa.stat().st_size}")
        for name, size in sqlites:
            print(f"sqlite {name} {size}")
        total = sum(size for _, size in sqlites)
        if len(sqlites) < 2 or total < MIN_FOOD_DB_BYTES:
            raise SystemExit(
                f"expected two release food databases (at least {MIN_FOOD_DB_BYTES} bytes), found {len(sqlites)} totaling {total}"
            )
        icon_files = [path for path in app.rglob("*") if path.is_file() and "appicon" in path.name.lower()]
        car = app / "Assets.car"
        car_has_icon = car.is_file() and b"AppIcon" in car.read_bytes()
        if not icon_files and not car_has_icon:
            raise SystemExit("AppIcon is missing from Payload/RepUno.app")
        print("app_icon_files", [str(path.relative_to(app)) for path in icon_files] or ["Assets.car:AppIcon"])
        print("ipa check ok")


if __name__ == "__main__":
    main()
