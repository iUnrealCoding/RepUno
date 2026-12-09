import type { ActivityLevel, Goal, Sex } from '../features/goals/tdee';
import type { Lang } from '../features/i18n/strings';
import { NUTRIENT_KEYS, type NutrientKey, type NutrientValues } from '../features/nutrition/nutrients';
import type { FoodSource } from '../features/nutrition/aggregate';
import type { EnergyUnit, MassUnit } from '../features/units/convert';

export type { FoodSource };

export type Profile = {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevel;
  goal: Goal;
  kcalTarget: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  unitMass: MassUnit;
  unitEnergy: EnergyUnit;
  language: Lang;
  onboarded: boolean;
};

export type Meal = {
  id: number;
  nameKey: string | null;
  customName: string | null;
  sortOrder: number;
};

export type Entry = {
  id: number;
  date: string;
  mealId: number;
  source: FoodSource;
  foodRef: string | null;
  name: string;
  brand: string | null;
  grams: number | null;
  amountLabel: string | null;
  values: NutrientValues;
};

export type CatalogSource = 'off' | 'bls' | 'usda' | 'custom';

export type FoodHit = {
  source: CatalogSource;
  ref: string;
  name: string;
  brand: string | null;
  kcalPer100: number | null;
  proteinPer100: number | null;
  carbsPer100: number | null;
  fatPer100: number | null;
  servingG: number | null;
};

export type FoodDetail = FoodHit & {
  per100: NutrientValues;
  quantity: string | null;
};

export function parseNutrients(json: string): NutrientValues {
  try {
    const raw = JSON.parse(json) as Record<string, unknown>;
    const out: NutrientValues = {};
    for (const key of NUTRIENT_KEYS) {
      const value = raw[key];
      if (typeof value === 'number' && Number.isFinite(value)) out[key] = value;
    }
    return out;
  } catch {
    return {};
  }
}

export function stringifyNutrients(values: NutrientValues): string {
  const out: Partial<Record<NutrientKey, number>> = {};
  for (const key of NUTRIENT_KEYS) {
    const value = values[key];
    if (typeof value === 'number' && Number.isFinite(value)) out[key] = value;
  }
  return JSON.stringify(out);
}

export function mealTitle(meal: Meal, t: (key: 'breakfast' | 'lunch' | 'dinner' | 'snacks') => string): string {
  if (meal.customName && meal.customName.trim()) return meal.customName.trim();
  if (meal.nameKey === 'breakfast' || meal.nameKey === 'lunch' || meal.nameKey === 'dinner' || meal.nameKey === 'snacks') {
    return t(meal.nameKey);
  }
  return meal.customName ?? '';
}
