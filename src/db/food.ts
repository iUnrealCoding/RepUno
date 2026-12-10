import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';
import { Directory, DownloadTask, File, Paths } from 'expo-file-system';
import {
  defaultDatabaseDirectory,
  deleteDatabaseAsync,
  importDatabaseFromAssetAsync,
  openDatabaseAsync,
  type SQLiteDatabase,
} from 'expo-sqlite';
import { gunzip } from 'fflate';

import { samePreparedFood } from '../features/food/prep';
import type { Lang } from '../features/i18n/strings';
import { nutrientsFromOff, rowsToNutrients } from '../features/nutrition/map-food';
import { foldSearch, ftsPrefixQuery, trigramQuery } from '../features/search/normalize';
import { FOOD_MANIFEST_URL, checksumMatches, parseFoodManifest, type FoodDbManifest } from '../features/remote/food-manifest';
import { bundledFoodBuild } from './bundled-build';
import { isNewerFoodBuild, shouldReplaceFoodDatabase } from './food-version';
import { GENERIC_DATABASE, OFF_DATABASE } from './names';
import { findCustomByBarcode, listCustomFoods } from './user';
import type { CatalogSource, FoodDetail, FoodHit } from './types';

const OFF_DB = OFF_DATABASE;
const GENERIC_DB = GENERIC_DATABASE;
const REPO = 'iUnrealCoding/RepUno';

// Metro only exposes a binary asset's module id through require().
// eslint-disable-next-line @typescript-eslint/no-require-imports
const offAsset = require('../../assets/food/off_de.sqlite') as number;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const genericAsset = require('../../assets/food/generic.sqlite') as number;

let offPromise: Promise<SQLiteDatabase | null> | null = null;
let genericPromise: Promise<SQLiteDatabase | null> | null = null;

export type DatabaseKind = 'full' | 'sample' | 'missing';

export function resetFoodDatabases(): void {
  offPromise = null;
  genericPromise = null;
}

export async function prepareFoodDatabases(): Promise<DatabaseKind> {
  if (Platform.OS === 'web') return 'sample';
  const off = await offDatabase();
  const generic = await genericDatabase();
  if (!off || !generic) return 'missing';
  const kinds = await Promise.all([readKind(off), readKind(generic)]);
  if (kinds.every((kind) => kind === 'full')) return 'full';
  if (kinds.some((kind) => kind == null)) return 'missing';
  return 'sample';
}

const DEMO_FOODS: FoodHit[] = [
  { source: 'custom', ref: 'oats', name: 'Oats', brand: null, kcalPer100: 370, proteinPer100: 13, carbsPer100: 60, fatPer100: 7, servingG: 40 },
  { source: 'custom', ref: 'chicken', name: 'Chicken breast', brand: null, kcalPer100: 110, proteinPer100: 23, carbsPer100: 0, fatPer100: 2, servingG: 150 },
  { source: 'custom', ref: 'rice', name: 'Cooked rice', brand: null, kcalPer100: 130, proteinPer100: 2.5, carbsPer100: 28, fatPer100: 0.3, servingG: 180 },
  { source: 'custom', ref: 'yogurt', name: 'Greek yogurt', brand: null, kcalPer100: 97, proteinPer100: 9, carbsPer100: 4, fatPer100: 5, servingG: 170 },
];

export async function searchFoods(query: string, lang: Lang): Promise<FoodHit[]> {
  if (Platform.OS === 'web') {
    const needle = query.trim().toLowerCase();
    return DEMO_FOODS.filter((food) => !needle || food.name.toLowerCase().includes(needle));
  }
  const trimmed = query.trim();
  const custom = await searchCustom(trimmed, lang);
  if (!trimmed) return custom;
  const [off, generic] = await Promise.all([searchOff(trimmed), searchGeneric(trimmed, lang)]);
  const seen = new Set<string>();
  const hits: FoodHit[] = [];
  for (const hit of [...custom, ...off, ...generic]) {
    const key = `${hit.source}:${hit.ref}`;
    if (seen.has(key)) continue;
    seen.add(key);
    hits.push(hit);
  }
  return hits.slice(0, 40);
}

