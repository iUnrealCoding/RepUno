export const NUTRIENT_KEYS = [
  'kcal',
  'protein_g',
  'carbs_g',
  'sugars_g',
  'added_sugars_g',
  'fiber_g',
  'starch_g',
  'fat_g',
  'sat_fat_g',
  'mufa_g',
  'pufa_g',
  'trans_g',
  'omega3_g',
  'ala_g',
  'epa_g',
  'dha_g',
  'linoleic_g',
  'cholesterol_mg',
  'salt_g',
  'sodium_mg',
  'alcohol_g',
  'vit_a_ug',
  'vit_d_ug',
  'vit_e_mg',
  'vit_k_ug',
  'vit_c_mg',
  'vit_b1_mg',
  'vit_b2_mg',
  'niacin_mg',
  'vit_b6_mg',
  'folate_ug',
  'vit_b12_ug',
  'panto_mg',
  'biotin_ug',
  'choline_mg',
  'calcium_mg',
  'iron_mg',
  'magnesium_mg',
  'potassium_mg',
  'zinc_mg',
  'phosphorus_mg',
  'manganese_mg',
  'copper_mg',
  'selenium_ug',
  'iodine_ug',
  'chloride_mg',
  'fluoride_mg',
  'chromium_ug',
  'molybdenum_ug',
  'water_g',
  'caffeine_mg',
  'polyols_g',
] as const;

export type NutrientKey = (typeof NUTRIENT_KEYS)[number];

export type NutrientValues = Partial<Record<NutrientKey, number>>;

export type NutrientGroup = 'energy' | 'carbohydrate' | 'fat' | 'vitamin' | 'mineral' | 'other';

/** Label nutrients on a package are higher confidence than crowd-sourced micros. */
export type OffTier = 'label' | 'micro';

export type NutrientMeta = {
  key: NutrientKey;
  group: NutrientGroup;
  unit: string;
  digits: number;
  labelEn: string;
  labelDe: string;
  offTier: OffTier;
};

