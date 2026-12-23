"use server";

import { revalidatePath } from "next/cache";
import { mailToken } from "@lib/tokens";
import { currentUser, endSession, go, hashPassword, requestLocale, requireUser, safeNext, startSession, verifyPassword } from "@lib/auth";
import { all, get, run, transaction } from "@lib/db";
import { count, type FormState, HOUR, number, text, validEmail } from "@lib/form";
import { removeImages, saveImage, type SavedImage } from "@lib/images";
import { mailReady } from "@lib/mail";
import { notify, noticeFollowers, noticeSupport, repsOf } from "@lib/notify";
import { findPrivate } from "@lib/privacy";
import { complaintById } from "@lib/queries";
import { isRegion } from "@lib/regions";
import { fold, slugify } from "@lib/schema.mjs";
import { isCategory, MAX_IMAGES, REPORT_REASONS } from "@lib/site";

const refreshEverything = () => revalidatePath("/", "layout");
/** Poçt xidməti qoşulubsa, yazmaq üçün e-poçt təsdiqlənməlidir. */
const mustVerify = (user: { email_verified_at: number | null }) => mailReady && !user.email_verified_at;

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
  if (!validEmail(email)) return { error: "email" };
  if (password.length < 8 || password.length > 200) return { error: "password" };
  if (!form.get("terms")) return { error: "terms" };

  const hash = await hashPassword(password);
  if (get("SELECT 1 FROM users WHERE email = ?", email)) return { error: "emailTaken" };
  const { id } = run(
    "INSERT INTO users (name, email, password_hash, locale, created_at) VALUES (?, ?, ?, ?, ?)",
    name, email, hash, await requestLocale(), Date.now()
  );
  await startSession(id);
  await mailToken(id, "verify");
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
  const user = get<{ id: number; password_hash: string; blocked_at: number | null }>("SELECT id, password_hash, blocked_at FROM users WHERE email = ?", email);
  if (!(await verifyPassword(password, user?.password_hash)) || !user) return { error: "badLogin" };

  run("DELETE FROM login_attempts WHERE email = ?", email);
  if (user.blocked_at) return { error: "blocked" };
  run("UPDATE users SET locale = ? WHERE id = ?", await requestLocale(), user.id); // məktublar bu dildə gedir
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
  const region = text(form, "region");
  const uploads = form.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  const slug = slugify(brandName);
  if (mustVerify(user)) return { error: "unverified" };
  if (!slug || brandName.length < 2 || brandName.length > 60) return { error: "brand" };
  if (!isCategory(category)) return { error: "category" };
  if (title.length < 10 || title.length > 120) return { error: "title" };
  if (body.length < 30 || body.length > 5000) return { error: "body" };
  if (findPrivate(`${title}\n${body}`).some((m) => m.kind === "card")) return { error: "cardInText" };
  if (count("SELECT COUNT(*) AS n FROM complaints WHERE user_id = ? AND created_at > ?", user.id, Date.now() - 24 * HOUR) >= 10)
    return { error: "tooManyComplaints" };
  if (uploads.length > MAX_IMAGES) return { error: "imageCount" };

  const saved: SavedImage[] = [];
  try {
    for (const file of uploads) saved.push(await saveImage(file));
  } catch {
    await removeImages(saved.map((f) => f.file));
    return { error: "image" };
  }

  const { id, brandId } = transaction(() => {
    const brand = get<{ id: number; name: string }>("SELECT id, name FROM brands WHERE slug = ?", slug);
    const brandId = brand?.id ?? run("INSERT INTO brands (name, slug, category) VALUES (?, ?, ?)", brandName, slug, category).id;
    const { id } = run(
      "INSERT INTO complaints (user_id, brand_id, category, title, body, search, mood, region, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      user.id, brandId, category, title, body, fold(`${brand?.name ?? brandName} ${title} ${body}`), scale(form, "mood", 3),
      isRegion(region) ? region : null, Date.now()
    );
    for (const f of saved) run("INSERT INTO images (complaint_id, file, width, height) VALUES (?, ?, ?, ?)", id, f.file, f.width, f.height);
    return { id, brandId };
  });
  noticeFollowers(brandId, id, user.id);
  for (const rep of repsOf(brandId)) await notify(rep, "brandNew", { complaintId: id, brandId, title, mail: true });
  refreshEverything();
  return go(`/sikayetler/${id}`);
}

