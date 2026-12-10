import { e1rm, volumeKg } from './e1rm';

describe('e1rm', () => {
  it('uses the Epley formula and ignores warm-ups', () => {
    expect(e1rm(100, 1)).toBe(100);
    expect(e1rm(100, 5)).toBeCloseTo(116.667, 2);
    expect(e1rm(100, 5, true)).toBeNull();
    expect(e1rm(null, 5)).toBeNull();
    expect(volumeKg(80, 8)).toBe(640);
    expect(volumeKg(80, 8, true)).toBe(0);
  });
});