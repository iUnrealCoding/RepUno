import { referenceFor } from './references';

const adult = { sex: 'male' as const, age: 30, weightKg: 80, energyKcal: 2500 };
const woman = { ...adult, sex: 'female' as const };

describe('DGE/ÖGE references', () => {
  it('uses the published vitamin C values for adults aged 25–50', () => {
    expect(referenceFor('vit_c_mg', adult)?.amount).toBe(110);
    expect(referenceFor('vit_c_mg', woman)?.amount).toBe(95);
    expect(referenceFor('vit_c_mg', { ...adult, age: 25 })?.amount).toBe(110);
    expect(referenceFor('vit_c_mg', { ...woman, age: 50 })?.amount).toBe(95);
  });

  it('changes vitamin C and vitamin A with age', () => {
    expect(referenceFor('vit_c_mg', { ...adult, age: 10 })?.amount).toBe(65);
    expect(referenceFor('vit_a_ug', { ...woman, age: 70 })?.amount).toBe(700);
    expect(referenceFor('vit_a_ug', adult)?.amount).toBe(850);
  });

  it('uses body weight for protein and energy for the sugar limit', () => {
    expect(referenceFor('protein_g', adult)?.amount).toBeCloseTo(64, 5);
    expect(referenceFor('protein_g', { ...adult, age: 70 })?.amount).toBeCloseTo(80, 5);
    expect(referenceFor('sugars_g', adult)).toMatchObject({ amount: 62.5, kind: 'limit' });
    expect(referenceFor('salt_g', adult)).toMatchObject({ amount: 6, kind: 'limit' });
  });

  it('has no bar target for cholesterol', () => {
    expect(referenceFor('cholesterol_mg', adult)).toBeNull();
  });
});
