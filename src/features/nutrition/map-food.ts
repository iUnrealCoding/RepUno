import { KJ_PER_KCAL } from '../units/convert';
import { NUTRIENT_KEYS, type NutrientKey, type NutrientValues } from './nutrients';

type CanonicalUnit = 'kcal' | 'g' | 'mg' | 'ug';

type Mapped = { key: NutrientKey; amount: number; priority: number };

/**
 * BLS 4.0 component codes. Vitamin A prefers RAE (VITAA) over the older RE (VITA).
 * Niacin and folate prefer the equivalent that DGE uses.
 */
const BLS_CODE: Record<string, { key: NutrientKey; priority: number }> = {
  ENERCC: { key: 'kcal', priority: 1 },
  ENERCJ: { key: 'kcal', priority: 2 },
  WATER: { key: 'water_g', priority: 1 },
  PROT625: { key: 'protein_g', priority: 1 },
  FAT: { key: 'fat_g', priority: 1 },
  CHO: { key: 'carbs_g', priority: 1 },
  FIBT: { key: 'fiber_g', priority: 1 },
  ALC: { key: 'alcohol_g', priority: 1 },
  VITAA: { key: 'vit_a_ug', priority: 1 },
  VITA: { key: 'vit_a_ug', priority: 2 },
  VITD: { key: 'vit_d_ug', priority: 1 },
  VITE: { key: 'vit_e_mg', priority: 1 },
  TOCPHA: { key: 'vit_e_mg', priority: 2 },
  VITK: { key: 'vit_k_ug', priority: 1 },
  THIA: { key: 'vit_b1_mg', priority: 1 },
  RIBF: { key: 'vit_b2_mg', priority: 1 },
  NIAEQ: { key: 'niacin_mg', priority: 1 },
  NIA: { key: 'niacin_mg', priority: 2 },
  PANTAC: { key: 'panto_mg', priority: 1 },
  VITB6: { key: 'vit_b6_mg', priority: 1 },
  BIOT: { key: 'biotin_ug', priority: 1 },
  FOL: { key: 'folate_ug', priority: 1 },
  FOLFD: { key: 'folate_ug', priority: 2 },
  VITB12: { key: 'vit_b12_ug', priority: 1 },
  VITC: { key: 'vit_c_mg', priority: 1 },
  NACL: { key: 'salt_g', priority: 1 },
  NA: { key: 'sodium_mg', priority: 1 },
  CLD: { key: 'chloride_mg', priority: 1 },
  K: { key: 'potassium_mg', priority: 1 },
  CA: { key: 'calcium_mg', priority: 1 },
  MG: { key: 'magnesium_mg', priority: 1 },
  P: { key: 'phosphorus_mg', priority: 1 },
  FE: { key: 'iron_mg', priority: 1 },
  ZN: { key: 'zinc_mg', priority: 1 },
  ID: { key: 'iodine_ug', priority: 1 },
  CU: { key: 'copper_mg', priority: 1 },
  MN: { key: 'manganese_mg', priority: 1 },
  FD: { key: 'fluoride_mg', priority: 1 },
  CR: { key: 'chromium_ug', priority: 1 },
  MO: { key: 'molybdenum_ug', priority: 1 },
  POLYL: { key: 'polyols_g', priority: 1 },
  SUGAR: { key: 'sugars_g', priority: 1 },
  STARCH: { key: 'starch_g', priority: 1 },
  FASAT: { key: 'sat_fat_g', priority: 1 },
  FAMS: { key: 'mufa_g', priority: 1 },
  FAPU: { key: 'pufa_g', priority: 1 },
  FAPUN3: { key: 'omega3_g', priority: 1 },
  'F18:3CN3': { key: 'ala_g', priority: 1 },
  'F20:5CN3': { key: 'epa_g', priority: 1 },
  'F22:6CN3': { key: 'dha_g', priority: 1 },
  'F18:2CN6': { key: 'linoleic_g', priority: 1 },
  CHORL: { key: 'cholesterol_mg', priority: 1 },
};

export type SourceNutrient = {
  code?: string | null;
  nameDe?: string | null;
  nameEn?: string | null;
  unit?: string | null;
  amount: number;
};

export function rowsToNutrients(rows: readonly SourceNutrient[]): NutrientValues {
  const best = new Map<NutrientKey, Mapped>();
  for (const row of rows) {
    const mapped = mapSourceNutrient(row);
    if (!mapped) continue;
    const current = best.get(mapped.key);
    if (!current || mapped.priority < current.priority) best.set(mapped.key, mapped);
  }
  const out: NutrientValues = {};
  for (const [key, mapped] of best) out[key] = mapped.amount;
  return out;
}

