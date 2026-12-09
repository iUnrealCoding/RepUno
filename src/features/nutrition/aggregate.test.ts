import { aggregateDay } from './aggregate';

describe('nutrient aggregation', () => {
  const oats = {
    source: 'off' as const,
    values: { kcal: 150, protein_g: 5, fiber_g: 4, vit_c_mg: 0 },
  };
  const apple = {
    source: 'bls' as const,
    values: { kcal: 80, protein_g: 0.4, vit_c_mg: 12 },
  };
  const quick = {
    source: 'quick' as const,
    values: { kcal: 100 },
  };

  it('sums known values and flags a nutrient when any food lacks it', () => {
    const [kcal, protein, fiber, vitaminC] = aggregateDay(
      [oats, apple, quick],
      ['kcal', 'protein_g', 'fiber_g', 'vit_c_mg'],
    );
    expect(kcal).toMatchObject({ amount: 330, incomplete: false, lowConfidence: false });
    expect(protein).toMatchObject({ amount: 5.4, incomplete: true, foodsMissing: 1 });
    expect(fiber).toMatchObject({ amount: 4, incomplete: true, foodsWithValue: 1, foodsMissing: 2 });
    expect(vitaminC?.incomplete).toBe(true);
  });

  it('treats an explicit zero as known', () => {
    const [protein] = aggregateDay(
      [
        { source: 'custom', values: { protein_g: 0 } },
        { source: 'custom', values: { protein_g: 10 } },
      ],
      ['protein_g'],
    );
    expect(protein).toMatchObject({ amount: 10, incomplete: false, foodsWithValue: 2 });
  });

  it('marks Open Food Facts micros as lower confidence and leaves BLS micros alone', () => {
    const [fromOff] = aggregateDay([oats, apple], ['vit_c_mg']);
    expect(fromOff?.lowConfidence).toBe(true);
    const [fromBls] = aggregateDay([apple], ['vit_c_mg']);
    expect(fromBls).toMatchObject({ amount: 12, incomplete: false, lowConfidence: false });
  });

  it('does not call an empty day incomplete', () => {
    const [kcal] = aggregateDay([], ['kcal']);
    expect(kcal).toMatchObject({ amount: 0, incomplete: false, foodsMissing: 0 });
  });
});
