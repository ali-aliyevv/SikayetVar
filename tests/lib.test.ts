import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { brandMood, faceOf } from "../lib/mood.ts";
import { findPrivate, isCardNumber, maskPrivate } from "../lib/privacy.ts";
import { fold, slugify } from "../lib/schema.mjs";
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
