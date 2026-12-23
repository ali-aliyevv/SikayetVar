import { get } from "@lib/db";

// Xətanın özü yox, kodu qaytarılır: mətni forma öz dilində göstərir (messages/*.json, "Errors").
export type ErrorCode =
  | "name" | "email" | "password" | "emailTaken" | "tooManyLogins" | "badLogin" | "blocked" | "terms"
  | "brand" | "category" | "title" | "body" | "cardInText" | "tooManyComplaints" | "image" | "imageCount" | "unverified"
  | "comment" | "tooManyComments" | "noPermission" | "userNotFound" | "adminAsBrand" | "brandNotFound"
  | "linkExpired" | "mailOff" | "tooManyReports" | "brandTaken" | "website" | "message" | "requestWaiting" | "notRep" | "teamFull";
export type FormState = { error?: ErrorCode; done?: true } | null;

export const HOUR = 60 * 60 * 1000;
export const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
export const number = (form: FormData, key: string) => {
  const n = Number(form.get(key));
  return Number.isSafeInteger(n) ? n : 0;
};
export const count = async (sql: string, ...params: (string | number)[]) => (await get<{ n: number }>(sql, ...params))!.n;
export const validEmail = (email: string) => email.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
