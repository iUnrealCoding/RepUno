import { PROGRAMS, suggestOverload } from './programs';

describe('programs', () => {
  it('ships six programs and only suggests more weight after a full target', () => {
    expect(PROGRAMS.length).toBe(6);
    expect(suggestOverload([{ reps: 8, weightKg: 80, warmup: false }, { reps: 8, weightKg: 80, warmup: false }])).toBe(82.5);
    expect(suggestOverload([{ reps: 5, weightKg: 80, warmup: false }])).toBeNull();
    expect(suggestOverload([{ reps: 10, weightKg: 40, warmup: true }])).toBeNull();
  });
});
