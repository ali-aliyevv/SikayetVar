import { randomBytes } from "node:crypto";
import { getTranslations } from "next-intl/server";
import { getPathname } from "@i18n/navigation";
import { hashToken } from "@lib/auth";
import { get, run } from "@lib/db";
import { HOUR } from "@lib/form";
import { mailWorks, siteOrigin } from "@lib/mail";
import { mailLater, userLocale } from "@lib/notify";

type Kind = "verify" | "reset";
const LIFE = { verify: 48 * HOUR, reset: HOUR };
const PAGE = { verify: "/tesdiq", reset: "/sifre-berpasi" };

/** Birdəfəlik link yaradıb e-poçta göndərir. Saatda bir hesaba ən çoxu 3 məktub gedir. */
export async function mailToken(userId: number, kind: Kind) {
  if (!mailWorks) return;
  const now = Date.now();
  run("DELETE FROM tokens WHERE created_at < ?", now - LIFE.verify);
  if (get<{ n: number }>("SELECT COUNT(*) AS n FROM tokens WHERE user_id = ? AND kind = ? AND created_at > ?", userId, kind, now - HOUR)!.n >= 3) return;
  const user = get<{ email: string; name: string; locale: string }>("SELECT email, name, locale FROM users WHERE id = ?", userId)!;
  const token = randomBytes(32).toString("hex");
  run("INSERT INTO tokens VALUES (?, ?, ?, ?)", hashToken(token), userId, kind, now);

  const locale = userLocale(user.locale);
  const t = await getTranslations({ locale, namespace: "Mail" });
  mailLater({
    to: user.email,
    subject: t(`${kind}Subject`),
    text: `${t("hello", { name: user.name })}\n\n${t(`${kind}Text`)}`,
    button: t(`${kind}Button`),
    url: `${await siteOrigin()}${getPathname({ href: PAGE[kind], locale })}?token=${token}`,
    footer: t("ignore"),
  });
}

/** Linkin sahibi; link köhnəlibsə və ya işlədilibsə undefined. */
export const tokenOwner = (token: string, kind: Kind) =>
  get<{ user_id: number }>("SELECT user_id FROM tokens WHERE token_hash = ? AND kind = ? AND created_at > ?", hashToken(token), kind, Date.now() - LIFE[kind])?.user_id;

export const dropTokens = (userId: number, kind: Kind) => run("DELETE FROM tokens WHERE user_id = ? AND kind = ?", userId, kind);
