"use server";

import { revalidatePath } from "next/cache";
import { currentUser, endSession, go, hashPassword, startSession } from "@lib/auth";
import { get, run, transaction } from "@lib/db";
import { type FormState, number, text, validEmail } from "@lib/form";
import { mailWorks } from "@lib/mail";
import { notify } from "@lib/notify";
import { dropTokens, mailToken, tokenOwner } from "@lib/tokens";

const refreshEverything = () => revalidatePath("/", "layout");

export async function resendVerification(): Promise<FormState> {
  const user = await currentUser();
  if (!mailWorks) return { error: "mailOff" };
  if (user && !user.email_verified_at) await mailToken(user.id, "verify");
  return { done: true };
}

export async function verifyEmail(_: FormState, form: FormData): Promise<FormState> {
  const userId = await tokenOwner(text(form, "token"), "verify");
  if (!userId) return { error: "linkExpired" };
  await run("UPDATE users SET email_verified_at = ? WHERE id = ?", Date.now(), userId);
  await dropTokens(userId, "verify");
  refreshEverything();
  return { done: true };
}

/** Hesabın olub-olmaması cavabdan bilinmir: nəticə həmişə eynidir. */
export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email").toLowerCase();
  if (!validEmail(email)) return { error: "email" };
  if (!mailWorks) return { error: "mailOff" };
  const user = await get<{ id: number }>("SELECT id FROM users WHERE email = ? AND blocked_at IS NULL", email);
  if (user) await mailToken(user.id, "reset");
  return { done: true };
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get("password") ?? "");
  if (password.length < 8 || password.length > 200) return { error: "password" };
  const token = text(form, "token");
  if (!await tokenOwner(token, "reset")) return { error: "linkExpired" };
  const hash = await hashPassword(password);
  const userId = await transaction(async () => {
    const id = await tokenOwner(token, "reset"); // eyni link iki dəfə işləməsin
    if (!id) return undefined;
    await run("UPDATE users SET password_hash = ?, email_verified_at = COALESCE(email_verified_at, ?) WHERE id = ?", hash, Date.now(), id);
    await run("DELETE FROM sessions WHERE user_id = ?", id); // bütün cihazlardan çıxış
    await run("DELETE FROM login_attempts WHERE email = (SELECT email FROM users WHERE id = ?)", id);
    await dropTokens(id, "reset");
    return id;
  });
  if (!userId) return { error: "linkExpired" };
  await endSession();
  if (await get("SELECT 1 FROM users WHERE id = ? AND blocked_at IS NOT NULL", userId)) return { error: "blocked" };
  await startSession(userId);
  refreshEverything();
  return go("/profil");
}

export async function toggleMail() {
  const user = await currentUser();
  if (user) await run("UPDATE users SET notify_email = 1 - notify_email WHERE id = ?", user.id);
  refreshEverything();
}

/** Marka komandasına dəvəti qəbul və ya rədd edir. */
export async function answerInvite(form: FormData) {
  const user = await currentUser();
  if (!user) return;
  const brandId = number(form, "brand");
  const accept = !!form.get("accept");
  const accepted = await transaction(async () => {
    if (!(await run("DELETE FROM brand_invites WHERE brand_id = ? AND user_id = ?", brandId, user.id)).changes) return false;
    if (!accept || user.role !== "user") return false;
    await run("UPDATE users SET role = 'brand', brand_id = ?, brand_owner = 0 WHERE id = ?", brandId, user.id);
    return true;
  });
  if (accepted) {
    const owners = await get<{ id: number }>("SELECT id FROM users WHERE brand_id = ? AND brand_owner = 1 LIMIT 1", brandId);
    if (owners) await notify(owners.id, "joined", { brandId, actor: user.name });
  }
  refreshEverything();
  if (accepted) await go("/kabinet");
}
