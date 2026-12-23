import { cache } from "react";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { hasLocale } from "next-intl";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { getPathname } from "@i18n/navigation";
import { routing } from "@i18n/routing";
import { get, run } from "@lib/db";

const COOKIE = "sv_session";
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;

export type User = {
  id: number;
  name: string;
  email: string;
  role: "user" | "brand" | "admin";
  brand_id: number | null;
  brand_owner: number;
  email_verified_at: number | null;
  notify_email: number;
};

const derive = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, (err, key) => (err ? reject(err) : resolve(key)))
  );

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await derive(password, salt)).toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string | undefined) {
  // İstifadəçi tapılmasa da eyni hesablama aparılır ki, cavab müddəti e-poçtun mövcudluğunu bildirməsin.
  const [salt, hash] = (stored ?? "").split(":");
  const key = await derive(password, salt || "-");
  const expected = Buffer.from(hash ?? "", "hex");
  return expected.length === key.length && timingSafeEqual(key, expected);
}

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function startSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  await run("DELETE FROM sessions WHERE expires_at < ?", Date.now());
  await run("INSERT INTO sessions VALUES (?, ?, ?)", hashToken(token), userId, Date.now() + SESSION_MS);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MS / 1000,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await run("DELETE FROM sessions WHERE token_hash = ?", hashToken(token));
  jar.delete(COOKIE);
}

export const currentUser = cache(async (): Promise<User | undefined> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return undefined;
  return await get<User>(
    `SELECT u.id, u.name, u.email, u.role, u.brand_id, u.brand_owner, u.email_verified_at, u.notify_email FROM sessions s
     JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ? AND u.blocked_at IS NULL`,
    hashToken(token),
    Date.now()
  );
});

/** Sorğunun dili. proxy.ts bu başlığı hər sorğuya yazır, server əməliyyatlarında da işləyir. */
export async function requestLocale() {
  const value = (await headers()).get("x-next-intl-locale");
  return hasLocale(routing.locales, value) ? value : routing.defaultLocale;
}

/** İstifadəçini öz dilində qalmaqla başqa səhifəyə yönləndirir. */
export async function go(href: string): Promise<never> {
  redirect(getPathname({ href, locale: await requestLocale() }));
}

export async function requireUser(next: string): Promise<User> {
  return (await currentUser()) ?? go(`/giris?next=${encodeURIComponent(next)}`);
}

/** Admin səhifələri başqaları üçün mövcud deyil. */
export async function requireAdmin(): Promise<User> {
  const user = await currentUser();
  if (user?.role !== "admin") notFound();
  return user;
}

/** Markanın nümayəndəsi və markası; nümayəndə deyilsə markalar üçün səhifəyə aparır. */
export async function requireRep(): Promise<User & { brand_id: number }> {
  const user = await requireUser("/kabinet");
  if (user.role !== "brand" || !user.brand_id) return go("/markalar-ucun");
  return { ...user, brand_id: user.brand_id };
}

/** Yalnız saytın öz daxili ünvanlarına yönləndirməyə icazə verir. */
export function safeNext(value: unknown) {
  return typeof value === "string" && /^\/(?![/\\])[^\s\\]*$/.test(value) ? value : "/";
}
