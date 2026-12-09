import { NUTRIENTS, type NutrientKey, type NutrientValues } from './nutrients';

export type FoodSource = 'off' | 'bls' | 'usda' | 'custom' | 'quick';

export type LoggedPortion = {
  values: NutrientValues;
  source: FoodSource;
};

export type NutrientTotal = {
  key: NutrientKey;
  /** Sum of foods that actually published a value, including an explicit zero. */
  amount: number;
  foodsWithValue: number;
  foodsMissing: number;
  /** True when at least one logged food has no value for this nutrient. */
  incomplete: boolean;
  /** True when a contributing value came from an Open Food Facts micro, not the label. */
  lowConfidence: boolean;
};

export function aggregateDay(entries: readonly LoggedPortion[], keys: readonly NutrientKey[]): NutrientTotal[] {
  return keys.map((key) => {
    let amount = 0;
    let foodsWithValue = 0;
    let foodsMissing = 0;
    let lowConfidence = false;
    const tier = NUTRIENTS[key].offTier;
    for (const entry of entries) {
      const value = entry.values[key];
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        foodsMissing += 1;
        continue;
      }
      amount += value;
      foodsWithValue += 1;
      if (entry.source === 'off' && tier === 'micro') lowConfidence = true;
    }
    return {
      key,
      amount,
      foodsWithValue,
      foodsMissing,
      incomplete: entries.length > 0 && foodsMissing > 0,
      lowConfidence,
    };
  });
}
