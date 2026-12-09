# RepUno

Offline calorie and full-nutrition tracker for iPhone. No account, no sign-in. The log stays in a SQLite file on the phone. Expo SDK 58, TypeScript, Expo Router.

v1 is logging only: goals, today (calorie ring and three macro rings), search across packaged products, generic foods, and your own foods, barcode lookup, raw/cooked variants, quick add, and a daily nutrient screen against DGE/ÖGE reference values. Recipes, weight charts, water, backups, workouts, and HealthKit are out of scope.

## Run it

```bash
npm install
python3 scripts/ensure_sample_food_db.py
npx expo start
```

Open the project in Expo Go. The starter database (a handful of foods, including raw and cooked chicken breast) is bundled so the app runs before a full database release exists. Settings → Food database downloads the full set once over Wi-Fi from the latest `fooddb-*` GitHub Release, then the app stays offline.

Search folds German umlauts (`Hähnchen`, `haehnchen`, `hähnchen`) and uses an FTS5 trigram index for substring typos.

## Targets

Mifflin–St Jeor BMR, times an activity factor (1.2–1.9). Cut is −500 kcal with a floor of 1,200 kcal (female) or 1,500 kcal (male). Bulk is +300 kcal. Maintain is unchanged. Protein defaults to 2 g/kg, fat to 25% of target calories, carbohydrate is the rest. Every target stays editable in Settings.

## Install an unsigned IPA

There is no paid Apple Developer account. Two workflows, in this order:

1. **Build food databases** (`.github/workflows/build-food-db.yml`). Actions → Build food databases → Run workflow. It downloads Open Food Facts and BLS, builds the SQLite files, and publishes gzip/zstd assets on a release tagged `fooddb-YYYYMMDD-<run>`. Open Food Facts is curated for bodybuilding in Germany (sports nutrition, supermarket staples, and popular barcodes), not the full German catalogue. This also publishes the derived database, which the ODbL asks for.
2. **Unsigned iOS IPA** (`.github/workflows/ios-ipa.yml`). It runs on every push to `main`, or on demand. It downloads those release assets into the app, runs `expo prebuild`, `pod install`, and `xcodebuild archive` with `CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY=""`, then zips `Payload/RepUno.app` into `RepUno-unsigned.ipa`. The file is both a workflow artifact and a release tagged `ipa-<run>`.

On Windows, install that IPA with Sideloadly or AltStore and a free Apple ID. The signature lasts about 7 days. The app does not use push notifications. Bundle id: `com.iunrealcoding.repuno`.

## Data credits

- Contains data from Open Food Facts (openfoodfacts.org), available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/); individual contents under the [Database Contents License](https://opendatacommons.org/licenses/dbcl/1-0/).
- BLS 4.0 – Bundeslebensmittelschlüssel, Max Rubner-Institut, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), DOI [10.25826/Data20251217-134202-0](https://doi.org/10.25826/Data20251217-134202-0). Data was modified (filtered and restructured).
- Generic foods are BLS 4.0 only. USDA FoodData Central is not bundled: it mostly repeats those staples in English. Anything still missing is a custom food, saved on the phone.
- Reference bars use DGE/ÖGE reference values (Referenzwerte für die Nährstoffzufuhr, 2nd edition, 8th updated issue, 2024). No open licence for those values was confirmed. Fine for personal sideloaded use; ask DGE before any public release.

Data may contain errors. This is not medical advice.

The same text is on the About screen. Pipeline notes, including how `de` and `dn` are created from the parquet, are in [`data/pipeline/README.md`](data/pipeline/README.md).

## Layout

- `app/` — Expo Router screens
- `src/db` — user log and the read-only food databases
- `src/features` — targets, nutrients, search, copy
- `src/ui` — tokens and the ring
- `data/pipeline` — database builds

```bash
npm test
npx tsc --noEmit
npx expo export --platform ios
```

## Tests

Jest covers the TDEE and macro calculator, daily nutrient totals (including incomplete and low-confidence flags), unit conversion, and search folding.