export async function loadFood(source: CatalogSource, ref: string, lang: Lang): Promise<FoodDetail | null> {
  if (Platform.OS === 'web') {
    const hit = DEMO_FOODS.find((food) => food.ref === ref) ?? DEMO_FOODS[0];
    return { ...hit, per100: { kcal: hit.kcalPer100 ?? 0, protein_g: hit.proteinPer100 ?? 0, carbs_g: hit.carbsPer100 ?? 0, fat_g: hit.fatPer100 ?? 0 }, quantity: null };
  }
  if (source === 'custom') {
    const foods = await listCustomFoods();
    const food = foods.find((item) => String(item.id) === ref);
    if (!food) return null;
    return {
      source: 'custom',
      ref,
      name: food.name,
      brand: food.brand,
      kcalPer100: food.per100.kcal ?? null,
      proteinPer100: food.per100.protein_g ?? null,
      carbsPer100: food.per100.carbs_g ?? null,
      fatPer100: food.per100.fat_g ?? null,
      servingG: food.servingG,
      quantity: null,
      per100: food.per100,
    };
  }
  if (source === 'off') {
    const db = await offDatabase();
    if (!db) return null;
    const row = await db.getFirstAsync<Record<string, unknown>>('SELECT * FROM food WHERE code = ?', ref);
    return row ? detailFromOff(row) : null;
  }
  const db = await genericDatabase();
  if (!db) return null;
  const parsed = splitRef(ref);
  if (!parsed) return null;
  const row = await db.getFirstAsync<Record<string, unknown>>(
    'SELECT * FROM food WHERE src = ? AND src_id = ?',
    parsed.src,
    parsed.srcId,
  );
  if (!row) return null;
  return detailFromGeneric(db, row, lang);
}

