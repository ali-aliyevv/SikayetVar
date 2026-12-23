// npm run backup → internetdəki (Turso) bazanı şəkillərlə birlikdə data/backup/ qovluğuna endirir. Turso-da heç nə dəyişmir.
// Ünvan və açar .env.turso.local faylından oxunur. Geri yükləmək: npm run push-db -- data/backup/fayl.db (boş Turso bazasına).
import "./env.mjs";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createClient } from "@libsql/client";

// Girişlər və birdəfəlik linklər saxlanmır: geri yükləyəndə hamı yenidən daxil olur.
const SKIP = ["sessions", "login_attempts", "tokens"];
const IMAGES_AT_ONCE = 5;

const remote = createClient({ url: process.env.TURSO_DATABASE_URL ?? "", authToken: process.env.TURSO_AUTH_TOKEN, intMode: "bigint" });

const { rows: schema } = await remote
  .execute("SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT GLOB 'sqlite_*' AND name NOT GLOB 'libsql_*' ORDER BY type = 'table' DESC")
  .catch((error) => {
    console.error(`Turso bazasına qoşulmaq alınmadı. İnterneti və .env.turso.local faylındakı ünvanla açarı yoxlayın.\n(${error.message})`);
    process.exit(1);
  });
const tables = schema.filter((s) => s.type === "table" && !SKIP.includes(String(s.name))).map((s) => String(s.name));
if (!tables.includes("users")) {
  console.error("Turso bazası boşdur, nüsxə çıxarılmadı.");
  process.exit(1);
}

// Bir əməliyyatda oxunur ki, cədvəllər eyni ana aid olsun. Şəkillər böyükdür, ayrıca hissə-hissə gəlir.
const texts = tables.filter((t) => t !== "image_data");
const results = await remote.batch(texts.map((t) => `SELECT * FROM ${t}`), "read");

const folder = path.join(process.cwd(), "data", "backup");
fs.mkdirSync(folder, { recursive: true });
const now = new Date();
const two = (/** @type {number} */ n) => String(n).padStart(2, "0");
const stamp = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}_${two(now.getHours())}-${two(now.getMinutes())}-${two(now.getSeconds())}`;
const file = path.join(folder, `sikayetvar-${stamp}.db`);
const unfinished = `${file}.yarimciq`; // yarımçıq qalan nüsxə hazır kimi görünməsin

const local = new DatabaseSync(unfinished, { enableForeignKeyConstraints: false });
try {
  /** @param {string} table @param {import("@libsql/client").ResultSet} result */
  const save = (table, { columns, rows }) => {
    const insert = local.prepare(`INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`);
    for (const row of rows) {
      insert.run(...columns.map((c) => {
        const value = row[c];
        return value instanceof ArrayBuffer ? new Uint8Array(value) : /** @type {string | number | bigint | null} */ (value);
      }));
    }
  };

  local.exec("BEGIN");
  for (const { sql } of schema) local.exec(String(sql));
  texts.forEach((table, i) => save(table, results[i]));
  const ids = texts.includes("images") && tables.includes("image_data") ? results[texts.indexOf("images")].rows.map((r) => r.id) : [];
  for (let i = 0; i < ids.length; i += IMAGES_AT_ONCE) {
    const part = ids.slice(i, i + IMAGES_AT_ONCE);
    save("image_data", await remote.execute({ sql: `SELECT * FROM image_data WHERE image_id IN (${part.map(() => "?").join(", ")})`, args: part }));
  }
  local.exec("COMMIT");

  const count = (/** @type {string} */ from) => Number(local.prepare(`SELECT COUNT(*) AS n FROM ${from}`).get()?.n);
  if (local.prepare("PRAGMA integrity_check").get()?.integrity_check !== "ok" || local.prepare("PRAGMA foreign_key_check").all().length)
    throw new Error("Nüsxə yoxlamadan keçmədi.");
  for (const table of tables) if (count(table)) console.log(`${table}: ${count(table)}`);
  const lost = ids.length - count("image_data");
  if (lost) console.warn(`Diqqət: ${lost} şəklin faylı tapılmadı (nüsxə çıxarılan anda silinmiş ola bilər).`);
  local.close();
  fs.renameSync(unfinished, file);
} catch (error) {
  if (local.isOpen) local.close();
  fs.rmSync(unfinished, { force: true });
  throw error;
} finally {
  remote.close();
}
console.log(`\nNüsxə hazırdır (${(fs.statSync(file).size / 1024 / 1024).toFixed(1)} MB): ${file}`);
console.log("İçində istifadəçilərin e-poçtları var: başqa adama göndərməyin. Bir surətini başqa yerdə də saxlayın (məsələn, fleş kartda).");
