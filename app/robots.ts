import type { MetadataRoute } from "next";
import { SITE_URL } from "@lib/site";

// Ünvan build vaxtı yox, sayt işləyəndə oxunur.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/profil", "/kabinet", "/bildirisler", "/tesdiq", "/sifre-berpasi"] }, sitemap: `${SITE_URL}/sitemap.xml` };
}