export async function relatedFoods(detail: FoodDetail, lang: Lang): Promise<FoodDetail[]> {
  if (detail.source !== 'bls' && detail.source !== 'usda') return [];
  const db = await genericDatabase();
  const parsed = splitRef(detail.ref);
  if (!db || !parsed) return [];
  const stem = detail.name.slice(0, 18).replace(/[%_]/g, '');
  if (stem.trim().length < 4) return [];
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM food WHERE src = ? AND (name_de LIKE ? OR name_en LIKE ?) LIMIT 40`,
    parsed.src,
    `%${stem}%`,
    `%${stem}%`,
  );
  const family: FoodDetail[] = [];
  for (const row of rows) {
    const name = pickName(lang, text(row.name_de), text(row.name_en));
    if (!samePreparedFood(name, detail.name) && row.id !== undefined) continue;
    if (!samePreparedFood(name, detail.name)) continue;
    family.push(await detailFromGeneric(db, row, lang));
  }
  return family;
}

export async function lookupBarcode(code: string, lang: Lang): Promise<FoodDetail | null> {
  const codes = barcodeVariants(code);
  const custom = await findCustomByBarcode(codes[0] ?? code);
  if (custom) {
    return loadFood('custom', String(custom.id), lang);
  }
  for (const candidate of codes) {
    const extra = await findCustomByBarcode(candidate);
    if (extra) return loadFood('custom', String(extra.id), lang);
  }
  const db = await offDatabase();
  if (!db) return null;
  for (const candidate of codes) {
    const row = await db.getFirstAsync<Record<string, unknown>>('SELECT * FROM food WHERE code = ?', candidate);
    if (row) return detailFromOff(row);
  }
  return null;
}

type FoodRelease = {
  tag_name?: string;
  assets?: { name?: string; browser_download_url?: string }[];
};

export async function downloadFoodDatabases(
  onProgress: (label: 'downloading' | 'unpacking', fraction: number) => void,
  options?: { onlyIfNewer?: boolean },
): Promise<boolean> {
  const release = await latestFoodRelease();
  const tag = release.tag_name ?? '';
  const manifest = await resolveFoodManifest(release);
  if (!manifest) {
    if (options?.onlyIfNewer) return false;
    throw new Error('No checksum manifest for this food database.');
  }
  if (options?.onlyIfNewer) {
    const builds = await installedFoodBuilds();
    const newer = builds.some((build) => isNewerFoodBuild(manifest.tag, build));
    if (!newer) return false;
  }

  const offGz = await downloadGzip(manifest.off.url, 'off_de.sqlite.gz', (fraction) => onProgress('downloading', fraction / 2));
  await assertChecksum(offGz, manifest.off.sha256, 'off_de');
  const genericGz = await downloadGzip(manifest.generic.url, 'generic.sqlite.gz', (fraction) =>
    onProgress('downloading', 0.5 + fraction / 2),
  );
  await assertChecksum(genericGz, manifest.generic.sha256, 'generic');
  onProgress('unpacking', 1);
  const offBytes = await inflate(offGz);
  const genericBytes = await inflate(genericGz);
  await replaceDatabase(OFF_DB, offBytes);
  await replaceDatabase(GENERIC_DB, genericBytes);
  await stampBuild(OFF_DB, tag);
  await stampBuild(GENERIC_DB, tag);
  resetFoodDatabases();
  const kind = await prepareFoodDatabases();
  if (kind !== 'full') throw new Error('Downloaded databases did not open as a full set.');
  return true;
}

export async function installedFoodBuilds(): Promise<(string | null)[]> {
  const [off, generic] = await Promise.all([offDatabase(), genericDatabase()]);
  return [off ? await readMeta(off, 'build') : null, generic ? await readMeta(generic, 'build') : null];
}

async function latestFoodRelease(): Promise<FoodRelease> {
  const response = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=20`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'RepUno',
    },
  });
  if (!response.ok) throw new Error(`GitHub releases returned ${response.status}`);
  const releases = (await response.json()) as FoodRelease[];
  const release = releases.find((item) => item.tag_name?.startsWith('fooddb-'));
  if (!release?.tag_name) throw new Error('No fooddb release yet.');
  return release;
}

async function resolveFoodManifest(release: FoodRelease): Promise<FoodDbManifest | null> {
  const tag = release.tag_name ?? '';
  const asset = release.assets?.find((item) => item.name === 'food-db.json');
  if (asset?.browser_download_url) {
    const parsed = await fetchManifest(asset.browser_download_url, tag);
    if (parsed) return parsed;
  }
  return fetchManifest(FOOD_MANIFEST_URL, tag);
}

async function fetchManifest(url: string, tag: string): Promise<FoodDbManifest | null> {
  try {
    const response = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': 'RepUno' } });
    if (!response.ok) return null;
    return parseFoodManifest(await response.json(), tag);
  } catch {
    return null;
  }
}

async function assertChecksum(bytes: Uint8Array, expected: string, name: string): Promise<void> {
  const digest = await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, Uint8Array.from(bytes));
  const actual = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  if (!checksumMatches(actual, expected)) throw new Error(`${name} checksum did not match.`);
}

async function stampBuild(name: string, tag: string): Promise<void> {
  const db = await openDatabaseAsync(name);
  await db.runAsync(
    "INSERT INTO db_meta (key, value) VALUES ('build', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    tag,
  );
  await db.closeAsync();
}

async function offDatabase(): Promise<SQLiteDatabase | null> {
  offPromise ??= openFood(OFF_DB, offAsset);
  return offPromise;
}

async function genericDatabase(): Promise<SQLiteDatabase | null> {
  genericPromise ??= openFood(GENERIC_DB, genericAsset);
  return genericPromise;
}

