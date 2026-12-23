"use server";

import { revalidatePath } from "next/cache";
import { currentUser } from "@lib/auth";
import { all, get, run, transaction } from "@lib/db";
import { type FormState, number, text } from "@lib/form";
import { notify } from "@lib/notify";
import { fold, slugify } from "@lib/schema.mjs";
import { isCategory } from "@lib/site";

const DAY = 24 * 60 * 60 * 1000;
const refreshEverything = () => revalidatePath("/", "layout");
const isAdmin = async () => (await currentUser())?.role === "admin";

async function setHidden(id: number, hidden: boolean) {
  if (!(await run("UPDATE complaints SET hidden = ? WHERE id = ? AND hidden <> ?", Number(hidden), id, Number(hidden))).changes) return;
  const c = (await get<{ user_id: number; brand_id: number; title: string }>("SELECT user_id, brand_id, title FROM complaints WHERE id = ?", id))!;
  await notify(c.user_id, hidden ? "hidden" : "shown", { complaintId: id, brandId: c.brand_id, title: c.title, mail: true });
}

export async function toggleHidden(form: FormData) {
  if (!(await isAdmin())) return;
  const id = number(form, "id");
  const complaint = await get<{ hidden: number }>("SELECT hidden FROM complaints WHERE id = ?", id);
  if (complaint) await setHidden(id, !complaint.hidden);
  refreshEverything();
}

/** Bildirilən məzmun: gizlət (şərhdirsə sil) və ya yerində saxla. */
export async function handleReport(form: FormData) {
  if (!(await isAdmin())) return;
  const id = number(form, "id");
  const commentId = number(form, "commentId") || null;
  await run("UPDATE reports SET handled_at = ? WHERE complaint_id = ? AND comment_id IS ? AND handled_at IS NULL", Date.now(), id, commentId);
  if (text(form, "action") === "remove") {
    if (commentId) await run("DELETE FROM comments WHERE id = ? AND complaint_id = ?", commentId, id);
    else await setHidden(id, true);
  }
  refreshEverything();
}

export async function toggleBlock(form: FormData) {
  if (!(await isAdmin())) return;
  const id = number(form, "user");
  const user = await get<{ role: string; blocked_at: number | null }>("SELECT role, blocked_at FROM users WHERE id = ?", id);
  if (!user || user.role === "admin") return;
  await transaction(async () => {
    await run("UPDATE users SET blocked_at = ? WHERE id = ?", user.blocked_at ? null : Date.now(), id);
    await run("DELETE FROM sessions WHERE user_id = ?", id);
    if (!user.blocked_at && form.get("hideAll")) await run("UPDATE complaints SET hidden = 1 WHERE user_id = ?", id);
  });
  refreshEverything();
}

const makeRep = (userId: number, brandId: number) =>
  transaction(async () => {
    await run("UPDATE users SET role = 'brand', brand_id = ?, brand_owner = 1 WHERE id = ?", brandId, userId);
    await run("DELETE FROM brand_invites WHERE user_id = ?", userId);
  });

export async function assignBrand(_: FormState, form: FormData): Promise<FormState> {
  if (!(await isAdmin())) return { error: "noPermission" };
  const user = await get<{ id: number; role: string }>("SELECT id, role FROM users WHERE email = ?", text(form, "email").toLowerCase());
  if (!user) return { error: "userNotFound" };
  if (user.role === "admin") return { error: "adminAsBrand" };
  const brandId = number(form, "brand") || null;
  if (brandId) {
    if (!await get("SELECT 1 FROM brands WHERE id = ?", brandId)) return { error: "brandNotFound" };
    await makeRep(user.id, brandId);
    await notify(user.id, "rep", { brandId });
  } else await run("UPDATE users SET role = 'user', brand_id = NULL, brand_owner = 0 WHERE id = ?", user.id);
  refreshEverything();
  return { done: true };
}

