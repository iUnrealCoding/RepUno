/** Fallback when the latest fooddb release has no food-db.json asset yet. */
export const FOOD_MANIFEST_URL = 'https://raw.githubusercontent.com/iUnrealCoding/RepUno/main/remote/food-db.json';

export type FoodDbFile = {
  url: string;
  sha256: string;
};

export type FoodDbManifest = {
  tag: string;
  off: FoodDbFile;
  generic: FoodDbFile;
};

export function parseFoodManifest(value: unknown, tag: string): FoodDbManifest | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  if (record.tag !== tag) return null;
  const off = parseFile(record.off);
  const generic = parseFile(record.generic);
  if (!off || !generic) return null;
  return { tag, off, generic };
}

export function checksumMatches(actual: string, expected: string): boolean {
  const left = actual.trim().toLowerCase();
  const right = expected.trim().toLowerCase();
  return /^[0-9a-f]{64}$/.test(left) && left === right;
}

function parseFile(value: unknown): FoodDbFile | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  if (typeof record.url !== 'string' || !record.url.startsWith('https://')) return null;
  if (typeof record.sha256 !== 'string' || !/^[0-9a-f]{64}$/i.test(record.sha256)) return null;
  return { url: record.url, sha256: record.sha256.toLowerCase() };
}
