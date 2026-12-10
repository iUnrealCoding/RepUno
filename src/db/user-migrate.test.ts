import { USER_SCHEMA_VERSION, migrationSql, versionsToApply } from './user-migrate';

describe('user database migrations', () => {
  it('applies version 1 on a new log and nothing when the log is current', () => {
    expect(versionsToApply(0, USER_SCHEMA_VERSION)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(migrationSql(5)).toContain('CREATE TABLE IF NOT EXISTS achievements');
    expect(migrationSql(6)).toContain('CREATE TABLE IF NOT EXISTS reminders');
    expect(versionsToApply(1, USER_SCHEMA_VERSION)).toEqual([2, 3, 4, 5, 6, 7]);
    expect(migrationSql(7)).toContain('CREATE TABLE IF NOT EXISTS water_logs');
    expect(migrationSql(7)).toContain('CREATE TABLE IF NOT EXISTS meal_templates');
    expect(migrationSql(7)).toContain('CREATE TABLE IF NOT EXISTS health_samples');
    expect(migrationSql(3)).toContain('CREATE TABLE IF NOT EXISTS body_weight');
    expect(migrationSql(4)).toContain('CREATE TABLE IF NOT EXISTS checkins');
    expect(migrationSql(3)).toContain('CREATE TABLE IF NOT EXISTS progress_photos');
    expect(versionsToApply(USER_SCHEMA_VERSION, USER_SCHEMA_VERSION)).toEqual([]);
    expect(versionsToApply(USER_SCHEMA_VERSION + 1, USER_SCHEMA_VERSION)).toEqual([]);
    expect(migrationSql(1)).toContain('CREATE TABLE IF NOT EXISTS entries');
    expect(migrationSql(1)).toContain('CREATE TABLE IF NOT EXISTS setting');
    expect(migrationSql(2)).toContain('CREATE TABLE IF NOT EXISTS custom_exercises');
    expect(migrationSql(2)).toContain('CREATE TABLE IF NOT EXISTS workout_sets');
    expect(migrationSql(2)).not.toContain('ALTER TABLE');
  });
});
