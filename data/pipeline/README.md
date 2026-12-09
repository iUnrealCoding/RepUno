# Food database pipeline

RepUno ships two read-only SQLite databases. They are built here and published as assets on a GitHub Release tagged `fooddb-YYYYMMDD-<run>`. They are not committed.

| File | Contents |
| --- | --- |
| `off_de.sqlite` | Curated Open Food Facts products sold in Germany, one row per barcode, FTS5 on name and brand |
| `generic.sqlite` | BLS 4.0 in long format (`food`, `nutrient`, `food_nutrient`), plus kcal and macro columns for search |

Both databases have `db_meta.kind = full` and two FTS5 indexes: `food_fts` (`unicode61 remove_diacritics 2`, prefix 2 and 3) and `food_trigram` (`tokenize='trigram'`).

## Open Food Facts

`build_off_db.py` downloads or reads `food.parquet`, then creates the DuckDB tables the reference script expected:

- `de` — products whose `countries_tags` contain `en:germany`
- `dn` — unnested `nutriments`, one row per `(code, name)` using the per-100g value (`100g`, falling back to `value`)

Nutrient figures on the label are grams per 100 g. The script converts micros to mg or µg, derives kcal from kJ with `kJ / 4.184` when kcal is missing, and fills salt from sodium × 2.5 (and the reverse). Rows need a barcode of 8–14 digits, a name, kcal between 0 and 950, and at least one macro inside a plausibility window.

After that quality filter, `off_curation.json` keeps three groups and drops the rest:

1. **Sports nutrition**, kept even with few scans when the brand or the product name matches (ESN, More Nutrition, Myprotein, whey, creatine, protein bars, and the other entries in the file). Category-only supplement hits are capped by `sports_category_limit` and need at least `min_scans_category` scans.
2. **Staples** (meat, poultry, fish, eggs, dairy, quark, skyr, rice, pasta, potatoes, oats, bread, wraps, legumes, nuts, oils, frozen vegetables and fruit, ready meals), capped by `staple_limit`, most-scanned first, at least `min_scans_staple` scan.
3. **Everything else** only when it is scanned often enough (`min_scans_other`) and it sits in the top `popular_other_limit` by `unique_scans_n`, falling back to `popularity_key`.

Edit the JSON to change brands, keywords, Open Food Facts category tags, or the caps. The stats JSON reports how many rows each group kept. `--demo` checks the rules on a six-product fixture: an ESN whey, oats, a popular soda, an unscanned niche item, a bad barcode, and a product with no calories. Only the first three remain.

```bash
pip install -r data/pipeline/requirements.txt
python data/pipeline/fetch_sources.py
python data/pipeline/build_off_db.py \
  --parquet "https://huggingface.co/datasets/openfoodfacts/product-database/resolve/main/food.parquet?download=true" \
  --out data/out/off_de.sqlite
```

`--parquet` accepts a local file or an HTTPS URL. The GitHub workflow reads the parquet remotely so the runner does not store the 7.8 GB file. A local path still works.

`--demo` builds the same SQLite shape from a few synthetic products and does not download the parquet. `--limit N` keeps the first N rows after filtering, for a smoke run against the real file.

## BLS

`build_generic_db.py` reads the BLS workbook (value columns are `CODE Name [unit/100g]`; provenance columns are ignored). BLS component code `NA` is sodium; it must be read as text so pandas does not turn it into null. USDA is not loaded. BLS 4.0 is about 7,000 foods, with German and English names and cooked variants, which covers generic bodybuilding foods without a second English catalogue. FNDDS is not used.

```bash
python data/pipeline/build_generic_db.py --out data/out/generic.sqlite
```

If the BLS download page hides the zip behind a token, `fetch_sources.py` reads the token from the HTML. CC BY 4.0 allows keeping a copy at `data/sources/BLS_4_0_2025_DE.zip` when the scrape fails. Pass `--bls-zip` to point at it.

## GitHub Actions

`.github/workflows/build-food-db.yml` runs on `workflow_dispatch` and on the 1st of each month. It needs `contents: write`. The release assets are gzip and zstd copies plus the `.stats.json` files. Publishing the derived database is also how the ODbL share-alike obligation is met.

The iOS workflow refuses to archive until one of these releases exists.
