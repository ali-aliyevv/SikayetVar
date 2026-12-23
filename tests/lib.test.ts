import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { brandMood, faceOf } from "../lib/mood.ts";
import { findPrivate, isCardNumber, maskPrivate } from "../lib/privacy.ts";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { toCsv } from "../lib/csv.ts";
import { lastMonths, monthRange } from "../lib/month.ts";
import { MAP_BOX, REGIONS } from "../lib/regions.ts";
import { fold, openDatabase, slugify } from "../lib/schema.mjs";
import { duration, formatNumber } from "../lib/site.ts";

const kinds = (text: string) => findPrivate(text).map((m) => m.kind);

test("şəxsi məlumat tapılır", () => {
  assert.deepEqual(kinds("Kartım 4111 1111 1111 1111"), ["card"]);
  assert.deepEqual(kinds("Zəng edin: +994 50 123 45 67 və ya 0501234567"), ["phone", "phone"]);
  assert.deepEqual(kinds("ad.soyad@example.com"), ["email"]);
  assert.deepEqual(kinds("AZ21NABZ00000000137010001944"), ["iban"]);
  assert.deepEqual(kinds("FİN: 5ABC12D"), ["fin"]);
});

test("adi mətn şəxsi məlumat sayılmır", () => {
  assert.deepEqual(kinds("2024-cü ildə 1500 manata aldığım SAMSUNG telefon 3 gün işlədi. Sifariş 1234567890123."), []);
  assert.equal(isCardNumber("4111 1111 1111 1112"), false);
});

test("gizlədilən mətndə məlumat qalmır", () => {
  const masked = maskPrivate("Kart 4111 1111 1111 1111, tel 050 123 45 67.");
  assert.equal(masked, "Kart 41•• •••• •••• ••••, tel 05• ••• •• ••.");
  assert.deepEqual(kinds(masked), []);
});

test("axtarış Azərbaycan hərflərini nəzərə alır", () => {
  assert.equal(fold("ŞİKAYƏT"), fold("sikayet"));
  assert.equal(slugify("Nümunə Bank"), "numune-bank");
});

test("rəqəm və müddət dilə uyğun yazılır", () => {
  assert.deepEqual([formatNumber(1234567, "az"), formatNumber(1234567, "en")], ["1.234.567", "1,234,567"]);
  assert.deepEqual(duration(10), { unit: "underHour", count: 0 });
  assert.deepEqual(duration(5 * 3600000), { unit: "hours", count: 5 });
  assert.deepEqual(duration(72 * 3600000), { unit: "days", count: 3 });
});

test("əhval həmişə mövcud üzə düşür", () => {
  for (const level of [-3, 0, 2.4, 5, 99]) assert.match(faceOf(level).mouth, /^M\d/);
  assert.equal(brandMood(4, 4), 0);
  assert.equal(brandMood(4, 0), 5);
});

test("aylar Bakı vaxtı ilə başlayıb bitir", () => {
  assert.equal(monthRange("2026-13"), undefined);
  assert.equal(monthRange("../2026-12"), undefined);
  const december = monthRange("2026-12")!;
  assert.equal(new Date(december.from).toISOString(), "2026-11-30T20:00:00.000Z");
  assert.equal(new Date(december.to).toISOString(), "2026-12-31T20:00:00.000Z");
  // Bakıda artıq yanvardır, UTC-də hələ dekabr.
  assert.deepEqual(lastMonths(3, Date.parse("2026-12-31T21:00:00Z")).map((m) => m.month), ["2026-11", "2026-12", "2027-01"]);
});

test("CSV-də düstur işə düşmür", () => {
  assert.equal(toCsv([["=1+1", 'de "bu"', 5, null]]), '\ufeff"\'=1+1";"de ""bu""";"5";""\r\n');
});

test("rayonlar təkrarlanmır və xəritənin içindədir", () => {
  const [, , width, height] = MAP_BOX.split(" ").map(Number);
  assert.equal(new Set(REGIONS.map((r) => r.id)).size, REGIONS.length);
  for (const r of REGIONS) assert.ok(r.x > 0 && r.x < width && r.y > 0 && r.y < height, r.id);
});

test("köhnə baza məlumat itirmədən yenilənir", async () => {
  const file = path.join(mkdtempSync(path.join(tmpdir(), "sv-")), "kohne.db");
  const old = new DatabaseSync(file);
  old.exec(`CREATE TABLE brands (id INTEGER PRIMARY KEY, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, category TEXT NOT NULL);
    CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user', brand_id INTEGER, created_at INTEGER NOT NULL);
    INSERT INTO brands VALUES (1, 'Marka', 'marka', 'bank');
    INSERT INTO users VALUES (1, 'Ali', 'a@b.az', 'x', 'admin', NULL, 5), (2, 'Rep', 'r@b.az', 'y', 'brand', 1, 6);`);
  old.close();
  const before = process.env.DATABASE_PATH;
  process.env.DATABASE_PATH = file;
  const db = await openDatabase();
  if (before === undefined) delete process.env.DATABASE_PATH;
  else process.env.DATABASE_PATH = before;
  const users = (await db.execute("SELECT name, password_hash, role, created_at, notify_email, blocked_at, brand_owner FROM users ORDER BY id")).rows.map((u) => ({ ...u }));
  assert.deepEqual(users, [
    { name: "Ali", password_hash: "x", role: "admin", created_at: 5, notify_email: 1, blocked_at: null, brand_owner: 0 },
    { name: "Rep", password_hash: "y", role: "brand", created_at: 6, notify_email: 1, blocked_at: null, brand_owner: 1 },
  ]);
  assert.equal((await db.execute("SELECT plan FROM brands")).rows[0].plan, "free");
  db.close();
});

test("tərcümələrin açarları və dəyişənləri eynidir", () => {
  const load = (locale: string) => {
    const flat = new Map<string, string>();
    const walk = (node: object, path: string) => {
      for (const [key, value] of Object.entries(node)) typeof value === "string" ? flat.set(path + key, value) : walk(value, `${path}${key}.`);
    };
    walk(JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), "utf8")), "");
    return flat;
  };
  const variables = (text: string) => [...new Set(text.match(/\{(?!count\b)[a-z]+\}|<\w+>/g))].sort();
  const az = load("az");
  for (const locale of ["en", "ru"]) {
    const other = load(locale);
    assert.deepEqual([...other.keys()].sort(), [...az.keys()].sort());
    for (const [key, text] of az) assert.deepEqual(variables(other.get(key)!), variables(text), `${locale}: ${key}`);
  }
});
