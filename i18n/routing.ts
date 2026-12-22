import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["az", "en", "ru"],
  defaultLocale: "az",
  // Azərbaycanca ünvanlar prefikssizdir: /sikayetler. Digərləri: /en/sikayetler, /ru/sikayetler.
  localePrefix: "as-needed",
  localeCookie: { maxAge: 365 * 24 * 60 * 60 },
});
