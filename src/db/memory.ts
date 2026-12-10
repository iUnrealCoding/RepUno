type Row = Record<string, unknown>;

/** A small SQL stand-in so the web demo can render without wa-sqlite. */
export class MemoryDatabase {
  private tables = new Map<string, Row[]>();
  private version = 0;
  private nextId = 1;
  lastInsertRowId = 0;

  async execAsync(sql: string): Promise<void> {
    for (const part of sql.split(';')) {
      const statement = part.trim();
      if (statement) await this.runAsync(statement);
    }
  }

  async runAsync(sql: string, ...params: unknown[]): Promise<{ lastInsertRowId: number; changes: number }> {
    const text = normalize(sql);
    if (/^pragma (journal_mode|foreign_keys)/.test(text) || /^create index/.test(text)) {
      return { lastInsertRowId: this.lastInsertRowId, changes: 0 };
    }
    const setVersion = text.match(/^pragma user_version = (\d+)/);
    if (setVersion) {
      this.version = Number(setVersion[1]);
      return { lastInsertRowId: this.lastInsertRowId, changes: 0 };
    }
    const create = text.match(/^create table if not exists (\w+)/);
    if (create) {
      if (!this.tables.has(create[1])) this.tables.set(create[1], []);
      return { lastInsertRowId: this.lastInsertRowId, changes: 0 };
    }
    if (text.startsWith('insert into')) return this.insert(text, params);
    if (text.startsWith('delete from')) return this.remove(text, params);
    if (text.startsWith('update ')) return this.update(text, params);
    return { lastInsertRowId: this.lastInsertRowId, changes: 0 };
  }

