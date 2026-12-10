import { accountRole, usernameKey } from './role';

describe('account role', () => {
  it('keeps trainer and admin and treats everything else as a user', () => {
    expect(accountRole('admin')).toBe('admin');
    expect(accountRole('trainer')).toBe('trainer');
    expect(accountRole('owner')).toBe('user');
    expect(usernameKey('  Ada ')).toBe('ada');
  });
});