export const NUTRIENTS: Record<NutrientKey, NutrientMeta> = {
  kcal: meta('kcal', 'energy', 'kcal', 0, 'Energy', 'Energie', 'label'),
  protein_g: meta('protein_g', 'energy', 'g', 1, 'Protein', 'Protein', 'label'),
  carbs_g: meta('carbs_g', 'carbohydrate', 'g', 1, 'Carbohydrate', 'Kohlenhydrate', 'label'),
  sugars_g: meta('sugars_g', 'carbohydrate', 'g', 1, 'Sugars', 'Zucker', 'label'),
  added_sugars_g: meta('added_sugars_g', 'carbohydrate', 'g', 1, 'Added sugars', 'Zugefügter Zucker', 'micro'),
  fiber_g: meta('fiber_g', 'carbohydrate', 'g', 1, 'Fibre', 'Ballaststoffe', 'label'),
  starch_g: meta('starch_g', 'carbohydrate', 'g', 1, 'Starch', 'Stärke', 'micro'),
  polyols_g: meta('polyols_g', 'carbohydrate', 'g', 1, 'Polyols', 'Zuckeralkohole', 'micro'),
  fat_g: meta('fat_g', 'fat', 'g', 1, 'Fat', 'Fett', 'label'),
  sat_fat_g: meta('sat_fat_g', 'fat', 'g', 1, 'Saturated fat', 'Gesättigte Fettsäuren', 'label'),
  mufa_g: meta('mufa_g', 'fat', 'g', 1, 'Monounsaturated fat', 'Einfach ungesättigte Fettsäuren', 'micro'),
  pufa_g: meta('pufa_g', 'fat', 'g', 1, 'Polyunsaturated fat', 'Mehrfach ungesättigte Fettsäuren', 'micro'),
  trans_g: meta('trans_g', 'fat', 'g', 2, 'Trans fat', 'Transfettsäuren', 'micro'),
  omega3_g: meta('omega3_g', 'fat', 'g', 2, 'Omega-3', 'Omega-3', 'micro'),
  ala_g: meta('ala_g', 'fat', 'g', 2, 'Alpha-linolenic acid', 'Alpha-Linolensäure', 'micro'),
  epa_g: meta('epa_g', 'fat', 'g', 3, 'EPA', 'EPA', 'micro'),
  dha_g: meta('dha_g', 'fat', 'g', 3, 'DHA', 'DHA', 'micro'),
  linoleic_g: meta('linoleic_g', 'fat', 'g', 2, 'Linoleic acid', 'Linolsäure', 'micro'),
  cholesterol_mg: meta('cholesterol_mg', 'fat', 'mg', 0, 'Cholesterol', 'Cholesterin', 'micro'),
  salt_g: meta('salt_g', 'mineral', 'g', 2, 'Salt', 'Salz', 'label'),
  sodium_mg: meta('sodium_mg', 'mineral', 'mg', 0, 'Sodium', 'Natrium', 'label'),
  alcohol_g: meta('alcohol_g', 'other', 'g', 1, 'Alcohol', 'Alkohol', 'micro'),
  vit_a_ug: meta('vit_a_ug', 'vitamin', 'µg', 0, 'Vitamin A', 'Vitamin A', 'micro'),
  vit_d_ug: meta('vit_d_ug', 'vitamin', 'µg', 1, 'Vitamin D', 'Vitamin D', 'micro'),
  vit_e_mg: meta('vit_e_mg', 'vitamin', 'mg', 1, 'Vitamin E', 'Vitamin E', 'micro'),
  vit_k_ug: meta('vit_k_ug', 'vitamin', 'µg', 0, 'Vitamin K', 'Vitamin K', 'micro'),
  vit_c_mg: meta('vit_c_mg', 'vitamin', 'mg', 0, 'Vitamin C', 'Vitamin C', 'micro'),
  vit_b1_mg: meta('vit_b1_mg', 'vitamin', 'mg', 2, 'Vitamin B1', 'Vitamin B1', 'micro'),
  vit_b2_mg: meta('vit_b2_mg', 'vitamin', 'mg', 2, 'Vitamin B2', 'Vitamin B2', 'micro'),
  niacin_mg: meta('niacin_mg', 'vitamin', 'mg', 1, 'Niacin', 'Niacin', 'micro'),
  vit_b6_mg: meta('vit_b6_mg', 'vitamin', 'mg', 2, 'Vitamin B6', 'Vitamin B6', 'micro'),
  folate_ug: meta('folate_ug', 'vitamin', 'µg', 0, 'Folate', 'Folat', 'micro'),
  vit_b12_ug: meta('vit_b12_ug', 'vitamin', 'µg', 2, 'Vitamin B12', 'Vitamin B12', 'micro'),
  panto_mg: meta('panto_mg', 'vitamin', 'mg', 2, 'Pantothenic acid', 'Pantothensäure', 'micro'),
  biotin_ug: meta('biotin_ug', 'vitamin', 'µg', 0, 'Biotin', 'Biotin', 'micro'),
  choline_mg: meta('choline_mg', 'vitamin', 'mg', 0, 'Choline', 'Cholin', 'micro'),
  calcium_mg: meta('calcium_mg', 'mineral', 'mg', 0, 'Calcium', 'Calcium', 'micro'),
  iron_mg: meta('iron_mg', 'mineral', 'mg', 1, 'Iron', 'Eisen', 'micro'),
  magnesium_mg: meta('magnesium_mg', 'mineral', 'mg', 0, 'Magnesium', 'Magnesium', 'micro'),
  potassium_mg: meta('potassium_mg', 'mineral', 'mg', 0, 'Potassium', 'Kalium', 'micro'),
  zinc_mg: meta('zinc_mg', 'mineral', 'mg', 1, 'Zinc', 'Zink', 'micro'),
  phosphorus_mg: meta('phosphorus_mg', 'mineral', 'mg', 0, 'Phosphorus', 'Phosphor', 'micro'),
  manganese_mg: meta('manganese_mg', 'mineral', 'mg', 2, 'Manganese', 'Mangan', 'micro'),
  copper_mg: meta('copper_mg', 'mineral', 'mg', 2, 'Copper', 'Kupfer', 'micro'),
  selenium_ug: meta('selenium_ug', 'mineral', 'µg', 0, 'Selenium', 'Selen', 'micro'),
  iodine_ug: meta('iodine_ug', 'mineral', 'µg', 0, 'Iodine', 'Jod', 'micro'),
  chloride_mg: meta('chloride_mg', 'mineral', 'mg', 0, 'Chloride', 'Chlorid', 'micro'),
  fluoride_mg: meta('fluoride_mg', 'mineral', 'mg', 2, 'Fluoride', 'Fluorid', 'micro'),
  chromium_ug: meta('chromium_ug', 'mineral', 'µg', 0, 'Chromium', 'Chrom', 'micro'),
  molybdenum_ug: meta('molybdenum_ug', 'mineral', 'µg', 0, 'Molybdenum', 'Molybdän', 'micro'),
  water_g: meta('water_g', 'other', 'g', 0, 'Water', 'Wasser', 'micro'),
  caffeine_mg: meta('caffeine_mg', 'other', 'mg', 0, 'Caffeine', 'Koffein', 'micro'),
};

export const NUTRIENT_GROUPS: NutrientGroup[] = [
  'energy',
  'carbohydrate',
  'fat',
  'vitamin',
  'mineral',
  'other',
];

export function nutrientsInGroup(group: NutrientGroup): NutrientMeta[] {
  return NUTRIENT_KEYS.map((key) => NUTRIENTS[key]).filter((item) => item.group === group);
}

function meta(
  key: NutrientKey,
  group: NutrientGroup,
  unit: string,
  digits: number,
  labelEn: string,
  labelDe: string,
  offTier: OffTier,
): NutrientMeta {
  return { key, group, unit, digits, labelEn, labelDe, offTier };
}

export function scalePer100(per100: NutrientValues, grams: number): NutrientValues {
  const factor = grams / 100;
  const out: NutrientValues = {};
  for (const key of NUTRIENT_KEYS) {
    const value = per100[key];
    if (typeof value === 'number' && Number.isFinite(value)) out[key] = value * factor;
  }
  return out;
}

export function hasNutrient(values: NutrientValues, key: NutrientKey): boolean {
  const value = values[key];
  return typeof value === 'number' && Number.isFinite(value);
}
