#!/usr/bin/env python3
"""Build the generic foods SQLite from BLS 4.0 only.

USDA FoodData Central is not included. BLS is small, German, bilingual, and
already has raw and cooked variants of the staples a bodybuilding log needs.
USDA would mostly repeat those foods in English and add a lot of size.
FNDDS is not used.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sqlite3
import zipfile
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
SOURCES = ROOT / "data" / "sources"

MACRO_CODES = {
    "ENERCC": "kcal",
    "PROT625": "protein_g",
    "CHO": "carbs_g",
    "FAT": "fat_g",
}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", default=str(ROOT / "data" / "out" / "generic.sqlite"))
    parser.add_argument("--bls-zip", default="")
    args = parser.parse_args()
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    if out.exists():
        out.unlink()

    db = sqlite3.connect(out)
    db.execute("PRAGMA journal_mode=OFF")
    db.executescript(
        """
        CREATE TABLE food (
          id INTEGER PRIMARY KEY,
          src TEXT NOT NULL,
          src_id TEXT NOT NULL,
          name_de TEXT,
          name_en TEXT,
          category TEXT,
          kcal REAL,
          protein_g REAL,
          carbs_g REAL,
          fat_g REAL
        );
        CREATE UNIQUE INDEX food_src ON food(src, src_id);
        CREATE TABLE nutrient (
          id INTEGER PRIMARY KEY,
          src TEXT,
          code TEXT,
          name_de TEXT,
          name_en TEXT,
          unit TEXT
        );
        CREATE TABLE food_nutrient (
          food_id INTEGER NOT NULL,
          nutrient_id INTEGER NOT NULL,
          amount_per_100g REAL,
          PRIMARY KEY (food_id, nutrient_id)
        ) WITHOUT ROWID;
        CREATE TABLE db_meta (key TEXT PRIMARY KEY, value TEXT);
        """
    )
    stats: dict = {}
    fid = 0
    nid = 0
    bls_zip = Path(args.bls_zip) if args.bls_zip else newest_bls_zip()
    fid, nid = load_bls(db, bls_zip, fid, nid, stats)
    stats["usda"] = "omitted: BLS 4.0 already covers generic foods in German and English"
    db.execute(
        """CREATE VIRTUAL TABLE food_fts USING fts5(
             name_de, name_en, content='food', content_rowid='id',
             tokenize='unicode61 remove_diacritics 2', prefix='2 3')"""
    )
    db.execute("INSERT INTO food_fts(rowid, name_de, name_en) SELECT id, name_de, name_en FROM food")
    db.execute("INSERT INTO food_fts(food_fts) VALUES('optimize')")
    try:
        db.execute(
            """CREATE VIRTUAL TABLE food_trigram USING fts5(
                 name_de, name_en, content='food', content_rowid='id', tokenize='trigram')"""
        )
        db.execute("INSERT INTO food_trigram(rowid, name_de, name_en) SELECT id, name_de, name_en FROM food")
        db.execute("INSERT INTO food_trigram(food_trigram) VALUES('optimize')")
        stats["trigram"] = True
    except sqlite3.OperationalError as exc:
        stats["trigram"] = False
        stats["trigram_error"] = str(exc)
    foods = db.execute("SELECT COUNT(*) FROM food").fetchone()[0]
    db.execute("INSERT INTO db_meta VALUES ('kind', 'full')")
    db.execute("INSERT INTO db_meta VALUES ('foods', ?)", (str(foods),))
    db.commit()
    db.execute("VACUUM")
    db.close()
    stats["generic_sqlite_bytes"] = out.stat().st_size
    stats["foods_total"] = foods
    stats_path = out.with_suffix(".stats.json")
    stats_path.write_text(json.dumps(stats, indent=1), encoding="utf-8")
    print(json.dumps(stats, indent=1))


def newest_bls_zip() -> Path:
    zips = sorted(SOURCES.glob("BLS*.zip"))
    if not zips:
        raise SystemExit(f"No BLS zip in {SOURCES}. Download it or pass --bls-zip.")
    return zips[-1]


def load_bls(db: sqlite3.Connection, zip_path: Path, fid: int, nid: int, stats: dict) -> tuple[int, int]:
    with zipfile.ZipFile(zip_path) as archive:
        data_name = next(name for name in archive.namelist() if name.endswith("Daten_2025_DE.xlsx"))
        comp_name = next(name for name in archive.namelist() if "Components" in name and name.endswith(".xlsx"))
        frame = pd.read_excel(archive.open(data_name), dtype=str)
        components = pd.read_excel(archive.open(comp_name), dtype=str)
    value_cols = [col for col in frame.columns if isinstance(col, str) and col.endswith("]") and "[" in col]
    english = {}
    if "Nährstoffcode / Component code" in components.columns:
        for _, row in components.iterrows():
            code = str(row["Nährstoffcode / Component code"] or "").strip()
            if code and code.lower() != "nan":
                english[code] = row.get("Component name")
    code_to_id: dict[str, int] = {}
    for col in value_cols:
        code = col.split(" ")[0].strip()
        match = re.search(r"\[([^/\]]+)/100g\]", col)
        unit = match.group(1) if match else None
        german = col.split("[", 1)[0].strip()
        if german.startswith(code):
            german = german[len(code) :].strip()
        nid += 1
        code_to_id[col] = nid
        db.execute(
            "INSERT INTO nutrient VALUES (?, 'BLS', ?, ?, ?, ?)",
            (nid, code, german, None if pd.isna(english.get(code)) else english.get(code), unit),
        )
    food_rows = []
    nutrient_rows = []
    for _, row in frame.iterrows():
        fid += 1
        macros = {"kcal": None, "protein_g": None, "carbs_g": None, "fat_g": None}
        for col in value_cols:
            raw = row[col]
            if raw is None or (isinstance(raw, float) and pd.isna(raw)) or str(raw).strip() in ("", "nan"):
                continue
            try:
                amount = round(float(str(raw).replace(",", ".")), 4)
            except ValueError:
                continue
            nutrient_rows.append((fid, code_to_id[col], amount))
            code = col.split(" ")[0].strip()
            slot = MACRO_CODES.get(code)
            if slot:
                macros[slot] = amount
        food_rows.append(
            (
                fid,
                "BLS",
                str(row["BLS Code"]),
                none_if_blank(row.get("Lebensmittelbezeichnung")),
                none_if_blank(row.get("Food name")),
                str(row["BLS Code"])[:1],
                macros["kcal"],
                macros["protein_g"],
                macros["carbs_g"],
                macros["fat_g"],
            )
        )
    db.executemany("INSERT INTO food VALUES (?,?,?,?,?,?,?,?,?,?)", food_rows)
    db.executemany("INSERT INTO food_nutrient VALUES (?,?,?)", nutrient_rows)
    stats["BLS"] = {"foods": len(food_rows), "nutrient_columns": len(value_cols), "nonnull_values": len(nutrient_rows)}
    return fid, nid


def none_if_blank(value) -> str | None:
    if value is None or (isinstance(value, float) and pd.isna(value)):
        return None
    text = str(value).strip()
    if not text or text.lower() == "nan":
        return None
    return text


if __name__ == "__main__":
    os.environ.setdefault("PYTHONUNBUFFERED", "1")
    main()
