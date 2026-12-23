"use server";

import { revalidatePath } from "next/cache";
import { requireRep, requireUser } from "@lib/auth";
import { get, run } from "@lib/db";
import { count, type FormState, HOUR, number, text } from "@lib/form";
import { mailReady } from "@lib/mail";
import { notify } from "@lib/notify";
import { brandById, invitesOf, isPro, teamOf } from "@lib/queries";
import { slugify } from "@lib/schema.mjs";
import { isCategory, TEAM_LIMIT } from "@lib/site";

const refreshEverything = () => revalidatePath("/", "layout");

/** "Mən bu markanın nümayəndəsiyəm" və ya "Pro paket istəyirəm" müraciəti. Qərarı admin verir. */
export async function requestBrand(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/markalar-ucun");
  const message = text(form, "message");
  if (user.role === "admin") return { error: "adminAsBrand" };
  if (mailReady && !user.email_verified_at) return { error: "unverified" };
  if (message.length < 10 || message.length > 1000) return { error: "message" };

  const own = user.role === "brand" && user.brand_id ? await brandById(user.brand_id) : undefined;
  const name = own?.name ?? text(form, "brand").replace(/\s+/g, " ");
  const category = own?.category ?? text(form, "category");
  if (!slugify(name) || name.length < 2 || name.length > 60) return { error: "brand" };
  if (!isCategory(category)) return { error: "category" };
  if (await get("SELECT 1 FROM brand_requests WHERE user_id = ? AND handled_at IS NULL", user.id)) return { error: "requestWaiting" };
  await run("INSERT INTO brand_requests (user_id, kind, brand_name, category, message, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    user.id, own ? "pro" : "rep", name, category, message, Date.now());
  refreshEverything();
  return { done: true };
}

/** Komandaya dəvət. E-poçtun saytda olub-olmaması açıqlanmır; qoşulmağa dəvət olunan özü razılıq verir. */
export async function inviteToTeam(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireRep();
  const brand = (await brandById(user.brand_id))!;
  if (!user.brand_owner || !isPro(brand)) return { error: "noPermission" };
  if ((await teamOf(brand.id)).length + await invitesOf(brand.id) >= TEAM_LIMIT) return { error: "teamFull" };
  if (await count("SELECT COUNT(*) AS n FROM notifications WHERE kind = 'invite' AND brand_id = ? AND created_at > ?", brand.id, Date.now() - 24 * HOUR) >= 20)
    return { error: "noPermission" };
  const invited = await get<{ id: number }>("SELECT id FROM users WHERE email = ? AND role = 'user' AND blocked_at IS NULL", text(form, "email").toLowerCase());
  if (invited && (await run("INSERT OR IGNORE INTO brand_invites VALUES (?, ?, ?)", brand.id, invited.id, Date.now())).changes)
    await notify(invited.id, "invite", { brandId: brand.id, brand: brand.name, actor: user.name, mail: true });
  refreshEverything();
  return { done: true };
}

export async function cancelInvites() {
  const user = await requireRep();
  if (user.brand_owner) await run("DELETE FROM brand_invites WHERE brand_id = ?", user.brand_id);
  refreshEverything();
}

export async function removeFromTeam(form: FormData) {
  const user = await requireRep();
  if (!user.brand_owner) return;
  await run("UPDATE users SET role = 'user', brand_id = NULL WHERE id = ? AND brand_id = ? AND brand_owner = 0", number(form, "user"), user.brand_id);
  refreshEverything();
}
