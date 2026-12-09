export type Sex = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'high' | 'very_high';
export type Goal = 'cut' | 'maintain' | 'bulk';

/** PAL multipliers applied to Mifflin–St Jeor BMR. */
export const ACTIVITY_FACTOR: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  high: 1.725,
  very_high: 1.9,
};

export const PROTEIN_G_PER_KG = 2;
export const FAT_ENERGY_FRACTION = 0.25;
export const KCAL_PER_G_PROTEIN = 4;
export const KCAL_PER_G_CARB = 4;
export const KCAL_PER_G_FAT = 9;

const CUT_DEFICIT = 500;
const BULK_SURPLUS = 300;
const MIN_KCAL: Record<Sex, number> = { female: 1200, male: 1500 };

export type BodyInput = {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevel;
  goal: Goal;
};

export type MacroGrams = {
  proteinG: number;
  fatG: number;
  carbsG: number;
};

export type Targets = MacroGrams & {
  bmr: number;
  tdee: number;
  kcal: number;
};

/** Mifflin–St Jeor, kcal/day. */
export function bmrMifflin(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === 'male' ? base + 5 : base - 161;
}

export function tdeeFromBmr(bmr: number, activity: ActivityLevel): number {
  return bmr * ACTIVITY_FACTOR[activity];
}

/**
 * Cut −500 kcal, bulk +300 kcal, maintain unchanged.
 * Cut never goes below 1,200 kcal (female) or 1,500 kcal (male).
 */
export function goalCalories(maintenance: number, goal: Goal, sex: Sex): number {
  if (goal === 'bulk') return Math.round(maintenance + BULK_SURPLUS);
  if (goal === 'cut') return Math.max(MIN_KCAL[sex], Math.round(maintenance - CUT_DEFICIT));
  return Math.round(maintenance);
}

/**
 * Protein 2 g/kg, fat 25% of target kcal, carbohydrate is the remainder.
 * If protein already fills the budget, fat and carbohydrate are zero.
 */
export function macroTargets(kcal: number, weightKg: number): MacroGrams {
  const proteinG = PROTEIN_G_PER_KG * weightKg;
  const proteinKcal = proteinG * KCAL_PER_G_PROTEIN;
  let fatKcal = kcal * FAT_ENERGY_FRACTION;
  if (proteinKcal + fatKcal > kcal) fatKcal = Math.max(0, kcal - proteinKcal);
  if (proteinKcal >= kcal) fatKcal = 0;
  const carbsKcal = Math.max(0, kcal - proteinKcal - fatKcal);
  return {
    proteinG: round1(proteinG),
    fatG: round1(fatKcal / KCAL_PER_G_FAT),
    carbsG: round1(carbsKcal / KCAL_PER_G_CARB),
  };
}

export function planTargets(input: BodyInput): Targets {
  const bmr = bmrMifflin(input.sex, input.weightKg, input.heightCm, input.age);
  const tdee = tdeeFromBmr(bmr, input.activity);
  const kcal = goalCalories(tdee, input.goal, input.sex);
  return {
    bmr: round1(bmr),
    tdee: round1(tdee),
    kcal,
    ...macroTargets(kcal, input.weightKg),
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
