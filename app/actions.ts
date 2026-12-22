"use server";

import { revalidatePath } from "next/cache";
import { currentUser, endSession, go, hashPassword, requireUser, safeNext, startSession, verifyPassword } from "@lib/auth";
import { get, run, transaction } from "@lib/db";
import { findPrivate } from "@lib/privacy";
import { complaintById } from "@lib/queries";
import { fold, slugify } from "@lib/schema.mjs";
import { isCategory } from "@lib/site";

// Xətanın özü yox, kodu qaytarılır: mətni forma öz dilində göstərir (messages/*.json, "Errors").
export type ErrorCode =
  | "name" | "email" | "password" | "emailTaken" | "tooManyLogins" | "badLogin"
  | "brand" | "category" | "title" | "body" | "cardInText" | "tooManyComplaints"
  | "comment" | "tooManyComments" | "noPermission" | "userNotFound" | "adminAsBrand" | "brandNotFound";
export type FormState = { error: ErrorCode } | null;

const HOUR = 60 * 60 * 1000;
const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const count = (sql: string, ...params: (string | number)[]) => get<{ n: number }>(sql, ...params)!.n;
const refreshEverything = () => revalidatePath("/", "layout");

/** 1–5 arası tam ədəd, başqa hər şey üçün ehtiyat dəyər. */
function scale(form: FormData, key: string, fallback: number) {
  const n = Number(form.get(key));
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : fallback;
}

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const name = text(form, "name");
  const email = text(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  if (name.length < 2 || name.length > 40) return { error: "name" };
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "email" };
  if (password.length < 8 || password.length > 200) return { error: "password" };

  const hash = await hashPassword(password);
  if (get("SELECT 1 FROM users WHERE email = ?", email)) return { error: "emailTaken" };
  const { id } = run(
    "INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
    name, email, hash, Date.now()
  );
  await startSession(id);
  refreshEverything();
  return go(safeNext(form.get("next")));
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email").toLowerCase().slice(0, 200);
  const password = String(form.get("password") ?? "").slice(0, 200);
  run("DELETE FROM login_attempts WHERE at < ?", Date.now() - HOUR / 4);
  if (count("SELECT COUNT(*) AS n FROM login_attempts WHERE email = ?", email) >= 10) return { error: "tooManyLogins" };

  // Cəhd yoxlamadan əvvəl yazılır ki, paralel sorğular limiti keçə bilməsin.
  run("INSERT INTO login_attempts VALUES (?, ?)", email, Date.now());
  const user = get<{ id: number; password_hash: string }>("SELECT id, password_hash FROM users WHERE email = ?", email);
  if (!(await verifyPassword(password, user?.password_hash)) || !user) return { error: "badLogin" };

  run("DELETE FROM login_attempts WHERE email = ?", email);
  await startSession(user.id);
  refreshEverything();
  return go(safeNext(form.get("next")));
}

export async function logout() {
  await endSession();
  refreshEverything();
  await go("/");
}

export async function createComplaint(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/sikayet-yaz");
  const brandName = text(form, "brand").replace(/\s+/g, " ");
  const category = text(form, "category");
  const title = text(form, "title");
  const body = text(form, "body");
  const slug = slugify(brandName);
  if (!slug || brandName.length < 2 || brandName.length > 60) return { error: "brand" };
  if (!isCategory(category)) return { error: "category" };
  if (title.length < 10 || title.length > 120) return { error: "title" };
  if (body.length < 30 || body.length > 5000) return { error: "body" };
  if (findPrivate(`${title}\n${body}`).some((m) => m.kind === "card")) return { error: "cardInText" };
  if (count("SELECT COUNT(*) AS n FROM complaints WHERE user_id = ? AND created_at > ?", user.id, Date.now() - 24 * HOUR) >= 10)
    return { error: "tooManyComplaints" };

  const id = transaction(() => {
    const brand = get<{ id: number; name: string }>("SELECT id, name FROM brands WHERE slug = ?", slug);
    const brandId = brand?.id ?? run("INSERT INTO brands (name, slug, category) VALUES (?, ?, ?)", brandName, slug, category).id;
    return run(
      "INSERT INTO complaints (user_id, brand_id, category, title, body, search, mood, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      user.id, brandId, category, title, body, fold(`${brand?.name ?? brandName} ${title} ${body}`), scale(form, "mood", 3), Date.now()
    ).id;
  });
  refreshEverything();
  return go(`/sikayetler/${id}`);
}

