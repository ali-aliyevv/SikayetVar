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
  await run("DELETE FROM tokens WHERE created_at < ?", now - LIFE.verify);
  const user = (await get<{ email: string; name: string; locale: string }>("SELECT email, name, locale FROM users WHERE id = ?", userId))!;
  const token = randomBytes(32).toString("hex");
  // Limit elə yazarkən yoxlanır ki, paralel sorğular onu keçə bilməsin.
  const { changes } = await run(
    "INSERT INTO tokens SELECT ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM tokens WHERE user_id = ? AND kind = ? AND created_at > ?) < 3",
    hashToken(token), userId, kind, now, userId, kind, now - HOUR
  );
  if (!changes) return;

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
export const tokenOwner = async (token: string, kind: Kind) =>
  (await get<{ user_id: number }>("SELECT user_id FROM tokens WHERE token_hash = ? AND kind = ? AND created_at > ?", hashToken(token), kind, Date.now() - LIFE[kind]))?.user_id;

export const dropTokens = (userId: number, kind: Kind) => run("DELETE FROM tokens WHERE user_id = ? AND kind = ?", userId, kind);
