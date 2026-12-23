// Bazanın sxemi. Həm sayt (lib/db.ts), həm də scripts/ altındakı skriptlər istifadə edir.
import path from "node:path";
import fs from "node:fs";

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

/** @param {any} db */
function addMissingColumns(db) {
  const missing = () =>
    Object.entries(NEW_COLUMNS).flatMap(([table, columns]) => {
      const existing = db.prepare(`PRAGMA table_info(${table})`).all().map((/** @type {any} */ c) => c.name);
      return Object.entries(columns).filter(([name]) => !existing.includes(name)).map(([name, type]) => `${table} ADD COLUMN ${name} ${type}`);
    });
  if (!missing().length) return;
  // Eyni anda iki proses açsa, sütunu yalnız birincisi əlavə edir.
  db.exec("BEGIN IMMEDIATE");
  for (const change of missing()) {
    db.exec(`ALTER TABLE ${change}`);
    // Əvvəlki nümayəndələri admin təyin edib, komandanı da onlar idarə edir.
    if (change.startsWith("users ADD COLUMN brand_owner")) db.exec("UPDATE users SET brand_owner = 1 WHERE role = 'brand'");
  }
  db.exec("COMMIT");
}

/** Baza faylının yeri. Yüklənən şəkillər də onun yanındadır. */
export const databaseFile = () => process.env.DATABASE_PATH || path.join(process.cwd(), "data", "sikayetvar.db");

export function openDatabase() {
  // getBuiltinModule: "node:sqlite" modulunu paketləyici tanımadığı üçün birbaşa import edilmir.
  const sqlite = /** @type {any} */ (process).getBuiltinModule?.("node:sqlite");
  if (!sqlite) throw new Error("ŞikayətVar üçün Node.js 22.13 və ya daha yeni versiya lazımdır.");
  const file = databaseFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new sqlite.DatabaseSync(file);
  db.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA);
  addMissingColumns(db);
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
