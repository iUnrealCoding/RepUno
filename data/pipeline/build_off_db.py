#!/usr/bin/env python3
"""Build the Germany-only Open Food Facts SQLite database.

Creates DuckDB tables `de` (German products) and `dn` (unnested nutriments)
from the Hugging Face parquet, then applies the plausibility filters from the
reference build. `--demo` skips the 7.8 GB download and runs the same SQL on
a handful of synthetic products.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sqlite3
import urllib.request
from pathlib import Path

import duckdb

CURATION_PATH = Path(__file__).resolve().parent / "off_curation.json"

ROOT = Path(__file__).resolve().parents[2]
PARQUET_URL = "https://huggingface.co/datasets/openfoodfacts/product-database/resolve/main/food.parquet"

MACRO = {
    "energy-kcal": "kcal",
    "energy-kj": "kj",
    "energy": "kj_en",
    "proteins": "protein_g",
    "carbohydrates": "carbs_g",
    "sugars": "sugars_g",
    "fat": "fat_g",
    "saturated-fat": "sat_fat_g",
    "fiber": "fiber_g",
    "salt": "salt_g",
    "sodium": "sodium_g",
    "alcohol": "alcohol_pct",
}
MICRO = {
    "vitamin-a": ("vit_a_ug", 1e6),
    "vitamin-d": ("vit_d_ug", 1e6),
    "vitamin-e": ("vit_e_mg", 1e3),
    "phylloquinone": ("vit_k_ug", 1e6),
    "vitamin-c": ("vit_c_mg", 1e3),
    "vitamin-b1": ("vit_b1_mg", 1e3),
    "vitamin-b2": ("vit_b2_mg", 1e3),
    "vitamin-pp": ("niacin_mg", 1e3),
    "vitamin-b6": ("vit_b6_mg", 1e3),
    "vitamin-b9": ("folate_ug", 1e6),
    "vitamin-b12": ("vit_b12_ug", 1e6),
    "pantothenic-acid": ("panto_mg", 1e3),
    "biotin": ("biotin_ug", 1e6),
    "calcium": ("calcium_mg", 1e3),
    "iron": ("iron_mg", 1e3),
    "magnesium": ("magnesium_mg", 1e3),
    "potassium": ("potassium_mg", 1e3),
    "zinc": ("zinc_mg", 1e3),
    "phosphorus": ("phosphorus_mg", 1e3),
    "manganese": ("manganese_mg", 1e3),
    "copper": ("copper_mg", 1e3),
    "selenium": ("selenium_ug", 1e6),
    "iodine": ("iodine_ug", 1e6),
    "chloride": ("chloride_mg", 1e3),
    "fluoride": ("fluoride_mg", 1e3),
    "chromium": ("chromium_ug", 1e6),
    "molybdenum": ("molybdenum_ug", 1e6),
    "cholesterol": ("cholesterol_mg", 1e3),
    "monounsaturated-fat": ("mufa_g", 1),
    "polyunsaturated-fat": ("pufa_g", 1),
    "trans-fat": ("trans_g", 1),
    "omega-3-fat": ("omega3_g", 1),
    "alpha-linolenic-acid": ("ala_g", 1),
    "eicosapentaenoic-acid": ("epa_g", 1),
    "docosahexaenoic-acid": ("dha_g", 1),
    "linoleic-acid": ("linoleic_g", 1),
    "starch": ("starch_g", 1),
    "polyols": ("polyols_g", 1),
    "added-sugars": ("added_sugars_g", 1),
    "caffeine": ("caffeine_mg", 1e3),
    "choline": ("choline_mg", 1e3),
    "water": ("water_g", 1),
}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", default=str(ROOT / "data" / "out" / "off_de.sqlite"))
    parser.add_argument("--parquet", default="")
    parser.add_argument("--demo", action="store_true")
    parser.add_argument("--curation", default=str(CURATION_PATH))
    parser.add_argument("--limit", type=int, default=0, help="Keep at most this many final rows after curation (0 = all).")
    args = parser.parse_args()
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    work = ROOT / "data" / "raw" / "off"
    work.mkdir(parents=True, exist_ok=True)
    con = duckdb.connect(str(work / "work.duckdb"))
    # GitHub-hosted runners have about 7 GB of RAM and a small disk.
    # Keep DuckDB's cache modest and spill to the temp directory.
    con.execute("PRAGMA threads=2")
    con.execute("PRAGMA memory_limit='2GB'")
    con.execute(f"PRAGMA temp_directory='{(work / 'tmp').as_posix()}'")
    con.execute("SET preserve_insertion_order=false")
    (work / "tmp").mkdir(exist_ok=True)
    curation = json.loads(Path(args.curation).read_text(encoding="utf-8"))
    if args.demo:
        seed_demo(con)
    else:
        parquet = args.parquet or download_parquet(work / "food.parquet")
        load_parquet(con, parquet)
    build(con, out, args.limit, curation, demo=args.demo)


def download_parquet(dest: Path) -> str:
    if dest.exists() and dest.stat().st_size > 1_000_000_000:
        return str(dest)
    print(f"downloading {PARQUET_URL}")
    urllib.request.urlretrieve(PARQUET_URL, dest)
    return str(dest)


def load_parquet(con: duckdb.DuckDBPyConnection, parquet: str) -> None:
    quoted = parquet.replace("'", "''")
    if parquet.startswith("http://") or parquet.startswith("https://"):
        con.execute("INSTALL httpfs")
        con.execute("LOAD httpfs")
        print("reading parquet remotely (column projection, no local copy of the full file)")
    types = {row[0]: row[1] for row in con.execute(f"DESCRIBE SELECT * FROM read_parquet('{quoted}')").fetchall()}
    columns = set(types)
    print("parquet columns", len(columns))
    name_expr = "product_name" if "product_name" in columns else "NULL"
    if "categories_tags" not in columns:
        categories_expr = "CAST([] AS VARCHAR[])"
    elif "[]" in types["categories_tags"]:
        categories_expr = "categories_tags"
    else:
        categories_expr = "string_split(COALESCE(categories_tags, ''), ',')"
    extra = []
    for column, alias, cast in (
        ("brands", "brands", "VARCHAR"),
        ("quantity", "quantity", "VARCHAR"),
        ("serving_size", "serving_size", "VARCHAR"),
        ("serving_quantity", "serving_quantity", "VARCHAR"),
        ("product_quantity", "product_quantity", "VARCHAR"),
        ("popularity_key", "popularity_key", "DOUBLE"),
        ("unique_scans_n", "unique_scans_n", "DOUBLE"),
        ("completeness", "completeness", "DOUBLE"),
        ("last_modified_t", "last_modified_t", "BIGINT"),
    ):
        if column in columns:
            extra.append(f"TRY_CAST({column} AS {cast}) AS {alias}" if cast != "VARCHAR" else f"{column} AS {alias}")
        elif alias not in {item.split(" AS ")[-1] for item in extra}:
            extra.append(f"NULL AS {alias}")
    # unique_scans_n is only a fallback sort key.
    if "popularity_key" not in columns and "unique_scans_n" in columns:
        pass
    select_extra = ", ".join(dict.fromkeys(extra))
    nutriments_expr = "nutriments" if "nutriments" in columns else "CAST(NULL AS VARCHAR)"
    # One scan, only the columns we keep. Germany is a small slice of the file.
    con.execute(
        f"""
        CREATE OR REPLACE TABLE staging AS
        SELECT code,
          {name_expr} AS product_name,
          {categories_expr} AS categories_tags,
          {select_extra},
          {nutriments_expr} AS nutriments
        FROM read_parquet('{quoted}')
        WHERE list_contains(countries_tags, 'en:germany')
        """
    )
    con.execute("CREATE OR REPLACE TABLE de AS SELECT * EXCLUDE (nutriments) FROM staging")
    # Nutriment struct field "100g" is the per-100g figure. `value` is the fallback.
    con.execute(
        """
        CREATE OR REPLACE TABLE dn AS
        SELECT code, u.name AS name, COALESCE(u."100g", u.value) AS v
        FROM staging, UNNEST(nutriments) AS u
        WHERE u.name IS NOT NULL
        """
    )
    con.execute("DROP TABLE staging")


def seed_demo(con: duckdb.DuckDBPyConnection) -> None:
    con.execute(
        """
        CREATE OR REPLACE TABLE de (
          code VARCHAR, product_name STRUCT(lang VARCHAR, text VARCHAR)[],
          categories_tags VARCHAR[],
          brands VARCHAR, quantity VARCHAR, serving_size VARCHAR, serving_quantity VARCHAR,
          product_quantity VARCHAR, popularity_key DOUBLE, unique_scans_n DOUBLE,
          completeness DOUBLE, last_modified_t BIGINT
        )
        """
    )
    con.execute(
        """
        INSERT INTO de VALUES
        ('4000000000101', [{'lang':'de','text':'ESN Impact Whey Protein'}],
         ['en:dietary-supplements', 'en:proteins'], 'ESN', '1000 g', '30 g', '30', '1000', NULL, 0, 0.9, 1),
        ('4000000000102', [{'lang':'de','text':'Haferflocken zart'}, {'lang':'en','text':'Rolled oats'}],
         ['en:breakfast-cereals'], 'REWE', '500 g', '40 g', '40', '500', NULL, 40, 0.8, 1),
        ('4000000000103', [{'lang':'de','text':'Coca-Cola'}, {'lang':'en','text':'Coca-Cola'}],
         ['en:sodas', 'en:beverages'], 'Coca-Cola', '1 l', '100 ml', '100', '1000', NULL, 800, 0.7, 1),
        ('4000000000104', [{'lang':'de','text':'Räucherstäbchen'}],
         ['en:misc'], 'Niche', '10 g', NULL, NULL, '10', NULL, 1, 0.2, 1),
        ('123', [{'lang':'de','text':'Bad barcode'}], ['en:meats'], 'X', NULL, NULL, NULL, NULL, NULL, 9, NULL, 1),
        ('4012345678901', [{'lang':'de','text':''}, {'lang':'en','text':'No kcal'}], ['en:meats'], 'X', NULL, NULL, NULL, NULL, NULL, 9, NULL, 1)
        """
    )
    con.execute("CREATE OR REPLACE TABLE dn (code VARCHAR, name VARCHAR, v DOUBLE)")
    con.execute(
        """
        INSERT INTO dn VALUES
        ('4000000000101', 'energy-kcal', 380),
        ('4000000000101', 'proteins', 75),
        ('4000000000101', 'carbohydrates', 8),
        ('4000000000101', 'fat', 4),
        ('4000000000102', 'energy-kcal', 372),
        ('4000000000102', 'proteins', 13.5),
        ('4000000000102', 'carbohydrates', 58),
        ('4000000000102', 'fat', 7),
        ('4000000000103', 'energy-kcal', 42),
        ('4000000000103', 'carbohydrates', 10.6),
        ('4000000000104', 'energy-kcal', 10),
        ('4000000000104', 'carbohydrates', 2),
        ('4012345678901', 'proteins', 1)
        """
    )


def scalar(con: duckdb.DuckDBPyConnection, sql: str):
    return con.execute(sql).fetchone()[0]


def phrase_regex(phrases: list[str]) -> str:
    parts = [re.escape(phrase.strip().lower()).replace(r"\ ", r"\s+") for phrase in phrases if phrase.strip()]
    if not parts:
        return r"(?!)"
    return r"(?i)(?:^|[^0-9a-zäöüß])(?:" + "|".join(parts) + r")(?:[^0-9a-zäöüß]|$)"


def curate(con: duckdb.DuckDBPyConnection, curation: dict, stats: dict) -> None:
    def fill(table: str, values: list[str]) -> None:
        con.execute(f"CREATE OR REPLACE TABLE {table} (value VARCHAR)")
        con.executemany(f"INSERT INTO {table} VALUES (?)", [(value,) for value in values])

    fill("cfg_sports_cat", curation["sports_categories"])
    fill("cfg_staple_cat", curation["staple_categories"])
    con.execute("CREATE OR REPLACE TABLE cfg_pattern (kind VARCHAR PRIMARY KEY, pattern VARCHAR)")
    con.executemany(
        "INSERT INTO cfg_pattern VALUES (?, ?)",
        [
            ("sports_brand", phrase_regex(curation["sports_brands"])),
            ("sports_name", phrase_regex(curation["sports_keywords"])),
            ("staple_name", phrase_regex(curation["staple_keywords"])),
        ],
    )
    con.execute(
        """
        CREATE OR REPLACE TABLE classified AS
        SELECT q.*,
          (
            regexp_matches(q.brands_fold, (SELECT pattern FROM cfg_pattern WHERE kind = 'sports_brand'))
            OR regexp_matches(lower(coalesce(q.name, '')), (SELECT pattern FROM cfg_pattern WHERE kind = 'sports_name'))
          ) AS sports_explicit,
          (
            q.categories_tags IS NOT NULL AND EXISTS (
              SELECT 1 FROM cfg_sports_cat c WHERE list_contains(q.categories_tags, c.value)
            )
          ) AS sports_category,
          (
            regexp_matches(lower(coalesce(q.name, '')), (SELECT pattern FROM cfg_pattern WHERE kind = 'staple_name'))
            OR (
              q.categories_tags IS NOT NULL AND EXISTS (
                SELECT 1 FROM cfg_staple_cat c WHERE list_contains(q.categories_tags, c.value)
              )
            )
          ) AS staple
        FROM quality q
        """
    )
    sports_limit = int(curation["sports_category_limit"])
    staple_limit = int(curation["staple_limit"])
    other_limit = int(curation["popular_other_limit"])
    min_staple = float(curation["min_scans_staple"])
    min_cat = float(curation["min_scans_category"])
    min_other = float(curation["min_scans_other"])
    con.execute(
        f"""
        CREATE OR REPLACE TABLE curated AS
        SELECT * EXCLUDE (sports_explicit, sports_category, staple, brands_fold, categories_tags)
        FROM (
          SELECT *, 1 AS curation_tier FROM classified WHERE sports_explicit
          UNION ALL
          SELECT * FROM (
            SELECT *, 2 AS curation_tier FROM classified
            WHERE NOT sports_explicit AND sports_category AND scans >= {min_cat}
            QUALIFY row_number() OVER (ORDER BY scans DESC, code) <= {sports_limit}
          )
          UNION ALL
          SELECT * FROM (
            SELECT *, 3 AS curation_tier FROM classified
            WHERE NOT sports_explicit AND NOT sports_category AND staple AND scans >= {min_staple}
            QUALIFY row_number() OVER (ORDER BY scans DESC, code) <= {staple_limit}
          )
          UNION ALL
          SELECT * FROM (
            SELECT *, 4 AS curation_tier FROM classified
            WHERE NOT sports_explicit AND NOT sports_category AND NOT staple AND scans >= {min_other}
            QUALIFY row_number() OVER (ORDER BY scans DESC, code) <= {other_limit}
          )
        )
        """
    )
    for tier, key in (
        (1, "rows_sports_brand_or_keyword"),
        (2, "rows_sports_category"),
        (3, "rows_staples"),
        (4, "rows_popular_other"),
    ):
        stats[key] = scalar(con, f"SELECT count(*) FROM curated WHERE curation_tier = {tier}")
    stats["curation_caps"] = {
        "sports_category_limit": sports_limit,
        "staple_limit": staple_limit,
        "popular_other_limit": other_limit,
        "min_scans_staple": min_staple,
        "min_scans_category": min_cat,
        "min_scans_other": min_other,
    }


def build(con: duckdb.DuckDBPyConnection, out: Path, limit: int, curation: dict, demo: bool = False) -> None:
    pieces = []
    for name, column in MACRO.items():
        pieces.append(f"(max(v) FILTER (WHERE name = '{name}')) AS {column}")
    for name, (column, factor) in MICRO.items():
        pieces.append(f"(max(v) FILTER (WHERE name = '{name}')) * {factor} AS {column}")
    con.execute(f"CREATE OR REPLACE TABLE nut AS SELECT code, {', '.join(pieces)} FROM dn WHERE v IS NOT NULL GROUP BY code")
    # popularity_key may be absent on the demo table's older shape; both paths create it.
    con.execute(
        """
        CREATE OR REPLACE TABLE base AS
        SELECT code,
          COALESCE(
            list_filter(product_name, lambda x: x.lang = 'de' AND x.text <> '')[1].text,
            list_filter(product_name, lambda x: x.lang = 'main' AND x.text <> '')[1].text,
            list_filter(product_name, lambda x: x.text <> '')[1].text
          ) AS name,
          NULLIF(trim(split_part(brands, ',', 1)), '') AS brand,
          lower(coalesce(brands, '')) AS brands_fold,
          categories_tags,
          COALESCE(unique_scans_n, popularity_key, 0) AS scans,
          NULLIF(trim(quantity), '') AS quantity,
          NULLIF(trim(serving_size), '') AS serving_size,
          TRY_CAST(serving_quantity AS DOUBLE) AS serving_g,
          TRY_CAST(product_quantity AS DOUBLE) AS product_g,
          COALESCE(popularity_key, unique_scans_n, completeness) AS popularity_key,
          last_modified_t
        FROM de
        """
    )
    con.execute("CREATE OR REPLACE TABLE joined AS SELECT b.*, n.* EXCLUDE (code) FROM base b JOIN nut n USING (code)")
    stats = {"de_products_total": scalar(con, "SELECT count(*) FROM de")}
    con.execute(
        """
        CREATE OR REPLACE TABLE clean AS
        SELECT *,
          COALESCE(kcal, kj / 4.184, kj_en / 4.184) AS kcal_n,
          COALESCE(salt_g, sodium_g * 2.5) AS salt_n,
          COALESCE(sodium_g, salt_g / 2.5) AS sodium_n
        FROM joined
        """
    )
    valid = """
      code ~ '^[0-9]{8,14}$' AND name IS NOT NULL AND length(trim(name)) > 0
      AND kcal_n IS NOT NULL AND kcal_n BETWEEN 0 AND 950
      AND (protein_g IS NOT NULL OR fat_g IS NOT NULL OR carbs_g IS NOT NULL)
      AND coalesce(protein_g, 0) BETWEEN 0 AND 100
      AND coalesce(fat_g, 0) BETWEEN 0 AND 100
      AND coalesce(carbs_g, 0) BETWEEN 0 AND 100
      AND coalesce(protein_g, 0) + coalesce(fat_g, 0) + coalesce(carbs_g, 0) <= 105
      AND coalesce(sugars_g, 0) <= 100 AND coalesce(sat_fat_g, 0) <= 100
      AND coalesce(fiber_g, 0) <= 100 AND coalesce(salt_n, 0) <= 100
    """
    con.execute(f"CREATE OR REPLACE TABLE quality AS SELECT * FROM clean WHERE {valid}")
    stats["rows_quality"] = scalar(con, "SELECT count(*) FROM quality")
    curate(con, curation, stats)
    limit_sql = f"LIMIT {int(limit)}" if limit else ""
    con.execute(
        f"""
        CREATE OR REPLACE TABLE final AS
        SELECT * FROM curated
        ORDER BY scans DESC NULLS LAST, code
        {limit_sql}
        """
    )
    stats["rows_final"] = scalar(con, "SELECT count(*) FROM final")
    if demo:
        codes = {row[0] for row in con.execute("SELECT code FROM final").fetchall()}
        expected = {"4000000000101", "4000000000102", "4000000000103"}
        if codes != expected:
            raise SystemExit(f"demo curation kept {sorted(codes)}, expected {sorted(expected)}")
    sel_cols = [
        "code", "name", "brand", "quantity", "serving_size", "serving_g", "kcal_n",
        "protein_g", "carbs_g", "sugars_g", "fat_g", "sat_fat_g", "fiber_g", "salt_n", "sodium_n",
    ] + [column for column, _factor in MICRO.values()] + ["alcohol_pct"]
    names = [
        "kcal" if column == "kcal_n" else "salt_g" if column == "salt_n" else "sodium_g" if column == "sodium_n" else column
        for column in sel_cols
    ]
    if out.exists():
        out.unlink()
    db = sqlite3.connect(out)
    db.execute("PRAGMA page_size=4096")
    db.execute("PRAGMA journal_mode=OFF")
    typed = []
    text_cols = {"code", "name", "brand", "quantity", "serving_size"}
    for name, column in zip(names, sel_cols):
        typed.append(f"{name} {'TEXT NOT NULL' if column in ('code', 'name') else 'TEXT' if column in text_cols else 'REAL'}")
    db.execute(f"CREATE TABLE food (id INTEGER PRIMARY KEY, {', '.join(typed)})")
    rows = con.execute(f"SELECT {', '.join(sel_cols)} FROM final").fetchall()

    def conv(row):
        out_row = []
        for column, value in zip(sel_cols, row):
            if column in text_cols:
                out_row.append(value)
            else:
                out_row.append(round_sig(value))
        return out_row

    db.executemany(
        f"INSERT INTO food ({', '.join(names)}) VALUES ({', '.join('?' * len(names))})",
        [conv(row) for row in rows],
    )
    db.execute("CREATE UNIQUE INDEX food_code ON food(code)")
    db.execute(
        """CREATE VIRTUAL TABLE food_fts USING fts5(
             name, brand, content='food', content_rowid='id',
             tokenize='unicode61 remove_diacritics 2', prefix='2 3')"""
    )
    db.execute("INSERT INTO food_fts(rowid, name, brand) SELECT id, name, brand FROM food")
    db.execute("INSERT INTO food_fts(food_fts) VALUES('optimize')")
    try:
        db.execute(
            """CREATE VIRTUAL TABLE food_trigram USING fts5(
                 name, brand, content='food', content_rowid='id', tokenize='trigram')"""
        )
        db.execute("INSERT INTO food_trigram(rowid, name, brand) SELECT id, name, brand FROM food")
        stats["trigram"] = True
    except sqlite3.OperationalError as exc:
        stats["trigram"] = False
        stats["trigram_error"] = str(exc)
    db.execute("CREATE TABLE db_meta (key TEXT PRIMARY KEY, value TEXT)")
    db.execute("INSERT INTO db_meta VALUES ('kind', 'full'), ('source', 'open-food-facts-de')")
    db.execute("INSERT INTO db_meta VALUES ('foods', ?)", (str(stats["rows_final"]),))
    db.commit()
    db.execute("VACUUM")
    db.close()
    stats["sqlite_bytes"] = out.stat().st_size
    out.with_suffix(".stats.json").write_text(json.dumps(stats, indent=1), encoding="utf-8")
    print(json.dumps(stats, indent=1))


def round_sig(value):
    if value is None:
        return None
    if value == 0:
        return 0
    return float(f"{value:.3g}") if abs(value) < 1000 else round(value)


if __name__ == "__main__":
    os.environ.setdefault("PYTHONUNBUFFERED", "1")
    main()
