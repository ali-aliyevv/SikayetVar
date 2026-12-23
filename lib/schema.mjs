// Bazanın sxemi. Həm sayt (lib/db.ts), həm də scripts/ altındakı skriptlər istifadə edir.
import path from "node:path";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { createClient } from "@libsql/client";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS brands (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','brand','admin')),
  brand_id INTEGER REFERENCES brands(id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS complaints (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  brand_id INTEGER NOT NULL REFERENCES brands(id),
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  search TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','answered','resolved')),
  hidden INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  mood INTEGER NOT NULL DEFAULT 3,
  resolved_at INTEGER,
  rating INTEGER
);
CREATE INDEX IF NOT EXISTS complaints_created ON complaints(created_at);
CREATE INDEX IF NOT EXISTS complaints_brand ON complaints(brand_id);
CREATE INDEX IF NOT EXISTS complaints_user ON complaints(user_id);
CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY,
  complaint_id INTEGER NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  official INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS comments_complaint ON comments(complaint_id);
CREATE TABLE IF NOT EXISTS supports (
  complaint_id INTEGER NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (complaint_id, user_id)
);
CREATE TABLE IF NOT EXISTS views (
  complaint_id INTEGER NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  visitor TEXT NOT NULL,
  PRIMARY KEY (complaint_id, visitor)
);
CREATE TABLE IF NOT EXISTS visits (
  day INTEGER NOT NULL,
  visitor TEXT NOT NULL,
  PRIMARY KEY (day, visitor)
);
CREATE TABLE IF NOT EXISTS login_attempts (
  email TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS login_attempts_email ON login_attempts(email, at);
CREATE TABLE IF NOT EXISTS tokens (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('verify','reset')),
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS images (
  id INTEGER PRIMARY KEY,
  complaint_id INTEGER NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  file TEXT NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS images_complaint ON images(complaint_id);
CREATE TABLE IF NOT EXISTS image_data (
  image_id INTEGER PRIMARY KEY REFERENCES images(id) ON DELETE CASCADE,
  data BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  complaint_id INTEGER NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  comment_id INTEGER REFERENCES comments(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  note TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  handled_at INTEGER
);
CREATE INDEX IF NOT EXISTS reports_waiting ON reports(handled_at, complaint_id);
CREATE TABLE IF NOT EXISTS follows (
  brand_id INTEGER NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (brand_id, user_id)
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  complaint_id INTEGER REFERENCES complaints(id) ON DELETE CASCADE,
  brand_id INTEGER REFERENCES brands(id) ON DELETE CASCADE,
  actor TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  read_at INTEGER
);
CREATE INDEX IF NOT EXISTS notifications_user ON notifications(user_id, created_at);
CREATE TABLE IF NOT EXISTS brand_invites (
  brand_id INTEGER NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (brand_id, user_id)
);
CREATE TABLE IF NOT EXISTS brand_requests (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('rep','pro')),
  brand_name TEXT NOT NULL,
  category TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  handled_at INTEGER
);
`;

// Köhnə bazaya sonradan əlavə olunan sütunlar. Mövcud məlumat olduğu kimi qalır.
const NEW_COLUMNS = {
  complaints: { mood: "INTEGER NOT NULL DEFAULT 3", resolved_at: "INTEGER", rating: "INTEGER", region: "TEXT" },
  users: {
    email_verified_at: "INTEGER",
    blocked_at: "INTEGER",
    notify_email: "INTEGER NOT NULL DEFAULT 1",
    locale: "TEXT NOT NULL DEFAULT 'az'",
    brand_owner: "INTEGER NOT NULL DEFAULT 0", // komandanı idarə edən nümayəndə
  },
  brands: { verified: "INTEGER NOT NULL DEFAULT 0", website: "TEXT", plan: "TEXT NOT NULL DEFAULT 'free'", plan_until: "INTEGER" },
};

/** @param {import("@libsql/client").Client} db */
async function addMissingColumns(db) {
  /** @param {{ execute: (sql: string) => Promise<import("@libsql/client").ResultSet> }} on */
  const missing = async (on) => {
    const changes = [];
    for (const [table, columns] of Object.entries(NEW_COLUMNS)) {
      const existing = (await on.execute(`PRAGMA table_info(${table})`)).rows.map((c) => c.name);
      for (const [name, type] of Object.entries(columns)) if (!existing.includes(name)) changes.push(`${table} ADD COLUMN ${name} ${type}`);
    }
    return changes;
  };
  if (!(await missing(db)).length) return;
  // Eyni anda iki proses açsa, sütunu yalnız birincisi əlavə edir.
  const tx = await db.transaction("write");
  try {
    for (const change of await missing(tx)) {
      await tx.execute(`ALTER TABLE ${change}`);
      // Əvvəlki nümayəndələri admin təyin edib, komandanı da onlar idarə edir.
      if (change.startsWith("users ADD COLUMN brand_owner")) await tx.execute("UPDATE users SET brand_owner = 1 WHERE role = 'brand'");
    }
    await tx.commit();
  } finally {
    tx.close();
  }
}

/** Kompüterdəki baza faylının yeri. */
export const databaseFile = () => process.env.DATABASE_PATH || path.join(/* turbopackIgnore: true */ process.cwd(), "data", "sikayetvar.db");

/** Turso ünvanı verilibsə baza internetdədir, yoxsa kompüterdəki fayldır. */
export const isRemote = () => !!process.env.TURSO_DATABASE_URL;

export async function openDatabase() {
  const url = process.env.TURSO_DATABASE_URL;
  // Render-in pulsuz diski hər dayananda silinir: baza orada açılsa, məlumat səssizcə itərdi.
  if (!url && process.env.RENDER) throw new Error("TURSO_DATABASE_URL verilməyib. Render ayarlarında Turso bazasının ünvanını yazın.");
  const file = databaseFile();
  if (!url) fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = createClient(url ? { url, authToken: process.env.TURSO_AUTH_TOKEN } : { url: pathToFileURL(file).href });
  if (!url) await db.executeMultiple("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;");
  await db.executeMultiple(SCHEMA);
  await addMissingColumns(db);
  return db;
}

/** "Şikayət" → "sikayet": axtarış həm "ş/ə/ı" ilə, həm də onlarsız işləsin.
 * @param {string} s */
export function fold(s) {
  return s
    .toLocaleLowerCase("az")
    .replace(/ə/g, "e")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** @param {string} s */
export function slugify(s) {
  return fold(s).replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
}