/** "sayt.az" → "https://sayt.az/"; boşdursa null, ünvan deyilsə undefined. */
function cleanWebsite(value: string) {
  if (!value) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    return url.hostname.includes(".") && url.href.length <= 200 && !url.username ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** Yeni marka yaradır (id yoxdursa) və ya mövcud markanı dəyişir. */
export async function saveBrand(_: FormState, form: FormData): Promise<FormState> {
  if (!(await isAdmin())) return { error: "noPermission" };
  const id = number(form, "id");
  const name = text(form, "name").replace(/\s+/g, " ");
  const category = text(form, "category");
  const website = cleanWebsite(text(form, "website"));
  const slug = slugify(name);
  if (!slug || name.length < 2 || name.length > 60) return { error: "brand" };
  if (!isCategory(category)) return { error: "category" };
  if (website === undefined) return { error: "website" };
  if (await get("SELECT 1 FROM brands WHERE id <> ? AND (slug = ? OR name = ?)", id, slug, name)) return { error: "brandTaken" };

  const verified = form.get("verified") ? 1 : 0;
  const pro = form.get("pro") ? "pro" : "free";
  // Tarix seçilibsə paket həmin günün sonuna qədər işləyir (Bakı vaxtı).
  const until = pro === "pro" ? Date.parse(`${text(form, "until")}T23:59:59+04:00`) || null : null;
  if (!id) {
    await run("INSERT INTO brands (name, slug, category, website, verified, plan, plan_until) VALUES (?, ?, ?, ?, ?, ?, ?)", name, slug, category, website, verified, pro, until);
    refreshEverything();
    return { done: true };
  }
  const old = await get<{ name: string }>("SELECT name FROM brands WHERE id = ?", id);
  if (!old) return { error: "brandNotFound" };
  await transaction(async () => {
    // Ünvan (slug) dəyişmir ki, paylaşılmış linklər işləsin.
    await run("UPDATE brands SET name = ?, category = ?, website = ?, verified = ?, plan = ?, plan_until = ? WHERE id = ?", name, category, website, verified, pro, until, id);
    if (old.name === name) return;
    const complaints = await all<{ id: number; title: string; body: string }>("SELECT id, title, body FROM complaints WHERE brand_id = ?", id);
    // Birlikdə göndərilir: tək-tək getsə, çox şikayəti olan markada Turso-nun vaxt limiti keçərdi.
    await Promise.all(complaints.map((c) => run("UPDATE complaints SET search = ? WHERE id = ?", fold(`${name} ${c.title} ${c.body}`), c.id)));
  });
  refreshEverything();
  return { done: true };
}

/** Marka müraciəti: nümayəndəni təyin edir və ya Pro paketi 30 günlük açır. */
export async function answerRequest(form: FormData) {
  if (!(await isAdmin())) return;
  const request = await get<{ id: number; user_id: number; kind: string; brand_name: string; category: string }>(
    "SELECT * FROM brand_requests WHERE id = ? AND handled_at IS NULL", number(form, "id"));
  if (!request) return;
  const user = (await get<{ role: string; brand_id: number | null }>("SELECT role, brand_id FROM users WHERE id = ?", request.user_id))!;
  // İki admin eyni anda cavab versə, yalnız birincisi keçir.
  if (!(await run("UPDATE brand_requests SET handled_at = ? WHERE id = ? AND handled_at IS NULL", Date.now(), request.id)).changes) return;

  const approve = text(form, "action") === "approve" && user.role !== "admin";
  if (approve && request.kind === "rep") {
    const slug = slugify(request.brand_name);
    const brandId =
      (await get<{ id: number }>("SELECT id FROM brands WHERE slug = ?", slug))?.id ??
      (await run("INSERT INTO brands (name, slug, category) VALUES (?, ?, ?)", request.brand_name, slug, request.category)).id;
    await makeRep(request.user_id, brandId);
    await run("UPDATE brands SET verified = 1 WHERE id = ?", brandId);
    await notify(request.user_id, "rep", { brandId, brand: request.brand_name, mail: true });
  } else if (approve && user.brand_id) {
    await run("UPDATE brands SET plan = 'pro', plan_until = MAX(COALESCE(plan_until, 0), ?) + ? WHERE id = ?", Date.now(), 30 * DAY, user.brand_id);
    await notify(request.user_id, "pro", { brandId: user.brand_id, brand: request.brand_name, mail: true });
  } else await notify(request.user_id, "declined", { brand: request.brand_name });
  refreshEverything();
}