export function mapSourceNutrient(row: SourceNutrient): Mapped | null {
  if (!Number.isFinite(row.amount)) return null;
  const code = (row.code ?? '').trim().toUpperCase();
  const known = code ? BLS_CODE[code] : undefined;
  if (known) {
    const amount = convertAmount(row.amount, row.unit, known.key);
    return amount == null ? null : { key: known.key, amount, priority: known.priority };
  }
  const named = matchName(`${row.nameDe ?? ''} ${row.nameEn ?? ''} ${row.unit ?? ''}`);
  if (!named) return null;
  const amount = convertAmount(row.amount, row.unit, named.key);
  return amount == null ? null : { key: named.key, amount, priority: named.priority };
}

/** Open Food Facts wide row. Sodium is grams; alcohol is % vol. */
export function nutrientsFromOff(row: Record<string, number | null | undefined>): NutrientValues {
  const out: NutrientValues = {};
  for (const key of NUTRIENT_KEYS) {
    if (key === 'sodium_mg' || key === 'alcohol_g' || key === 'kcal') continue;
    const value = row[key];
    if (typeof value === 'number' && Number.isFinite(value)) out[key] = value;
  }
  if (typeof row.kcal === 'number' && Number.isFinite(row.kcal)) out.kcal = row.kcal;
  if (typeof row.sodium_g === 'number' && Number.isFinite(row.sodium_g)) out.sodium_mg = row.sodium_g * 1000;
  if (typeof row.alcohol_pct === 'number' && Number.isFinite(row.alcohol_pct)) {
    out.alcohol_g = row.alcohol_pct * 0.789;
  }
  return out;
}

function matchName(raw: string): { key: NutrientKey; priority: number } | null {
  const text = raw.toLowerCase();
  if (!text.trim()) return null;
  if (/(kcal|kilocalor)/.test(text) && /(energ|brennwert)/.test(text)) return { key: 'kcal', priority: 1 };
  if (/(^|\s)(kj|kilojoule)/.test(text) && /(energ|brennwert)/.test(text)) return { key: 'kcal', priority: 2 };
  if (/added sugar|zugesetz/.test(text)) return { key: 'added_sugars_g', priority: 1 };
  if (/polyol|zuckeralkohol/.test(text)) return { key: 'polyols_g', priority: 1 };
  if (/\b(sugars?|zucker)\b/.test(text)) return { key: 'sugars_g', priority: 1 };
  if (/starch|stärke|starke/.test(text)) return { key: 'starch_g', priority: 1 };
  if (/fibre|fiber|ballaststoff/.test(text)) return { key: 'fiber_g', priority: 1 };
  if (/trans/.test(text) && /fat|fett|fatty/.test(text)) return { key: 'trans_g', priority: 1 };
  if (/omega-3|omega 3|n-3/.test(text)) return { key: 'omega3_g', priority: 1 };
  if (/alpha-linolen|α-linolen|linolensäure/.test(text) && !/gamma/.test(text)) return { key: 'ala_g', priority: 1 };
  if (/eicosapenta/.test(text)) return { key: 'epa_g', priority: 1 };
  if (/docosahexa/.test(text)) return { key: 'dha_g', priority: 1 };
  if (/linoleic|linolsäure/.test(text) && !/alpha|gamma|conjugated/.test(text)) return { key: 'linoleic_g', priority: 1 };
  if (/monounsaturated|einfach ungesättigt|einfach ungesaettigt/.test(text)) return { key: 'mufa_g', priority: 1 };
  if (/polyunsaturated|mehrfach ungesättigt|mehrfach ungesaettigt/.test(text)) return { key: 'pufa_g', priority: 1 };
  if (/saturated|gesättigt|gesaettigt/.test(text)) return { key: 'sat_fat_g', priority: 1 };
  if (/cholesterol|cholesterin/.test(text)) return { key: 'cholesterol_mg', priority: 1 };
  if (/\b(protein|eiweiß|eiweiss)\b/.test(text)) return { key: 'protein_g', priority: 1 };
  if (/carbohydrate|kohlenhydrat/.test(text)) return { key: 'carbs_g', priority: 1 };
  if (/\b(fat|fett|lipid)\b/.test(text) && !/energ/.test(text)) return { key: 'fat_g', priority: 1 };
  if (/salt|kochsalz|\bsalz\b/.test(text)) return { key: 'salt_g', priority: 1 };
  if (/sodium|natrium/.test(text)) return { key: 'sodium_mg', priority: 1 };
  if (/\b(alcohol|alkohol|ethanol)\b/.test(text)) return { key: 'alcohol_g', priority: 1 };
  if (/vitamin a|retinol activity|retinol-aktivit/.test(text) && !/caroten/.test(text)) {
    return { key: 'vit_a_ug', priority: /rae|activity|aktivit/.test(text) ? 1 : 2 };
  }
  if (/vitamin d\b|cholecalciferol|ergocalciferol/.test(text)) return { key: 'vit_d_ug', priority: 1 };
  if (/vitamin e|alpha-tocopherol|α-tocopherol/.test(text)) return { key: 'vit_e_mg', priority: 1 };
  if (/vitamin k|phylloquinone|phyllochinon/.test(text)) return { key: 'vit_k_ug', priority: 1 };
  if (/vitamin c|ascorb/.test(text)) return { key: 'vit_c_mg', priority: 1 };
  if (/thiamin|vitamin b1|vitamin b-1/.test(text)) return { key: 'vit_b1_mg', priority: 1 };
  if (/riboflavin|vitamin b2|vitamin b-2/.test(text)) return { key: 'vit_b2_mg', priority: 1 };
  if (/niacin|vitamin pp|nicotin/.test(text)) return { key: 'niacin_mg', priority: /equivalent|äquivalent/.test(text) ? 1 : 2 };
  if (/vitamin b6|vitamin b-6|pyridox/.test(text)) return { key: 'vit_b6_mg', priority: 1 };
  if (/folate equivalent|folat-äquivalent|folate, total|\bfolate\b|\bfolat\b/.test(text)) {
    return { key: 'folate_ug', priority: 1 };
  }
  if (/vitamin b12|vitamin b-12|cobalamin/.test(text)) return { key: 'vit_b12_ug', priority: 1 };
  if (/pantothen/.test(text)) return { key: 'panto_mg', priority: 1 };
  if (/\bbiotin\b/.test(text)) return { key: 'biotin_ug', priority: 1 };
  if (/choline|cholin/.test(text)) return { key: 'choline_mg', priority: 1 };
  if (/\bcalcium\b|\bkalzium\b/.test(text)) return { key: 'calcium_mg', priority: 1 };
  if (/\biron\b|\beisen\b/.test(text)) return { key: 'iron_mg', priority: 1 };
  if (/magnesium/.test(text)) return { key: 'magnesium_mg', priority: 1 };
  if (/potassium|\bkalium\b/.test(text)) return { key: 'potassium_mg', priority: 1 };
  if (/\bzinc\b|\bzink\b/.test(text)) return { key: 'zinc_mg', priority: 1 };
  if (/phosphorus|\bphosphor\b/.test(text) && !/phospholipid/.test(text)) return { key: 'phosphorus_mg', priority: 1 };
  if (/manganese|\bmangan\b/.test(text)) return { key: 'manganese_mg', priority: 1 };
  if (/copper|\bkupfer\b/.test(text)) return { key: 'copper_mg', priority: 1 };
  if (/selenium|\bselen\b/.test(text)) return { key: 'selenium_ug', priority: 1 };
  if (/iodine|iodide|\bjod/.test(text)) return { key: 'iodine_ug', priority: 1 };
  if (/chloride|chlorid/.test(text)) return { key: 'chloride_mg', priority: 1 };
  if (/fluoride|fluorid/.test(text)) return { key: 'fluoride_mg', priority: 1 };
  if (/chromium|\bchrom\b/.test(text)) return { key: 'chromium_ug', priority: 1 };
  if (/molybdenum|molybdän|molybdan/.test(text)) return { key: 'molybdenum_ug', priority: 1 };
  if (/\bwater\b|\bwasser\b/.test(text)) return { key: 'water_g', priority: 1 };
  if (/caffeine|koffein/.test(text)) return { key: 'caffeine_mg', priority: 1 };
  return null;
}

