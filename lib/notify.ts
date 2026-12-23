import { after } from "next/server";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { getPathname } from "@i18n/navigation";
import { routing } from "@i18n/routing";
import { all, get, run } from "@lib/db";
import { sendMail, siteOrigin, type Mail } from "@lib/mail";

export type NoticeKind =
  | "reply" | "comment" | "support" | "followed" | "brandNew" | "solved" | "hidden" | "shown" | "invite" | "joined" | "rep" | "pro" | "declined";

/** Bildirişin aparacağı səhifə. */
export function noticeHref(n: { kind: string; complaint_id: number | null; brand_slug: string | null }) {
  if (n.complaint_id) return `/sikayetler/${n.complaint_id}`;
  if (["rep", "pro", "joined"].includes(n.kind)) return "/kabinet";
  return n.kind === "declined" ? "/markalar-ucun" : "/bildirisler";
}

type Recipient = { id: number; email: string; name: string; locale: string; email_verified_at: number | null; notify_email: number };
const recipient = (id: number) =>
  get<Recipient>("SELECT id, email, name, locale, email_verified_at, notify_email FROM users WHERE id = ? AND blocked_at IS NULL", id);

export const userLocale = (value: string) => (hasLocale(routing.locales, value) ? value : routing.defaultLocale);

/** Məktub cavabdan sonra göndərilir, istifadəçi onu gözləmir. */
export const mailLater = (mail: Mail) => after(() => sendMail(mail));

type Notice = { complaintId?: number; brandId?: number; actor?: string; title?: string; brand?: string; mail?: boolean };

/** Saytda bildiriş yaradır; mail verilibsə e-poçtu təsdiqlənmiş istifadəçiyə məktub da göndərir. */
export async function notify(userId: number, kind: NoticeKind, { complaintId, brandId, actor = "", title = "", brand = "", mail }: Notice) {
  const user = await recipient(userId);
  if (!user) return;
  await run("INSERT INTO notifications (user_id, kind, complaint_id, brand_id, actor, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    userId, kind, complaintId ?? null, brandId ?? null, actor, Date.now());
  if (!mail || !user.notify_email || !user.email_verified_at) return;

  const locale = userLocale(user.locale);
  const t = await getTranslations({ locale, namespace: "Notices" });
  const tMail = await getTranslations({ locale, namespace: "Mail" });
  const text = t(kind, { brand, title, actor });
  const url = (await siteOrigin()) + getPathname({ href: noticeHref({ kind, complaint_id: complaintId ?? null, brand_slug: null }), locale });
  mailLater({ to: user.email, subject: text.slice(0, 120), text: `${tMail("hello", { name: user.name })}\n\n${text}`, button: tMail("open"), url, footer: tMail("noticeFooter") });
}

/** "Məndə də olub" hər basışda yox, oxunana qədər bir dəfə bildirilir. */
export async function noticeSupport(userId: number, complaintId: number) {
  const now = Date.now();
  if (!(await run("UPDATE notifications SET created_at = ? WHERE user_id = ? AND complaint_id = ? AND kind = 'support' AND read_at IS NULL", now, userId, complaintId)).changes)
    await run("INSERT INTO notifications (user_id, kind, complaint_id, created_at) VALUES (?, 'support', ?, ?)", userId, complaintId, now);
}

/** Markanı izləyənlərə yeni şikayət barədə bildiriş (nümayəndələr öz bildirişini ayrıca alır). */
export const noticeFollowers = (brandId: number, complaintId: number, authorId: number) =>
  run(
    `INSERT INTO notifications (user_id, kind, complaint_id, created_at)
     SELECT f.user_id, 'followed', ?, ? FROM follows f JOIN users u ON u.id = f.user_id
     WHERE f.brand_id = ? AND f.user_id <> ? AND NOT (u.role = 'brand' AND u.brand_id = f.brand_id)`,
    complaintId, Date.now(), brandId, authorId
  );

export const repsOf = async (brandId: number) => (await all<{ id: number }>("SELECT id FROM users WHERE role = 'brand' AND brand_id = ?", brandId)).map((u) => u.id);
