import { KJ_PER_KCAL, LB_PER_KG, kcalToKj, kgToLb, kjToKcal, lbToKg, storageEnergy, storageMass } from './convert';

describe('unit conversions', () => {
  it('converts kilograms and pounds', () => {
    expect(kgToLb(1)).toBeCloseTo(LB_PER_KG, 8);
    expect(lbToKg(LB_PER_KG)).toBeCloseTo(1, 8);
    expect(storageMass(220.46226218, 'lb')).toBeCloseTo(100, 4);
  });

  it('converts kilocalories and kilojoules with 4.184', () => {
    expect(kcalToKj(100)).toBeCloseTo(418.4, 8);
    expect(kjToKcal(418.4)).toBeCloseTo(100, 8);
    expect(storageEnergy(418.4, 'kj')).toBeCloseTo(100, 6);
    expect(KJ_PER_KCAL).toBe(4.184);
  });
});
