# ŞikayətVar

Marka və xidmətlər haqqında şikayət platforması. Üç dildə (AZ, EN, RU), gecə və gündüz rejimi ilə.

| Gündüz | Gecə |
| --- | --- |
| ![Ana səhifə, gündüz rejimi](docs/home-light.webp) | ![Ana səhifə, gecə rejimi](docs/home-dark.webp) |

## Nələr var

- **Əhval**: şikayət yazan nə qədər əsəbi olduğunu seçir, kartdakı üz ona görə dəyişir. Problem həll olunanda üz gülür, markanın üzü isə həll faizini göstərir.
- **Şikayətin gedişi**: yazıldı, marka cavab verdi, həll olundu. Bağlayanda müəllif markanı 1–5 ulduzla qiymətləndirir.
- **Şəxsi məlumatın qorunması**: mətndəki kart, IBAN, telefon, e-poçt və FİN tapılır, bir kliklə gizlədilir. Kart nömrəsi olan mətni server qəbul etmir.
- **Yazma forması**: canlı önizləmə, brauzerdə saxlanan qaralama, markaya görə avtomatik kateqoriya.
- **Axtarış**: yazdıqca təkliflər çıxır, "sikayet" yazanda "şikayət" də tapılır.
- Dəstək, şərhlər, oxşar şikayətlər, hər şikayət üçün ayrıca paylaşma şəkli.
- Animasiyalar cihazda "hərəkəti azalt" seçimi olanda dayanır.

## Texnologiyalar

Next.js 16 (App Router, Server Actions, Turbopack), React 19 (React Compiler, View Transitions), TypeScript 7, Tailwind CSS 4, Motion, next-intl, SQLite (Node.js-in daxili `node:sqlite` modulu).

## İşə salmaq

Node.js 22.13 və ya daha yeni versiya lazımdır.

```bash
npm install
npm run seed     # istəyə bağlı: nümunə şikayətlər (uydurma markalarla)
npm run dev      # http://localhost:3000
```

Production üçün: `npm run build`, sonra `npm start` (HTTPS arxasında; giriş kukisi `secure` işarəlidir).

## Skriptlər

| Əmr | Nə edir |
| --- | --- |
| `npm run seed` | Nümunə məlumat əlavə edir |
| `npm run seed -- --sil` | Yalnız nümunə məlumatı silir. Sayt açılmazdan əvvəl işlədin |
| `npm test` | Testləri işlədir |
| `npm run make-admin -- e-poct` | Qeydiyyatdan keçmiş istifadəçini admin edir |

## Rollar

- **İstifadəçi**: şikayət və şərh yazır, dəstəkləyir, öz şikayətini həll olunmuş kimi işarələyir və ya silir.
- **Marka nümayəndəsi**: öz markasına yazılan şikayətdəki şərhi rəsmi cavab sayılır. Admin təyin edir.
- **Admin**: `/admin` səhifəsində şikayətləri gizlədir və nümayəndələri təyin edir.

## Verilənlər bazası

Baza `data/sikayetvar.db` faylındadır və git-ə düşmür. Başqa yer üçün `DATABASE_PATH` mühit dəyişənini verin. Hostinqdə daimi disk olmalıdır (VPS və s.). Vercel kimi serverless mühitdə fayl saxlanmır, orada `lib/db.ts` xarici bazaya keçirilməlidir.

## Tənzimləmə

| Nə | Harada |
| --- | --- |
| Saytın ünvanı (paylaşma şəkilləri və sitemap üçün) | `SITE_URL` mühit dəyişəni, məsələn `https://sayt.az` |
| Mətnlər və tərcümələr | `messages/az.json`, `en.json`, `ru.json` |
| Rənglər, gecə rejimi, animasiyalar | `styles/globals.css` |
| Sosial şəbəkə linkləri, kateqoriyalar | `lib/site.ts` |

Yeni dil əlavə etmək üçün `messages/` qovluğuna fayl qoyun, dili `i18n/routing.ts` və `components/LanguageSwitch.tsx` fayllarına yazın.

Şrift: [Onest](https://github.com/googlefonts/onest), SIL Open Font License 1.1.
