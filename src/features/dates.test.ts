import { rollViewedDate } from './dates';

describe('day rollover', () => {
  it('advances when the viewed day was today', () => {
    expect(rollViewedDate('2026-12-09', '2026-12-09', '2026-12-10')).toBe('2026-12-10');
  });

  it('leaves a past day the user was browsing', () => {
    expect(rollViewedDate('2026-12-08', '2026-12-09', '2026-12-10')).toBe('2026-12-08');
  });

  it('does nothing when the calendar day has not changed', () => {
    expect(rollViewedDate('2026-12-09', '2026-12-09', '2026-12-09')).toBe('2026-12-09');
  });
});