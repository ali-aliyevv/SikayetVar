import { AsyncLocalStorage } from "node:async_hooks";
import type { Client, Transaction } from "@libsql/client";
import { isRemote, openDatabase } from "@lib/schema.mjs";

type Param = string | number | null | Uint8Array;

// Dev rejimində hər yenilənmədə yeni bağlantı açılmasın deyə globalThis-də saxlanılır.
const store = globalThis as unknown as { sikayetvarDb?: Promise<Client>; sikayetvarQueue?: Promise<unknown> };

const client = () =>
  (store.sikayetvarDb ??= openDatabase().catch((error) => {
    store.sikayetvarDb = undefined; // baza bir anlıq cavab verməyibsə, növbəti sorğu yenidən cəhd edir
    throw error;
  }));

// transaction() içindəki all/get/run çağırışları özü həmin əməliyyata düşür.
const current = new AsyncLocalStorage<Transaction>();

async function execute(sql: string, params: Param[]) {
  const target = current.getStore() ?? (await client());
  // Tam ədədlər BigInt kimi gedir, yoxsa Turso-ya kəsr ədəd kimi göndərilir.
  return target.execute({ sql, args: params.map((p) => (Number.isSafeInteger(p) ? BigInt(p as number) : p)) });
}

/** Lokal faylda yazmalar növbə ilə gedir: eyni prosesdə iki bağlantı bir-birini kilidləməsin. Turso bunu özü edir. */
function inTurn<T>(write: () => Promise<T>): Promise<T> {
  if (isRemote() || current.getStore()) return write();
  const result = (store.sikayetvarQueue ?? Promise.resolve()).then(write);
  store.sikayetvarQueue = result.catch(() => {});
  return result;
}

export async function all<T>(sql: string, ...params: Param[]): Promise<T[]> {
  return (await execute(sql, params)).rows.map((row) => ({ ...row }) as T);
}

export async function get<T>(sql: string, ...params: Param[]): Promise<T | undefined> {
  return (await all<T>(sql, ...params))[0];
}

export const run = (sql: string, ...params: Param[]): Promise<{ id: number; changes: number }> =>
  inTurn(async () => {
    const r = await execute(sql, params);
    return { id: Number(r.lastInsertRowid ?? 0), changes: r.rowsAffected };
  });

/** Ya hamısı yazılır, ya heç biri. İçində yalnız baza işi olsun: açıq əməliyyat başqa yazmaları gözlədir. */
export function transaction<T>(fn: () => Promise<T>): Promise<T> {
  if (current.getStore()) return fn();
  return inTurn(async () => {
    const tx = await (await client()).transaction("write");
    try {
      const result = await current.run(tx, fn);
      await tx.commit();
      return result;
    } finally {
      tx.close(); // commit olmayıbsa geri qaytarır
    }
  });
}
