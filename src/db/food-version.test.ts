import { GENERIC_DATABASE, OFF_DATABASE, USER_DATABASE } from './names';
import { isNewerFoodBuild, shouldReplaceFoodDatabase } from './food-version';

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

  it('keeps a downloaded database that is newer than the copy bundled in the app', () => {
    expect(
      shouldReplaceFoodDatabase({ kind: 'full', build: 'fooddb-20270101-2' }, 'fooddb-20261209-1'),
    ).toBe(false);
    expect(
      shouldReplaceFoodDatabase({ kind: 'full', build: 'fooddb-20261209-1' }, 'fooddb-20270101-2'),
    ).toBe(true);
    expect(
      shouldReplaceFoodDatabase({ kind: 'full', build: 'fooddb-20261209-9' }, 'fooddb-20261209-10'),
    ).toBe(true);
    expect(isNewerFoodBuild('fooddb-20261209-1', 'sample')).toBe(true);
    expect(isNewerFoodBuild('fooddb-20261209-1', 'fooddb-20261209-1')).toBe(false);
  });
});