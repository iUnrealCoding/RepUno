import type { Sex } from '../goals/tdee';
import type { NutrientKey } from './nutrients';

/**
 * DGE / ÖGE reference values for non-pregnant, non-lactating people.
 * Adult figures follow DGE/ÖGE, Referenzwerte für die Nährstoffzufuhr,
 * 2nd edition, 8th updated issue (2024), including the DGE reference-value
 * tool for vitamin C, iron, magnesium, selenium, folate and vitamin B12.
 * Vitamin E stays on the α-tocopherol scale used by BLS and USDA (14 mg men /
 * 12 mg women, 25–51), not the later 8 mg RRR-α-tocopherol estimate.
 * Age bands are half-open: [min, max).
 */
export const REFERENCE_SOURCE =
  'DGE/ÖGE Referenzwerte für die Nährstoffzufuhr, 2. Auflage, 8. aktualisierte Ausgabe (2024)';

export type ReferenceKind = 'intake' | 'limit';

export type NutrientReference = {
  amount: number;
  unit: string;
  kind: ReferenceKind;
  note?: string;
};

export type ReferenceContext = {
  sex: Sex;
  age: number;
  weightKg: number;
  /** The person's energy target, used for percent-of-energy guides. */
  energyKcal: number;
};

type Band = readonly [min: number, max: number, male: number, female: number];

const VITAMIN_C: Band[] = [
  [1, 4, 20, 20],
  [4, 7, 30, 30],
  [7, 10, 45, 45],
  [10, 13, 65, 65],
  [13, 15, 85, 85],
  [15, 19, 105, 90],
  [19, 200, 110, 95],
];

const VITAMIN_A: Band[] = [
  [1, 4, 300, 300],
  [4, 7, 350, 350],
  [7, 10, 450, 450],
  [10, 13, 600, 600],
  [13, 15, 800, 700],
  [15, 19, 950, 800],
  [19, 65, 850, 700],
  [65, 200, 800, 700],
];

const VITAMIN_D: Band[] = [[1, 200, 20, 20]];

const VITAMIN_E: Band[] = [
  [1, 4, 6, 6],
  [4, 7, 8, 8],
  [7, 10, 10, 9],
  [10, 13, 13, 11],
  [13, 15, 14, 12],
  [15, 25, 15, 12],
  [25, 51, 14, 12],
  [51, 65, 13, 12],
  [65, 200, 12, 11],
];

const VITAMIN_K: Band[] = [
  [1, 4, 15, 15],
  [4, 7, 20, 20],
  [7, 10, 30, 30],
  [10, 13, 40, 40],
  [13, 15, 50, 50],
  [15, 200, 70, 60],
];

const B1: Band[] = [
  [1, 4, 0.6, 0.6],
  [4, 7, 0.7, 0.7],
  [7, 10, 0.8, 0.8],
  [10, 13, 1, 0.9],
  [13, 15, 1.2, 1],
  [15, 19, 1.4, 1.1],
  [19, 200, 1.2, 1],
];

const B2: Band[] = [
  [1, 4, 0.7, 0.7],
  [4, 7, 0.8, 0.8],
  [7, 10, 1, 0.9],
  [10, 13, 1.1, 1],
  [13, 15, 1.4, 1.1],
  [15, 19, 1.6, 1.2],
  [19, 200, 1.4, 1.1],
];

const NIACIN: Band[] = [
  [1, 4, 8, 8],
  [4, 7, 9, 9],
  [7, 10, 11, 10],
  [10, 13, 13, 11],
  [13, 15, 15, 13],
  [15, 19, 17, 13],
  [19, 200, 15, 12],
];

const B6: Band[] = [
  [1, 4, 0.6, 0.6],
  [4, 7, 0.7, 0.7],
  [7, 10, 1, 1],
  [10, 13, 1.2, 1.2],
  [13, 15, 1.5, 1.4],
  [15, 65, 1.6, 1.4],
  [65, 200, 1.7, 1.5],
];

const FOLATE: Band[] = [
  [1, 4, 120, 120],
  [4, 7, 140, 140],
  [7, 10, 180, 180],
  [10, 13, 240, 240],
  [13, 200, 300, 300],
];

const B12: Band[] = [
  [1, 4, 1.5, 1.5],
  [4, 7, 2, 2],
  [7, 10, 2.5, 2.5],
  [10, 13, 3.5, 3.5],
  [13, 200, 4, 4],
];

const PANTO: Band[] = [
  [1, 7, 3, 3],
  [7, 15, 4, 4],
  [15, 200, 5, 5],
];

const BIOTIN: Band[] = [
  [1, 4, 20, 20],
  [4, 10, 25, 25],
  [10, 15, 35, 35],
  [15, 200, 40, 40],
];

const CALCIUM: Band[] = [
  [1, 4, 600, 600],
  [4, 7, 750, 750],
  [7, 10, 900, 900],
  [10, 13, 1100, 1100],
  [13, 19, 1200, 1200],
  [19, 200, 1000, 1000],
];

const IRON: Band[] = [
  [1, 7, 8, 8],
  [7, 10, 10, 10],
  [10, 19, 12, 15],
  [19, 51, 11, 16],
  [51, 200, 11, 14],
];

const MAGNESIUM: Band[] = [
  [1, 4, 80, 80],
  [4, 7, 120, 120],
  [7, 10, 170, 170],
  [10, 13, 230, 250],
  [13, 15, 310, 310],
  [15, 19, 400, 350],
  [19, 25, 400, 310],
  [25, 200, 350, 300],
];

