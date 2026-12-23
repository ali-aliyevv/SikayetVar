// npm run push-db → kompüterdəki bazanı boş Turso bazasına köçürür. Nümunə məlumat köçürülmür, kompüterdəki fayl dəyişmir.
// Ünvan və açar .env.turso.local faylından oxunur.
import "./env.mjs";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { createClient } from "@libsql/client";
import { databaseFile, openDatabase } from "../lib/schema.mjs";
import { removeDemo } from "./demo.mjs";

// Bir-birinə istinad edən cədvəllər sıra ilə. Girişlər və birdəfəlik linklər köçürülmür: hamı yenidən daxil olur.
const TABLES = ["brands", "users", "complaints", "comments", "supports", "views", "visits", "images", "image_data", "reports", "follows", "notifications", "brand_invites", "brand_requests"];

/** @param {string} message @returns {never} */
const stop = (message) => {
  console.error(message);
  process.exit(1);
};
const count = async (db, from) => Number((await db.execute(`SELECT COUNT(*) AS n FROM ${from}`)).rows[0].n);

const file = databaseFile();
if (!fs.existsSync(file)) stop(`Baza tapılmadı: ${file}`);
const local = createClient({ url: pathToFileURL(file).href });
const remote = await openDatabase();
for (const table of TABLES)
  if (await count(remote, table)) stop(`Turso bazası boş deyil ("${table}" cədvəlində məlumat var). Üstünə yazılmadı.`);

const statements = [];
for (const table of TABLES) {
  if (!(await count(local, `sqlite_master WHERE type = 'table' AND name = '${table}'`))) continue; // köhnə bazada hələ yoxdur
  const { columns, rows } = await local.execute(`SELECT * FROM ${table}`);
  if (table === "users" && !columns.includes("brand_owner")) stop("Baza köhnə versiyadadır. Əvvəlcə saytı bir dəfə açın: npm run dev");
  const sql = `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`;
  for (const row of rows) statements.push({ sql, args: columns.map((c) => (Number.isSafeInteger(row[c]) ? BigInt(row[c]) : row[c])) });
}
await removeDemo({ execute: async (sql) => statements.push({ sql, args: [] }) });

// Hamısı bir əməliyyatdır: yarımçıq qalsa, Turso bazası boş qalır.
await remote.batch(statements, "write");

const REAL = "users u WHERE u.email NOT LIKE '%@demo.invalid'";
const expected = { users: await count(local, REAL), complaints: await count(local, `complaints WHERE user_id IN (SELECT id FROM ${REAL})`) };
for (const [table, n] of Object.entries(expected)) {
  const copied = await count(remote, table);
  if (copied !== n) stop(`"${table}" cədvəlində say uyğun gəlmir: kompüterdə ${n}, Turso-da ${copied}.`);
}
for (const table of TABLES) {
  const n = await count(remote, table);
  if (n) console.log(`${table}: ${n}`);
}
remote.close();
local.close();
console.log("Baza köçürüldü.");
