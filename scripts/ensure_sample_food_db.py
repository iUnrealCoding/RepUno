#!/usr/bin/env python3
"""Create a tiny starter food database so Metro can bundle assets before a release exists.

Leaves a database alone when db_meta.kind is already 'full'.
"""
from __future__ import annotations

import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "food"


def kind_of(path: Path) -> str | None:
    if not path.exists():
        return None
    con = sqlite3.connect(path)
    try:
        row = con.execute("SELECT value FROM db_meta WHERE key = 'kind'").fetchone()
    except sqlite3.Error:
        return None
    finally:
        con.close()
    return row[0] if row else None


def write_off(path: Path) -> None:
    if path.exists():
        path.unlink()
    db = sqlite3.connect(path)
    db.execute("PRAGMA journal_mode=OFF")
    db.executescript(
        """
        CREATE TABLE food (
          id INTEGER PRIMARY KEY,
          code TEXT NOT NULL,
          name TEXT NOT NULL,
          brand TEXT,
          quantity TEXT,
          serving_size TEXT,
          serving_g REAL,
          kcal REAL,
          protein_g REAL,
          carbs_g REAL,
          sugars_g REAL,
          fat_g REAL,
          sat_fat_g REAL,
          fiber_g REAL,
          salt_g REAL,
          sodium_g REAL,
          vit_c_mg REAL,
          calcium_mg REAL,
          alcohol_pct REAL
        );
        CREATE UNIQUE INDEX food_code ON food(code);
        CREATE TABLE db_meta (key TEXT PRIMARY KEY, value TEXT);
        """
    )
    rows = [
        (1, "4000000000011", "Haferflocken", "Starter", "500 g", "40 g", 40, 372, 13.5, 58.7, 0.7, 7.0, 1.3, 10.0, 0.02, 0.008, None, 50, None),
        (2, "4000000000028", "Vollmilch 3,5%", "Starter", "1 l", "200 g", 200, 64, 3.4, 4.8, 4.8, 3.5, 2.3, 0, 0.1, 0.04, 1, 120, None),
        (3, "4000000000035", "Apfelsaft", "Starter", "1 l", "200 ml", 200, 46, 0.1, 11.1, 10.5, 0.1, 0, 0.2, 0.01, 0.004, 2, 7, None),
    ]
    db.executemany(
        """INSERT INTO food VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        rows,
    )
    db.executemany(
        "INSERT INTO db_meta VALUES (?, ?)",
        [("kind", "sample"), ("source", "starter"), ("build", "sample"), ("foods", "3")],
    )
    db.execute(
        "CREATE VIRTUAL TABLE food_fts USING fts5(name, brand, content='food', content_rowid='id', tokenize='unicode61 remove_diacritics 2', prefix='2 3')"
    )
    db.execute("INSERT INTO food_fts(rowid, name, brand) SELECT id, name, brand FROM food")
    db.execute(
        "CREATE VIRTUAL TABLE food_trigram USING fts5(name, brand, content='food', content_rowid='id', tokenize='trigram')"
    )
    db.execute("INSERT INTO food_trigram(rowid, name, brand) SELECT id, name, brand FROM food")
    db.commit()
    db.execute("VACUUM")
    db.close()


def write_generic(path: Path) -> None:
    if path.exists():
        path.unlink()
    db = sqlite3.connect(path)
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
          food_id INTEGER,
          nutrient_id INTEGER,
          amount_per_100g REAL,
          PRIMARY KEY (food_id, nutrient_id)
        ) WITHOUT ROWID;
        CREATE TABLE db_meta (key TEXT PRIMARY KEY, value TEXT);
        """
    )
    nutrients = [
        (1, "BLS", "ENERCC", "Energie (Kilokalorien)", "Energy (kilocalorie)", "kcal"),
        (2, "BLS", "PROT625", "Protein (Nx6,25)", "Protein (Nx6.25)", "g"),
        (3, "BLS", "CHO", "Kohlenhydrate, verfügbar", "Carbohydrate, available", "g"),
        (4, "BLS", "FAT", "Fett", "Fat", "g"),
        (5, "BLS", "VITC", "Vitamin C", "Vitamin C", "mg"),
        (6, "BLS", "FIBT", "Ballaststoffe, gesamt", "Fibre, dietary, total", "g"),
    ]
    db.executemany("INSERT INTO nutrient VALUES (?,?,?,?,?,?)", nutrients)
    foods = [
        (1, "BLS", "Haehn-roh", "Hähnchen Brust, roh", "Chicken breast, raw", "F", 110, 23.0, 0.0, 1.5),
        (2, "BLS", "Haehn-gekocht", "Hähnchen Brust, gekocht", "Chicken breast, boiled", "F", 137, 29.0, 0.0, 2.0),
        (3, "BLS", "Haehn-gebraten", "Hähnchen Brust, gebraten", "Chicken breast, fried", "F", 158, 30.0, 0.0, 3.8),
        (4, "BLS", "Reis-gekocht", "Reis, gekocht", "Rice, cooked", "G", 130, 2.4, 28.0, 0.3),
        (5, "BLS", "Brokkoli-geduenstet", "Brokkoli, gedünstet", "Broccoli, steamed", "G", 35, 2.8, 3.0, 0.4),
        (6, "BLS", "Banane", "Banane, roh", "Banana, raw", "F", 89, 1.1, 22.8, 0.3),
    ]
    db.executemany("INSERT INTO food VALUES (?,?,?,?,?,?,?,?,?,?)", foods)
    values = [
        (1, 1, 110), (1, 2, 23), (1, 3, 0), (1, 4, 1.5), (1, 5, 0),
        (2, 1, 137), (2, 2, 29), (2, 4, 2),
        (3, 1, 158), (3, 2, 30), (3, 4, 3.8),
        (4, 1, 130), (4, 2, 2.4), (4, 3, 28), (4, 4, 0.3), (4, 6, 0.4),
        (5, 1, 35), (5, 2, 2.8), (5, 3, 3), (5, 4, 0.4), (5, 5, 90), (5, 6, 3.0),
        (6, 1, 89), (6, 2, 1.1), (6, 3, 22.8), (6, 4, 0.3), (6, 5, 8.7),
    ]
    db.executemany("INSERT INTO food_nutrient VALUES (?,?,?)", values)
    db.executemany(
        "INSERT INTO db_meta VALUES (?, ?)",
        [("kind", "sample"), ("source", "starter"), ("build", "sample"), ("foods", "6")],
    )
    db.execute(
        "CREATE VIRTUAL TABLE food_fts USING fts5(name_de, name_en, content='food', content_rowid='id', tokenize='unicode61 remove_diacritics 2', prefix='2 3')"
    )
    db.execute("INSERT INTO food_fts(rowid, name_de, name_en) SELECT id, name_de, name_en FROM food")
    db.execute(
        "CREATE VIRTUAL TABLE food_trigram USING fts5(name_de, name_en, content='food', content_rowid='id', tokenize='trigram')"
    )
    db.execute("INSERT INTO food_trigram(rowid, name_de, name_en) SELECT id, name_de, name_en FROM food")
    db.commit()
    hit = db.execute('SELECT name_de FROM food_fts WHERE food_fts MATCH ?', ('"hahnchen"*',)).fetchall()
    db.close()
    if not hit:
        raise SystemExit("sample FTS did not match hahnchen")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    off = OUT / "off_de.sqlite"
    generic = OUT / "generic.sqlite"
    if kind_of(off) != "full":
        write_off(off)
    if kind_of(generic) != "full":
        write_generic(generic)
    print(f"off {off.stat().st_size} bytes ({kind_of(off)})")
    print(f"generic {generic.stat().st_size} bytes ({kind_of(generic)})")


if __name__ == "__main__":
    main()
