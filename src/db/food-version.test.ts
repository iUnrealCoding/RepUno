import { GENERIC_DATABASE, OFF_DATABASE, USER_DATABASE } from './names';
import { shouldReplaceFoodDatabase } from './food-version';

describe('food database replacement', () => {
  it('keeps the log in a different file from the food catalogues', () => {
    expect(USER_DATABASE).toBe('repuno-user.sqlite');
    expect(OFF_DATABASE).not.toBe(USER_DATABASE);
    expect(GENERIC_DATABASE).not.toBe(USER_DATABASE);
  });

  it('replaces a missing or sample database, and a full one when the build id changes', () => {
    expect(shouldReplaceFoodDatabase({ kind: null, build: null }, 'fooddb-1')).toBe(true);
    expect(shouldReplaceFoodDatabase({ kind: 'sample', build: 'sample' }, 'fooddb-1')).toBe(true);
    expect(shouldReplaceFoodDatabase({ kind: 'full', build: 'fooddb-1' }, 'fooddb-2')).toBe(true);
    expect(shouldReplaceFoodDatabase({ kind: 'full', build: 'fooddb-1' }, 'fooddb-1')).toBe(false);
    expect(shouldReplaceFoodDatabase({ kind: 'full', build: 'fooddb-1' }, 'sample')).toBe(false);
  });
});