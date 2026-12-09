import { convertAmount, mapSourceNutrient, nutrientsFromOff, rowsToNutrients } from './map-food';

describe('food nutrient mapping', () => {
  it('prefers BLS kilocalories over kilojoules and converts the rest', () => {
    const values = rowsToNutrients([
      { code: 'ENERCJ', unit: 'kJ', amount: 418.4 },
      { code: 'ENERCC', unit: 'kcal', amount: 99 },
      { code: 'VITB6', unit: 'µg', amount: 1600 },
      { code: 'CU', unit: 'µg', amount: 500 },
      { code: 'NA', unit: 'mg', amount: 40 },
      { code: 'FASAT', nameEn: 'Fatty acids, saturated, total', unit: 'g', amount: 2 },
      { code: 'FAT', unit: 'g', amount: 8 },
    ]);
    expect(values.kcal).toBe(99);
    expect(values.vit_b6_mg).toBeCloseTo(1.6, 5);
    expect(values.copper_mg).toBeCloseTo(0.5, 5);
    expect(values.sodium_mg).toBe(40);
    expect(values.sat_fat_g).toBe(2);
    expect(values.fat_g).toBe(8);
  });

  it('maps USDA-style names and does not treat alanine as omega-3', () => {
    expect(mapSourceNutrient({ nameEn: 'Energy', unit: 'kJ', amount: 418.4 })?.amount).toBeCloseTo(100, 5);
    expect(mapSourceNutrient({ nameEn: 'Vitamin C, total ascorbic acid', unit: 'mg', amount: 12 })?.key).toBe('vit_c_mg');
    expect(mapSourceNutrient({ nameEn: 'Alanine', unit: 'g', amount: 1 })).toBeNull();
    expect(mapSourceNutrient({ nameEn: 'Fatty acids, total saturated', unit: 'g', amount: 3 })?.key).toBe('sat_fat_g');
  });

  it('converts Open Food Facts sodium grams and alcohol percent', () => {
    const values = nutrientsFromOff({ protein_g: 10, sodium_g: 0.4, alcohol_pct: 5, vit_c_mg: null });
    expect(values.protein_g).toBe(10);
    expect(values.sodium_mg).toBe(400);
    expect(values.alcohol_g).toBeCloseTo(3.945, 5);
    expect(values.vit_c_mg).toBeUndefined();
  });

  it('refuses international units', () => {
    expect(convertAmount(5000, 'IU', 'vit_a_ug')).toBeNull();
  });
});
