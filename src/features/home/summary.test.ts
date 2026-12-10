import { currentStreak } from './summary';

describe('current streak', () => {
  it('counts back from today and allows a still-empty today', () => {
    expect(currentStreak(['2026-12-08', '2026-12-09', '2026-12-10'], '2026-12-10')).toBe(3);
    expect(currentStreak(['2026-12-08', '2026-12-09'], '2026-12-10')).toBe(2);
    expect(currentStreak(['2026-12-08'], '2026-12-10')).toBe(0);
  });
});
