import { bmrMifflin, goalCalories, macroTargets, planTargets } from './tdee';

describe('Mifflin–St Jeor targets', () => {
  it('computes a known male BMR', () => {
    // 10*80 + 6.25*180 - 5*30 + 5 = 1780
    expect(bmrMifflin('male', 80, 180, 30)).toBe(1780);
  });

  it('computes a known female BMR', () => {
    // 10*60 + 6.25*165 - 5*30 - 161 = 1320.25
    expect(bmrMifflin('female', 60, 165, 30)).toBeCloseTo(1320.25, 5);
  });

  it('applies activity, the cut deficit, and default macros', () => {
    const plan = planTargets({
      sex: 'male',
      age: 30,
      heightCm: 180,
      weightKg: 80,
      activity: 'moderate',
      goal: 'cut',
    });
    expect(plan.tdee).toBeCloseTo(1780 * 1.55, 5);
    expect(plan.kcal).toBe(Math.round(1780 * 1.55) - 500);
    expect(plan.kcal).toBe(2259);
    expect(plan.proteinG).toBe(160);
    expect(plan.fatG).toBe(62.8);
    expect(plan.carbsG).toBe(263.6);
  });

  it('adds 300 kcal for a bulk and leaves maintenance unchanged', () => {
    expect(goalCalories(2500, 'bulk', 'male')).toBe(2800);
    expect(goalCalories(2500, 'maintain', 'female')).toBe(2500);
  });

  it('does not drop a cut below the sex-specific floor', () => {
    expect(goalCalories(1600, 'cut', 'female')).toBe(1200);
    expect(goalCalories(1800, 'cut', 'male')).toBe(1500);
  });

  it('drops fat then carbohydrate when protein fills the budget', () => {
    const tight = macroTargets(500, 80);
    expect(tight.proteinG).toBe(160);
    expect(tight.fatG).toBe(0);
    expect(tight.carbsG).toBe(0);
  });
});
