import { openDatabase } from "@lib/schema.mjs";

type Param = string | number | null;

// Dev rejimində hər yenilənmədə yeni bağlantı açılmasın deyə globalThis-də saxlanılır.
const store = globalThis as unknown as { sikayetvarDb?: any };
const db = () => (store.sikayetvarDb ??= openDatabase());

export function all<T>(sql: string, ...params: Param[]): T[] {
  return db().prepare(sql).all(...params).map((row: object) => ({ ...row }));
}

export function get<T>(sql: string, ...params: Param[]): T | undefined {
  const row = db().prepare(sql).get(...params);
  return row && { ...row };
}

export function run(sql: string, ...params: Param[]): { id: number; changes: number } {
  const r = db().prepare(sql).run(...params);
  return { id: Number(r.lastInsertRowid), changes: Number(r.changes) };
}

export function transaction<T>(fn: () => T): T {
  db().exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db().exec("COMMIT");
    return result;
  } catch (e) {
    db().exec("ROLLBACK");
    throw e;
  }
}
