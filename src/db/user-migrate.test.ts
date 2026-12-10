import { USER_SCHEMA_VERSION, migrationSql, versionsToApply } from './user-migrate';

describe('user database migrations', () => {
  it('applies version 1 on a new log and nothing when the log is current', () => {
    expect(versionsToApply(0, USER_SCHEMA_VERSION)).toEqual([1]);
    expect(versionsToApply(USER_SCHEMA_VERSION, USER_SCHEMA_VERSION)).toEqual([]);
    expect(versionsToApply(USER_SCHEMA_VERSION + 1, USER_SCHEMA_VERSION)).toEqual([]);
    expect(migrationSql(1)).toContain('CREATE TABLE IF NOT EXISTS entries');
    expect(migrationSql(1)).toContain('CREATE TABLE IF NOT EXISTS setting');
  });
});
