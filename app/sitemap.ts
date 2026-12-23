import type { MetadataRoute } from "next";
import { getPathname } from "@i18n/navigation";
import { routing } from "@i18n/routing";
import { all } from "@lib/db";
import { listBrands } from "@lib/queries";
import { SITE_URL } from "@lib/site";

// Yeni şikayətlər dərhal düşsün deyə hər sorğuda yenidən qurulur.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const complaints = await all<{ id: number; created_at: number }>("SELECT id, created_at FROM complaints WHERE hidden = 0 ORDER BY id DESC LIMIT 10000");
  const pages = [
    ...["/", "/sikayetler", "/markalar", "/xerite", "/markalar-ucun", "/haqqimizda", "/qaydalar", "/mexfilik"].map((href) => ({ href, lastModified: undefined })),
    ...(await listBrands()).map((b) => ({ href: `/markalar/${b.slug}`, lastModified: undefined })),
    ...complaints.map((c) => ({ href: `/sikayetler/${c.id}`, lastModified: new Date(c.created_at) })),
  ];
  const url = (href: string, locale: (typeof routing.locales)[number]) => SITE_URL + getPathname({ href, locale });
  return pages.map(({ href, lastModified }) => ({
    url: url(href, routing.defaultLocale),
    lastModified,
    alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, url(href, l)])) },
  }));
}
