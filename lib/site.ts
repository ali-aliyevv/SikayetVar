// Kateqoriyaların adları messages/*.json fayllarındadır, ikonları isə components/icons/CategoryIcon.tsx-də.
export const CATEGORIES = ["bank", "elektronika", "tibb", "catdirilma", "market", "yemek", "mobil-operator", "taksi"] as const;
export type Category = (typeof CATEGORIES)[number];
export const isCategory = (value: string): value is Category => (CATEGORIES as readonly string[]).includes(value);

export const STATUSES = ["open", "answered", "resolved"] as const;
export type Status = (typeof STATUSES)[number];
export const isStatus = (value: string): value is Status => (STATUSES as readonly string[]).includes(value);

export const REPORT_REASONS = ["insult", "false", "private", "spam", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const MAX_IMAGES = 4;
/** Pro paketdə markanın komandasında ola bilən əməkdaş sayı. */
export const TEAM_LIMIT = 5;

// Qaydalar və məxfilik səhifələrində göstərilən əlaqə e-poçtu; boş olanda göstərilmir.
export const CONTACT_EMAIL = "";

// Sosial şəbəkə səhifələri açılanda linkləri bura yazın; boş olanda ikon link olmur.
export const SOCIAL = { instagram: "", facebook: "", twitter: "" };

// Saytın ünvanı: paylaşılan linklərin şəkli və sitemap üçün lazımdır. Render öz ünvanını özü verir.
export const SITE_URL = process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:3000";

const SEPARATOR = { az: ".", en: ",", ru: "\u00a0" };
export const formatNumber = (n: number, locale: keyof typeof SEPARATOR) =>
  String(n).replace(/\B(?=(\d{3})+$)/g, SEPARATOR[locale]);

/** Tərcümədə həm say (cəm forması üçün), həm də formatlanmış rəqəm lazımdır. */
export const counted = (count: number, locale: keyof typeof SEPARATOR) => ({ count, n: formatNumber(count, locale) });

export const initial = (name: string) => (name.trim()[0] ?? "?").toLocaleUpperCase("az");

const HOUR = 60 * 60 * 1000;
/** Müddəti oxunaqlı vahidə çevirir: bir saatdan az, saatla və ya günlə. */
export function duration(ms: number): { unit: "underHour" | "hours" | "days"; count: number } {
  if (ms < HOUR) return { unit: "underHour", count: 0 };
  const hours = Math.round(ms / HOUR);
  return hours < 36 ? { unit: "hours", count: hours } : { unit: "days", count: Math.round(hours / 24) };
}