async function openFood(name: string, asset: number): Promise<SQLiteDatabase | null> {
  let existing: SQLiteDatabase | null = null;
  let kind: DatabaseKind | null = null;
  let build: string | null = null;
  try {
    existing = await openDatabaseAsync(name);
    kind = await readKind(existing);
    build = await readMeta(existing, 'build');
  } catch {
    existing = null;
  }
  if (existing && !shouldReplaceFoodDatabase({ kind, build }, bundledFoodBuild)) {
    await existing.execAsync('PRAGMA query_only = ON');
    return existing;
  }
  if (existing) await existing.closeAsync();
  try {
    await deleteDatabaseAsync(name);
  } catch {
    // Nothing to replace.
  }
  await importDatabaseFromAssetAsync(name, { assetId: asset, forceOverwrite: true });
  const db = await openDatabaseAsync(name);
  await db.execAsync('PRAGMA query_only = ON');
  return db;
}

async function readKind(db: SQLiteDatabase): Promise<DatabaseKind | null> {
  const value = await readMeta(db, 'kind');
  if (value === 'full' || value === 'sample') return value;
  return null;
}

async function readMeta(db: SQLiteDatabase, key: string): Promise<string | null> {
  try {
    const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM db_meta WHERE key = ?', key);
    return row?.value ?? null;
  } catch {
    return null;
  }
}

async function searchCustom(query: string, _lang: Lang): Promise<FoodHit[]> {
  const foods = await listCustomFoods();
  const needle = foldSearch(query);
  return foods
    .filter((food) => !needle || foldSearch(`${food.name} ${food.brand ?? ''}`).includes(needle))
    .map((food) => ({
      source: 'custom' as const,
      ref: String(food.id),
      name: food.name,
      brand: food.brand,
      kcalPer100: food.per100.kcal ?? null,
      proteinPer100: food.per100.protein_g ?? null,
      carbsPer100: food.per100.carbs_g ?? null,
      fatPer100: food.per100.fat_g ?? null,
      servingG: food.servingG,
    }));
}

async function searchOff(query: string): Promise<FoodHit[]> {
  const db = await offDatabase();
  if (!db) return [];
  const rows = await searchTable(db, query);
  return rows.map(hitFromOff);
}

async function searchGeneric(query: string, lang: Lang): Promise<FoodHit[]> {
  const db = await genericDatabase();
  if (!db) return [];
  const rows = await searchTable(db, query);
  return rows.map((row) => hitFromGeneric(row, lang));
}

async function searchTable(db: SQLiteDatabase, query: string): Promise<Record<string, unknown>[]> {
  const prefix = ftsPrefixQuery(query);
  const primary = prefix ? await matchFts(db, 'food_fts', prefix) : [];
  if (primary.length >= 8) return primary;
  const tri = trigramQuery(query);
  const extra = tri ? await matchFts(db, 'food_trigram', tri) : [];
  const seen = new Set(primary.map((row) => String(row.id)));
  return [...primary, ...extra.filter((row) => !seen.has(String(row.id)))];
}

async function matchFts(db: SQLiteDatabase, table: string, match: string): Promise<Record<string, unknown>[]> {
  const exists = await db.getFirstAsync<{ n: number }>(
    "SELECT COUNT(*) AS n FROM sqlite_master WHERE name = ?",
    table,
  );
  if ((exists?.n ?? 0) === 0) return [];
  try {
    return await db.getAllAsync<Record<string, unknown>>(
      `SELECT f.* FROM ${table} JOIN food f ON f.id = ${table}.rowid WHERE ${table} MATCH ? LIMIT 20`,
      match,
    );
  } catch {
    return [];
  }
}

function hitFromOff(row: Record<string, unknown>): FoodHit {
  return {
    source: 'off',
    ref: text(row.code) ?? '',
    name: text(row.name) ?? '',
    brand: text(row.brand),
    kcalPer100: num(row.kcal),
    proteinPer100: num(row.protein_g),
    carbsPer100: num(row.carbs_g),
    fatPer100: num(row.fat_g),
    servingG: positive(num(row.serving_g)),
  };
}

function detailFromOff(row: Record<string, unknown>): FoodDetail {
  const per100 = nutrientsFromOff(numericRecord(row));
  return { ...hitFromOff(row), quantity: text(row.quantity), per100 };
}

