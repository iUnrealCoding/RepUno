import { muscleState, readinessScore, recoveryAdvice } from './score';

describe('readiness', () => {
  it('scores a full night higher than a short, sore one', () => {
    const fresh = readinessScore({ sleepHours: 8, sleepQuality: 5, stress: 1, energy: 5, soreness: { chest: 1 } });
    const tired = readinessScore({ sleepHours: 4, sleepQuality: 2, stress: 5, energy: 2, soreness: { chest: 5, back: 5 } });
    expect(fresh).toBeGreaterThan(tired);
    expect(recoveryAdvice(fresh)).toBe('train');
    expect(recoveryAdvice(30)).toBe('rest');
    expect(muscleState('2026-12-10', '2026-12-11')).toBe('recovering');
    expect(muscleState('2026-12-01', '2026-12-10')).toBe('ready');
  });
});