/** İstifadəçinin görə bildiyi şikayəti qaytarır; gizlədilibsə yalnız admin üçün. */
async function visibleComplaint(form: FormData) {
  const id = number(form, "id");
  const user = await requireUser(id ? `/sikayetler/${id}` : "/");
  const complaint = complaintById(id);
  if (!complaint || (complaint.hidden && user.role !== "admin")) return go("/sikayetler");
  return { user, complaint };
}

export async function addComment(_: FormState, form: FormData): Promise<FormState> {
  const { user, complaint } = await visibleComplaint(form);
  const body = text(form, "body");
  if (mustVerify(user)) return { error: "unverified" };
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
  if (complaint.user_id !== user.id)
    await notify(complaint.user_id, official ? "reply" : "comment", {
      complaintId: complaint.id, brandId: complaint.brand_id, brand: complaint.brand, title: complaint.title, actor: user.name, mail: official,
    });
  refreshEverything();
  return null;
}

export async function toggleSupport(form: FormData) {
  const { user, complaint } = await visibleComplaint(form);
  if (complaint.user_id === user.id) return;
  const removed = run("DELETE FROM supports WHERE complaint_id = ? AND user_id = ?", complaint.id, user.id).changes;
  if (!removed) {
    run("INSERT INTO supports VALUES (?, ?)", complaint.id, user.id);
    noticeSupport(complaint.user_id, complaint.id);
  }
  refreshEverything();
}

export async function resolveComplaint(form: FormData) {
  const { user, complaint } = await visibleComplaint(form);
  if (complaint.user_id !== user.id || complaint.status === "resolved") return;
  run(
    "UPDATE complaints SET status = 'resolved', resolved_at = ?, rating = ? WHERE id = ? AND status <> 'resolved'",
    Date.now(), scale(form, "rating", 5), complaint.id
  );
  for (const rep of repsOf(complaint.brand_id)) await notify(rep, "solved", { complaintId: complaint.id, brandId: complaint.brand_id });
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
  const files = all<{ file: string }>("SELECT file FROM images WHERE complaint_id = ?", complaint.id).map((i) => i.file);
  run("DELETE FROM complaints WHERE id = ?", complaint.id);
  await removeImages(files);
  refreshEverything();
  await go("/profil");
}

export async function deleteComment(form: FormData) {
  const user = await currentUser();
  if (!user) return;
  run("DELETE FROM comments WHERE id = ? AND (user_id = ? OR ?)", number(form, "commentId"), user.id, user.role === "admin" ? 1 : 0);
  refreshEverything();
}

/** Uyğunsuz şikayət və ya şərh barədə moderatora xəbər verir. */
export async function reportContent(_: FormState, form: FormData): Promise<FormState> {
  const { user, complaint } = await visibleComplaint(form);
  const reason = REPORT_REASONS.find((r) => r === text(form, "reason")) ?? "other";
  const note = text(form, "note").slice(0, 500);
  const commentId = number(form, "commentId") || null;
  if (commentId && !get("SELECT 1 FROM comments WHERE id = ? AND complaint_id = ?", commentId, complaint.id)) return { done: true };
  if (count("SELECT COUNT(*) AS n FROM reports WHERE user_id = ? AND created_at > ?", user.id, Date.now() - 24 * HOUR) >= 20)
    return { error: "tooManyReports" };
  // Eyni adam eyni məzmunu təkrar bildirsə, moderator onu bir dəfə görür.
  if (!get("SELECT 1 FROM reports WHERE user_id = ? AND complaint_id = ? AND comment_id IS ? AND handled_at IS NULL", user.id, complaint.id, commentId))
    run("INSERT INTO reports (user_id, complaint_id, comment_id, reason, note, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      user.id, complaint.id, commentId, reason, note, Date.now());
  refreshEverything();
  return { done: true };
}

export async function toggleFollow(form: FormData) {
  const brand = get<{ id: number; slug: string }>("SELECT id, slug FROM brands WHERE id = ?", number(form, "brand"));
  if (!brand) return;
  const user = await requireUser(`/markalar/${brand.slug}`);
  if (!run("DELETE FROM follows WHERE brand_id = ? AND user_id = ?", brand.id, user.id).changes)
    run("INSERT INTO follows VALUES (?, ?)", brand.id, user.id);
  refreshEverything();
}