const POTASSIUM: Band[] = [
  [1, 4, 1100, 1100],
  [4, 7, 1300, 1300],
  [7, 10, 2000, 2000],
  [10, 13, 2900, 2900],
  [13, 15, 3600, 3600],
  [15, 200, 4000, 4000],
];

const ZINC: Band[] = [
  [1, 4, 3, 3],
  [4, 7, 5, 5],
  [7, 10, 7, 7],
  [10, 15, 9, 8],
  [15, 200, 14, 8],
];

const PHOSPHORUS: Band[] = [
  [1, 4, 500, 500],
  [4, 7, 600, 600],
  [7, 10, 800, 800],
  [10, 19, 1250, 1250],
  [19, 200, 700, 700],
];

const SELENIUM: Band[] = [
  [1, 4, 15, 15],
  [4, 7, 20, 20],
  [7, 10, 30, 30],
  [10, 13, 45, 45],
  [13, 15, 60, 60],
  [15, 200, 70, 60],
];

const IODINE: Band[] = [
  [1, 4, 100, 100],
  [4, 7, 120, 120],
  [7, 10, 140, 140],
  [10, 13, 180, 180],
  [13, 200, 200, 200],
];

const COPPER: Band[] = [[19, 200, 1, 1]];
const FLUORIDE: Band[] = [[19, 200, 3.8, 3.1]];
const CHLORIDE: Band[] = [[15, 200, 2300, 2300]];
const SODIUM: Band[] = [[15, 200, 1500, 1500]];

const INTAKE: Partial<Record<NutrientKey, Band[]>> = {
  vit_c_mg: VITAMIN_C,
  vit_a_ug: VITAMIN_A,
  vit_d_ug: VITAMIN_D,
  vit_e_mg: VITAMIN_E,
  vit_k_ug: VITAMIN_K,
  vit_b1_mg: B1,
  vit_b2_mg: B2,
  niacin_mg: NIACIN,
  vit_b6_mg: B6,
  folate_ug: FOLATE,
  vit_b12_ug: B12,
  panto_mg: PANTO,
  biotin_ug: BIOTIN,
  calcium_mg: CALCIUM,
  iron_mg: IRON,
  magnesium_mg: MAGNESIUM,
  potassium_mg: POTASSIUM,
  zinc_mg: ZINC,
  phosphorus_mg: PHOSPHORUS,
  selenium_ug: SELENIUM,
  iodine_ug: IODINE,
  copper_mg: COPPER,
  fluoride_mg: FLUORIDE,
  chloride_mg: CHLORIDE,
  sodium_mg: SODIUM,
};

export function referenceFor(key: NutrientKey, ctx: ReferenceContext): NutrientReference | null {
  const table = INTAKE[key];
  if (table) {
    const amount = fromBands(ctx.age, ctx.sex, table);
    if (amount == null) return null;
    return { amount, unit: unitFor(key), kind: 'intake', note: noteFor(key) };
  }
  if (key === 'protein_g') {
    const perKg = ctx.age >= 65 ? 1 : ctx.age >= 19 ? 0.8 : ctx.age >= 4 ? 0.9 : 1;
    return { amount: perKg * ctx.weightKg, unit: 'g', kind: 'intake', note: `${perKg} g/kg` };
  }
  if (key === 'fiber_g') {
    const amount = ctx.age >= 19 ? 30 : Math.min(30, ctx.age + 10);
    return { amount, unit: 'g', kind: 'intake' };
  }
  if (!(ctx.energyKcal > 0)) return null;
  if (key === 'fat_g') {
    return { amount: (ctx.energyKcal * 0.3) / 9, unit: 'g', kind: 'intake', note: '30% energy' };
  }
  if (key === 'sat_fat_g') {
    return { amount: (ctx.energyKcal * 0.1) / 9, unit: 'g', kind: 'limit', note: '<10% energy' };
  }
  if (key === 'sugars_g' || key === 'added_sugars_g') {
    return { amount: (ctx.energyKcal * 0.1) / 4, unit: 'g', kind: 'limit', note: '<10% energy' };
  }
  if (key === 'ala_g' || key === 'omega3_g') {
    return { amount: (ctx.energyKcal * 0.005) / 9, unit: 'g', kind: 'intake', note: '0.5% energy' };
  }
  if (key === 'linoleic_g') {
    return { amount: (ctx.energyKcal * 0.025) / 9, unit: 'g', kind: 'intake', note: '2.5% energy' };
  }
  if (key === 'salt_g') {
    return { amount: 6, unit: 'g', kind: 'limit', note: '≤6 g' };
  }
  return null;
}

/** Combined EPA + DHA guide, shown as its own row. */
export function epaDhaReference(): NutrientReference {
  return { amount: 0.25, unit: 'g', kind: 'intake', note: 'EPA+DHA' };
}

function fromBands(age: number, sex: Sex, rows: readonly Band[]): number | null {
  for (const [min, max, male, female] of rows) {
    if (age >= min && age < max) return sex === 'male' ? male : female;
  }
  return null;
}

function unitFor(key: NutrientKey): string {
  if (key.endsWith('_ug')) return 'µg';
  if (key.endsWith('_mg')) return 'mg';
  if (key === 'kcal') return 'kcal';
  return 'g';
}

function noteFor(key: NutrientKey): string | undefined {
  if (key === 'vit_d_ug') return 'without sun';
  if (key === 'sodium_mg') return 'orientation';
  if (key === 'zinc_mg') return 'medium phytate';
  if (key === 'iron_mg') return 'age proxy for menopause';
  if (key === 'copper_mg') return '1.0–1.5 mg';
  return undefined;
}