/** İstifadəçinin görə bildiyi şikayəti qaytarır; gizlədilibsə yalnız admin üçün. */
async function visibleComplaint(form: FormData) {
  const id = Number(form.get("id"));
  const user = await requireUser(Number.isSafeInteger(id) ? `/sikayetler/${id}` : "/");
  const complaint = Number.isSafeInteger(id) ? complaintById(id) : undefined;
  if (!complaint || (complaint.hidden && user.role !== "admin")) return go("/sikayetler");
  return { user, complaint };
}

export async function addComment(_: FormState, form: FormData): Promise<FormState> {
  const { user, complaint } = await visibleComplaint(form);
  const body = text(form, "body");
  if (body.length < 2 || body.length > 2000) return { error: "comment" };
  if (findPrivate(body).some((m) => m.kind === "card")) return { error: "cardInText" };
  if (count("SELECT COUNT(*) AS n FROM comments WHERE user_id = ? AND created_at > ?", user.id, Date.now() - HOUR) >= 30)
    return { error: "tooManyComments" };

  const official = user.role === "brand" && user.brand_id === complaint.brand_id;
  run(
    "INSERT INTO comments (complaint_id, user_id, body, official, created_at) VALUES (?, ?, ?, ?, ?)",
    complaint.id, user.id, body, official ? 1 : 0, Date.now()
  );
  if (official) run("UPDATE complaints SET status = 'answered' WHERE id = ? AND status = 'open'", complaint.id);
  refreshEverything();
  return null;
}

export async function toggleSupport(form: FormData) {
  const { user, complaint } = await visibleComplaint(form);
  if (complaint.user_id === user.id) return;
  const removed = run("DELETE FROM supports WHERE complaint_id = ? AND user_id = ?", complaint.id, user.id).changes;
  if (!removed) run("INSERT INTO supports VALUES (?, ?)", complaint.id, user.id);
  refreshEverything();
}

export async function resolveComplaint(form: FormData) {
  const { user, complaint } = await visibleComplaint(form);
  if (complaint.user_id !== user.id) return;
  run(
    "UPDATE complaints SET status = 'resolved', resolved_at = ?, rating = ? WHERE id = ? AND status <> 'resolved'",
    Date.now(), scale(form, "rating", 5), complaint.id
  );
  refreshEverything();
}

export async function reopenComplaint(form: FormData) {
  const { user, complaint } = await visibleComplaint(form);
  if (complaint.user_id !== user.id) return;
  run(
    `UPDATE complaints SET resolved_at = NULL, rating = NULL, status = CASE
       WHEN EXISTS (SELECT 1 FROM comments WHERE complaint_id = complaints.id AND official = 1) THEN 'answered'
       ELSE 'open' END WHERE id = ?`,
    complaint.id
  );
  refreshEverything();
}

export async function deleteComplaint(form: FormData) {
  const { user, complaint } = await visibleComplaint(form);
  if (complaint.user_id !== user.id) return;
  run("DELETE FROM complaints WHERE id = ?", complaint.id);
  refreshEverything();
  await go("/profil");
}

export async function deleteComment(form: FormData) {
  const user = await currentUser();
  if (!user) return;
  run("DELETE FROM comments WHERE id = ? AND (user_id = ? OR ?)", Number(form.get("commentId")) || 0, user.id, user.role === "admin" ? 1 : 0);
  refreshEverything();
}

export async function toggleHidden(form: FormData) {
  if ((await currentUser())?.role !== "admin") return;
  run("UPDATE complaints SET hidden = 1 - hidden WHERE id = ?", Number(form.get("id")) || 0);
  refreshEverything();
}

export async function assignBrand(_: FormState, form: FormData): Promise<FormState> {
  if ((await currentUser())?.role !== "admin") return { error: "noPermission" };
  const user = get<{ id: number; role: string }>("SELECT id, role FROM users WHERE email = ?", text(form, "email").toLowerCase());
  if (!user) return { error: "userNotFound" };
  if (user.role === "admin") return { error: "adminAsBrand" };
  const brandId = Number(form.get("brand")) || null;
  if (brandId && !get("SELECT 1 FROM brands WHERE id = ?", brandId)) return { error: "brandNotFound" };
  run("UPDATE users SET role = ?, brand_id = ? WHERE id = ?", brandId ? "brand" : "user", brandId, user.id);
  refreshEverything();
  return null;
}
