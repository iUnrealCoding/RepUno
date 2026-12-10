import { BADGES, newlyEarned, unoRepScore } from './formula';

describe('UnoRep score', () => {
  it('weights training, nutrition, and recovery out of 100', () => {
    const score = unoRepScore({ workoutsLast7: 4, adherence: 1, readiness: 100 });
    expect(score).toEqual({ total: 100, training: 40, nutrition: 35, recovery: 25 });
    expect(unoRepScore({ workoutsLast7: 0, adherence: 0, readiness: null }).total).toBe(0);
  });

  it('defines about 30 badges and only returns new ones', () => {
    expect(BADGES.length).toBeGreaterThanOrEqual(30);
    const earned = newlyEarned(
      {
        workouts: 1,
        prs: 0,
        streak: 0,
        weighIns: 0,
        photos: 0,
        checkins: 0,
        daysLogged: 0,
        onTargetDays: 0,
        volume: 0,
        musclesThisWeek: 0,
        routines: 0,
        customExercises: 0,
        measurements: 0,
        bestReadiness: 0,
        sets: 0,
        comeback: false,
      },
      [],
    );
    expect(earned.map((badge) => badge.id)).toContain('first_workout');
    expect(newlyEarned(
      {
        workouts: 1,
        prs: 0,
        streak: 0,
        weighIns: 0,
        photos: 0,
        checkins: 0,
        daysLogged: 0,
        onTargetDays: 0,
        volume: 0,
        musclesThisWeek: 0,
        routines: 0,
        customExercises: 0,
        measurements: 0,
        bestReadiness: 0,
        sets: 0,
        comeback: false,
      },
      ['first_workout'],
    ).some((badge) => badge.id === 'first_workout')).toBe(false);
  });
});
