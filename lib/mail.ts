import nodemailer from "nodemailer";
import { headers } from "next/headers";
import { SITE_URL } from "@lib/site";

// SMTP_URL, məsələn: smtps://istifadeci:sifre@smtp.sayt.az   MAIL_FROM: "ŞikayətVar <salam@sayt.az>"
const { SMTP_URL, MAIL_FROM } = process.env;
const live = process.env.NODE_ENV === "production";

/** Poçt xidməti qoşulub. Qoşulmayanda təsdiq tələb olunmur ki, sayt onsuz da işləsin. */
export const mailReady = !!SMTP_URL && !!MAIL_FROM;
/** Məktub göndərmək mənalıdır: ya xidmət var, ya da hazırlıq rejimidir (mətn terminala yazılır). */
export const mailWorks = mailReady || !live;

const transport = mailReady ? nodemailer.createTransport(SMTP_URL) : undefined;

/** Məktubdakı linkin başlanğıcı. Yayımda yalnız SITE_URL, hazırlıqda isə açıq olan ünvan. */
export async function siteOrigin() {
  if (live || process.env.SITE_URL) return SITE_URL.replace(/\/$/, "");
  const host = (await headers()).get("host");
  return host ? `http://${host}` : SITE_URL;
}

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export type Mail = { to: string; subject: string; text: string; button: string; url: string; footer: string };

export async function sendMail({ to, subject, text, button, url, footer }: Mail) {
  if (to.endsWith(".invalid")) return; // nümunə istifadəçilər
  const plain = `${text}\n\n${button}: ${url}\n\n${footer}`;
  if (!transport) {
    if (!live) console.log(`\n--- Məktub (SMTP qoşulmayıb) ---\nKimə: ${to}\nMövzu: ${subject}\n\n${plain}\n---\n`);
    return;
  }
  const html = `<div style="background:#f6f6f7;padding:32px 16px;font-family:Arial,sans-serif;color:#17141f"><div style="max-width:520px;margin:auto;background:#fff;border-radius:24px;padding:32px">
<p style="margin:0 0 20px;font-size:20px;font-weight:700;color:#d11f45">ŞikayətVar</p>
<p style="margin:0 0 24px;font-size:16px;line-height:1.55">${escape(text).replace(/\n/g, "<br>")}</p>
<a href="${escape(url)}" style="display:inline-block;background:#e3244a;color:#fff;text-decoration:none;font-weight:700;padding:13px 24px;border-radius:99px">${escape(button)}</a>
<p style="margin:28px 0 0;font-size:13px;color:#5d5969">${escape(footer)}</p></div></div>`;
  try {
    await transport.sendMail({ from: MAIL_FROM, to, subject, text: plain, html });
  } catch (error) {
    console.error("Məktub göndərilmədi:", (error as Error).message);
  }
}
