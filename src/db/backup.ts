import { BACKUP_KIND, TABLES, type BackupFile } from './backup-file';
import { userDatabase } from './user';

export { parseBackup, type BackupFile } from './backup-file';

export async function exportBackup(): Promise<BackupFile> {
  const db = await userDatabase();
  const tables = {} as BackupFile['tables'];
  for (const name of TABLES) {
    tables[name] = await db.getAllAsync<Record<string, unknown>>(`SELECT * FROM ${name}`);
  }
  return { kind: BACKUP_KIND, version: 1, exportedAt: new Date().toISOString(), tables };
}

export async function importBackup(backup: BackupFile): Promise<void> {
  const db = await userDatabase();
  await db.withTransactionAsync(async () => {
    for (const name of [...TABLES].reverse()) {
      await db.execAsync(`DELETE FROM ${name}`);
    }
    for (const name of TABLES) {
      for (const row of backup.tables[name]) {
        const keys = Object.keys(row);
        if (keys.length === 0) continue;
        const placeholders = keys.map(() => '?').join(', ');
        await db.runAsync(
          `INSERT INTO ${name} (${keys.join(', ')}) VALUES (${placeholders})`,
          ...keys.map((key) => row[key] as string | number | null),
        );
      }
    }
  });
}