  async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
    return this.query(sql, params) as T[];
  }

  async getFirstAsync<T>(sql: string, ...params: unknown[]): Promise<T | null> {
    return (this.query(sql, params)[0] as T | undefined) ?? null;
  }

  async withTransactionAsync(work: () => Promise<void>): Promise<void> {
    await work();
  }

  private query(sql: string, params: unknown[]): Row[] {
    const text = normalize(sql);
    if (text === 'pragma user_version') return [{ user_version: this.version }];
    const from = text.match(/\bfrom\s+(\w+)(?:\s+(\w+))?(?:\s+join\s+(\w+)\s+(\w+)\s+on\s+(\w+)\.(\w+)\s*=\s*(\w+)\.(\w+))?/i);
    if (!from) return [];
    let rows = this.project(from);
    const where = text.match(/\bwhere\s+(.+?)(?:\s+order by|\s+limit|$)/i);
    if (where) {
      const clauses = where[1].split(/\s+and\s+/i);
      rows = rows.filter((row) => {
        let index = 0;
        return clauses.every((clause) => {
        const isNull = clause.match(/^(?:\w+\.)?(\w+)\s+is\s+null$/);
        if (isNull) return row[isNull[1]] == null;
        const notNull = clause.match(/^(?:\w+\.)?(\w+)\s+is\s+not\s+null$/);
        if (notNull) return row[notNull[1]] != null;
        const cmp = clause.match(/^(?:\w+\.)?(\w+)\s*(=|<|>)\s*\?$/);
        if (!cmp) return true;
        const value = params[index++];
        const left = row[cmp[1]];
        if (cmp[2] === '=') return left === value;
        if (cmp[2] === '<') return Number(left) < Number(value);
        return Number(left) > Number(value);
        });
      });
    }
    const order = text.match(/\border by\s+(.+?)(?:\s+limit|$)/i);
    if (order) {
      const keys = order[1].split(',').map((part) => {
        const match = part.trim().match(/(?:\w+\.)?(\w+)(?:\s+(asc|desc))?/i);
        return { key: match?.[1] ?? '', desc: match?.[2]?.toLowerCase() === 'desc' };
      });
      rows = [...rows].sort((a, b) => {
        for (const key of keys) {
          const delta = String(a[key.key] ?? '').localeCompare(String(b[key.key] ?? ''), undefined, { numeric: true });
          if (delta !== 0) return key.desc ? -delta : delta;
        }
        return 0;
      });
    }
    const limit = text.match(/\blimit\s+(\d+)/i);
    if (limit) rows = rows.slice(0, Number(limit[1]));
    return this.select(text, rows);
  }

  private project(from: RegExpMatchArray): Row[] {
    const left = this.tables.get(from[1]) ?? [];
    if (!from[3]) return left;
    const right = this.tables.get(from[3]) ?? [];
    const leftAlias = from[2];
    const rightAlias = from[4];
    const leftKey = from[6] === leftAlias ? from[7] : from[6];
    const rightKey = from[6] === rightAlias ? from[7] : from[6];
    const joined: Row[] = [];
    for (const a of left) {
      for (const b of right) {
        if (a[leftKey] === b[rightKey]) joined.push({ ...b, ...a });
      }
    }
    return joined;
  }

  private select(text: string, rows: Row[]): Row[] {
    const list = text.match(/^select\s+(.+?)\s+from\s/)?.[1] ?? '*';
    if (list === '*') return rows;
    const count = list.match(/count\(\*\)\s+as\s+(\w+)/i);
    if (count) return [{ [count[1]]: rows.length }];
    const sum = list.match(/sum\((\w+)\)\s+as\s+(\w+)/i);
    if (sum) {
      const total = rows.reduce((acc, row) => acc + Number(row[sum[1]] ?? 0), 0);
      return [{ [sum[2]]: total }];
    }
    const maxPlus = list.match(/coalesce\(max\((\w+)\),\s*(-?\d+)\)\s*\+\s*1\s+as\s+(\w+)/i);
    if (maxPlus) {
      const max = rows.reduce((acc, row) => Math.max(acc, Number(row[maxPlus[1]] ?? maxPlus[2])), Number(maxPlus[2]));
      return [{ [maxPlus[3]]: max + 1 }];
    }
    const fields = list.split(',').map((part) => {
      const match = part.trim().match(/(?:\w+\.)?(\w+)(?:\s+as\s+(\w+))?/i);
      return { key: match?.[1] ?? '', alias: match?.[2] ?? match?.[1] ?? '' };
    });
    return rows.map((row) => {
      const out: Row = {};
      for (const field of fields) out[field.alias] = row[field.key];
      return out;
    });
  }

  private insert(text: string, params: unknown[]): { lastInsertRowId: number; changes: number } {
    const header = text.match(/^insert into (\w+)\s*\(([^)]+)\)\s*values\s*(.+)$/i);
    if (!header) return { lastInsertRowId: this.lastInsertRowId, changes: 0 };
    const table = header[1];
    const columns = header[2].split(',').map((column) => column.trim());
    const rows = this.tables.get(table) ?? [];
    this.tables.set(table, rows);
    let used = 0;
    const groups = header[3].match(/\((?:[^)(]+|\([^)]*\))*\)/g) ?? [];
    for (const group of groups) {
      const raw = splitArgs(group.slice(1, -1));
      const row: Row = {};
      raw.forEach((token, index) => {
        const column = columns[index];
        if (!column) return;
        if (token === '?') row[column] = params[used++] ?? null;
        else if (token === 'null') row[column] = null;
        else if (/^-?\d+(\.\d+)?$/.test(token)) row[column] = Number(token);
        else row[column] = token.replace(/^'|'$/g, '').replace(/''/g, "'");
      });
      if (row.id == null) row.id = this.nextId++;
      else this.nextId = Math.max(this.nextId, Number(row.id) + 1);
      this.lastInsertRowId = Number(row.id);
      rows.push(row);
    }
    return { lastInsertRowId: this.lastInsertRowId, changes: groups.length };
  }

  private remove(text: string, params: unknown[]): { lastInsertRowId: number; changes: number } {
    const match = text.match(/^delete from (\w+)(?:\s+where\s+(.+))?$/i);
    if (!match) return { lastInsertRowId: this.lastInsertRowId, changes: 0 };
    const rows = this.tables.get(match[1]) ?? [];
    if (!match[2]) {
      this.tables.set(match[1], []);
      return { lastInsertRowId: this.lastInsertRowId, changes: rows.length };
    }
    const kept = this.query(`select * from ${match[1]} where ${invert(match[2])}`, params);
    const drop = new Set(this.query(`select * from ${match[1]} where ${match[2]}`, params));
    this.tables.set(match[1], rows.filter((row) => ![...drop].includes(row)));
    return { lastInsertRowId: this.lastInsertRowId, changes: rows.length - kept.length };
  }

  private update(text: string, params: unknown[]): { lastInsertRowId: number; changes: number } {
    const match = text.match(/^update (\w+)\s+set\s+(.+?)\s+where\s+(.+)$/i);
    if (!match) return { lastInsertRowId: this.lastInsertRowId, changes: 0 };
    const rows = this.query(`select * from ${match[1]} where ${match[3]}`, params.slice(assignments(match[2]).length));
    const sets = assignments(match[2]);
    let used = 0;
    for (const row of rows) {
      for (const set of sets) row[set] = params[used++] ?? null;
    }
    return { lastInsertRowId: this.lastInsertRowId, changes: rows.length };
  }
}

function normalize(sql: string): string {
  return sql.replace(/\s+/g, ' ').trim().toLowerCase();
}

function splitArgs(value: string): string[] {
  return value.split(',').map((part) => part.trim().toLowerCase());
}

function assignments(value: string): string[] {
  return value.split(',').map((part) => part.split('=')[0]?.trim() ?? '');
}

function invert(where: string): string {
  return `not (${where})`;
}
