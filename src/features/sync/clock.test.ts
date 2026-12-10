import { shouldReplaceLocal } from './clock';

describe('sync clock', () => {
  it('replaces the phone only when the account copy is newer', () => {
    expect(shouldReplaceLocal(null, '2024-01-02T00:00:00Z')).toBe(true);
    expect(shouldReplaceLocal('2024-01-03T00:00:00Z', '2024-01-02T00:00:00Z')).toBe(false);
    expect(shouldReplaceLocal('2024-01-02T00:00:00Z', null)).toBe(false);
  });
});