function hitFromGeneric(row: Record<string, unknown>, lang: Lang): FoodHit {
  const src = text(row.src) ?? '';
  return {
    source: src === 'BLS' ? 'bls' : 'usda',
    ref: `${src}:${text(row.src_id) ?? ''}`,
    name: pickName(lang, text(row.name_de), text(row.name_en)),
    brand: null,
    kcalPer100: num(row.kcal),
    proteinPer100: num(row.protein_g),
    carbsPer100: num(row.carbs_g),
    fatPer100: num(row.fat_g),
    servingG: null,
  };
}

async function detailFromGeneric(db: SQLiteDatabase, row: Record<string, unknown>, lang: Lang): Promise<FoodDetail> {
  const id = num(row.id);
  const lines = id == null
    ? []
    : await db.getAllAsync<{
        code: string | null;
        name_de: string | null;
        name_en: string | null;
        unit: string | null;
        amount: number;
      }>(
        `SELECT n.code AS code, n.name_de AS name_de, n.name_en AS name_en, n.unit AS unit, fn.amount_per_100g AS amount
         FROM food_nutrient fn JOIN nutrient n ON n.id = fn.nutrient_id WHERE fn.food_id = ?`,
        id,
      );
  const per100 = rowsToNutrients(
    lines.map((line) => ({
      code: line.code,
      nameDe: line.name_de,
      nameEn: line.name_en,
      unit: line.unit,
      amount: line.amount,
    })),
  );
  if (per100.kcal == null && num(row.kcal) != null) per100.kcal = num(row.kcal) ?? undefined;
  return { ...hitFromGeneric(row, lang), quantity: null, per100 };
}

async function downloadGzip(url: string, filename: string, onProgress: (fraction: number) => void): Promise<Uint8Array> {
  const destination = new File(Paths.cache, filename);
  if (destination.exists) destination.delete();
  const task = new DownloadTask(url, destination, {
    onProgress: ({ bytesWritten, totalBytes }) => {
      if (totalBytes > 0) onProgress(bytesWritten / totalBytes);
    },
  });
  const file = await task.downloadAsync();
  if (!file) throw new Error('Download did not finish.');
  return file.bytes();
}

function inflate(data: Uint8Array): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    gunzip(data, (error, out) => (error ? reject(error) : resolve(out)));
  });
}

async function replaceDatabase(name: string, bytes: Uint8Array): Promise<void> {
  const current = name === OFF_DB ? await offPromise : await genericPromise;
  await current?.closeAsync();
  try {
    await deleteDatabaseAsync(name);
  } catch {
    // The file may already be gone.
  }
  const directory = new Directory(defaultDatabaseDirectory);
  if (!directory.exists) directory.create({ intermediates: true, idempotent: true });
  const file = new File(defaultDatabaseDirectory, name);
  if (file.exists) file.delete();
  file.create();
  await file.write(bytes);
}

function barcodeVariants(code: string): string[] {
  const digits = code.replace(/\D/g, '');
  const variants = new Set<string>([digits]);
  if (digits.length === 12) variants.add(`0${digits}`);
  if (digits.length === 13 && digits.startsWith('0')) variants.add(digits.slice(1));
  if (digits.length === 8) variants.add(digits.padStart(13, '0'));
  return [...variants];
}

function splitRef(ref: string): { src: string; srcId: string } | null {
  const index = ref.indexOf(':');
  if (index <= 0) return null;
  return { src: ref.slice(0, index), srcId: ref.slice(index + 1) };
}

function pickName(lang: Lang, nameDe: string | null, nameEn: string | null): string {
  if (lang === 'de') return nameDe || nameEn || '';
  return nameEn || nameDe || '';
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function positive(value: number | null): number | null {
  return value != null && value > 0 ? value : null;
}

function numericRecord(row: Record<string, unknown>): Record<string, number | null> {
  const out: Record<string, number | null> = {};
  for (const [key, value] of Object.entries(row)) out[key] = num(value);
  return out;
}
