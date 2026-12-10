import { nutritionAdherence, volumeByMuscle } from './compute';

describe('analytics', () => {
  it('groups volume and counts calorie days within 10 percent', () => {
    const volume = volumeByMuscle(
      [
        { exerciseKey: 'squat', weightKg: 100, reps: 5, warmup: false },
        { exerciseKey: 'squat', weightKg: 60, reps: 5, warmup: true },
        { exerciseKey: 'bench', weightKg: 80, reps: 5, warmup: false },
      ],
      (key) => (key === 'squat' ? 'quads' : 'chest'),
    );
    expect(volume[0]).toEqual({ muscle: 'quads', volume: 500 });
    expect(nutritionAdherence([2000, 2100, 0, 2500], 2000)).toBe(0.5);
  });
});
