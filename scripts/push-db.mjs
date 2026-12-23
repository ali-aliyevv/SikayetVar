// npm run push-db → kompüterdəki bazanı boş Turso bazasına köçürür. Nümunə məlumat köçürülmür, kompüterdəki fayl dəyişmir.
// Ehtiyat nüsxədən geri yükləmək üçün faylı göstərin: npm run push-db -- data/backup/fayl.db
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

const file = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? databaseFile();
if (!fs.existsSync(file)) stop(`Baza tapılmadı: ${file}`);
const local = createClient({ url: pathToFileURL(file).href });
const localHas = (table) => count(local, `sqlite_master WHERE type = 'table' AND name = '${table}'`);
const remote = await openDatabase();
for (const table of TABLES)
  if (await count(remote, table)) stop(`Turso bazası boş deyil ("${table}" cədvəlində məlumat var). Üstünə yazılmadı.`);

const statements = [];
for (const table of TABLES) {
  if (table === "image_data" || !(await localHas(table))) continue; // şəkillər aşağıda; köhnə bazada cədvəl olmaya bilər
  const { columns, rows } = await local.execute(`SELECT * FROM ${table}`);
  if (table === "users" && !columns.includes("brand_owner")) stop("Baza köhnə versiyadadır. Əvvəlcə saytı bir dəfə açın: npm run dev");
  const sql = `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`;
  for (const row of rows) statements.push({ sql, args: columns.map((c) => (Number.isSafeInteger(row[c]) ? BigInt(row[c]) : row[c])) });
}
await removeDemo({ execute: async (sql) => statements.push({ sql, args: [] }) });

// Hamısı bir əməliyyatdır: yarımçıq qalsa, Turso bazası boş qalır.
await remote.batch(statements, "write");

// Şəkillər böyükdür, bir-bir göndərilir. Nümunə şikayətlərin şəkilləri artıq silinib, onlar buraxılır.
if (await localHas("image_data")) {
  for (const { image_id } of (await local.execute("SELECT image_id FROM image_data")).rows) {
    const { data } = (await local.execute({ sql: "SELECT data FROM image_data WHERE image_id = ?", args: [image_id] })).rows[0];
    const id = BigInt(Number(image_id));
    await remote.execute({ sql: "INSERT INTO image_data (image_id, data) SELECT ?, ? WHERE EXISTS (SELECT 1 FROM images WHERE id = ?)", args: [id, data, id] });
  }
}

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