export function convertAmount(amount: number, unitRaw: string | null | undefined, key: NutrientKey): number | null {
  const from = normalUnit(unitRaw);
  const to = canonicalUnit(key);
  if (from === 'iu' || from === '') return null;
  if (from === 'pct') return key === 'alcohol_g' ? amount * 0.789 : null;
  if (from === 'kj') return to === 'kcal' ? amount / KJ_PER_KCAL : null;
  if (from === 'kcal') return to === 'kcal' ? amount : null;
  const scale: Record<CanonicalUnit, number> = { kcal: 0, g: 1, mg: 1e3, ug: 1e6 };
  if (from !== 'g' && from !== 'mg' && from !== 'ug') return null;
  if (to === 'kcal') return null;
  return (amount * scale[to]) / scale[from];
}

function canonicalUnit(key: NutrientKey): CanonicalUnit {
  if (key === 'kcal') return 'kcal';
  if (key.endsWith('_ug')) return 'ug';
  if (key.endsWith('_mg')) return 'mg';
  return 'g';
}

function normalUnit(unitRaw: string | null | undefined): 'kcal' | 'kj' | 'g' | 'mg' | 'ug' | 'pct' | 'iu' | '' {
  const unit = (unitRaw ?? '').toLowerCase().replace(/µ|μ/g, 'u').trim();
  if (!unit) return '';
  if (unit.includes('kcal') || unit === 'cal') return 'kcal';
  if (unit === 'kj' || unit.includes('kilojoule')) return 'kj';
  if (unit === 'ug' || unit === 'mcg' || unit.startsWith('ug')) return 'ug';
  if (unit === 'mg' || unit.startsWith('mg')) return 'mg';
  if (unit === 'g' || unit.startsWith('g/') || unit === 'gram') return 'g';
  if (unit.includes('%') || unit === 'pct') return 'pct';
  if (unit === 'iu' || unit === 'ie') return 'iu';
  return '';
}
