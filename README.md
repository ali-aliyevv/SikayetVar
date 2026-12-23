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
- **Şəkil və səs**: şikayətə 4-ə qədər şəkil əlavə olunur (yer məlumatı silinir), mətni danışaraq yazmaq olur (brauzer dəstəkləyirsə).
- **Bildirişlər**: marka cavab verəndə, izlənən markaya şikayət yazılanda saytda və e-poçtda xəbər gəlir.
- **Problem xəritəsi**: şikayətlər şəhər və rayon üzrə.
- **Reytinq**: hər ay ən tez cavab verən markalar, paylaşma şəkli ilə.
- **Rəsmi ərizə**: şikayətdən hazır ərizə düzəlir, brauzerin çap pəncərəsindən PDF kimi saxlanır.
- **Marka kabineti**: cavab gözləyənlər, orta cavab müddəti, həll faizi, aylıq qrafik. Pro paketdə komanda, kateqoriya ilə müqayisə və Excel faylı.
- **Moderasiya**: uyğunsuz məzmunu bildirmək, istifadəçini bloklamaq.
- "Məndə də olub" düyməsi, şərhlər, oxşar şikayətlər, hər şikayət üçün ayrıca paylaşma şəkli.
- Animasiyalar cihazda "hərəkəti azalt" seçimi olanda dayanır.

## Texnologiyalar

Next.js 16 (App Router, Server Actions, Turbopack), React 19 (React Compiler, View Transitions), TypeScript 7, Tailwind CSS 4, Motion, next-intl, SQLite (Node.js-in daxili `node:sqlite` modulu).

## İşə salmaq

Node.js 22.13 və ya daha yeni versiya lazımdır.

```bash
npm install
cp .env.example .env.local   # istəyə bağlı: poçt və ünvan ayarları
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

- **İstifadəçi**: şikayət və şərh yazır, markanı izləyir, öz şikayətini həll olunmuş kimi işarələyir və ya silir.
- **Marka nümayəndəsi**: öz markasına yazılan şikayətdəki şərhi rəsmi cavab sayılır. Admin təyin edir (`/markalar-ucun` səhifəsindən müraciət gəlir). `/kabinet` səhifəsi var; Pro paketdə rəhbər komandaya əməkdaş dəvət edir.
- **Admin**: `/admin` səhifəsində statistikaya baxır, şikayətləri və bildirişləri idarə edir, istifadəçi bloklayır, marka əlavə edir, müraciətlərə cavab verir.

## Verilənlər bazası

Baza `data/sikayetvar.db` faylındadır və git-ə düşmür. Başqa yer üçün `DATABASE_PATH` mühit dəyişənini verin. Hostinqdə daimi disk olmalıdır (VPS və s.). Vercel kimi serverless mühitdə fayl saxlanmır, orada `lib/db.ts` xarici bazaya keçirilməlidir.

Yüklənən şəkillər bazanın yanındakı `uploads` qovluğundadır. **Ehtiyat nüsxə çıxaranda hər ikisini götürün.** Köhnə baza sayt açılanda özü yenilənir, məlumat itmir.

Pro paket üçün saytda ödəniş yoxdur: pulu özünüz alırsınız, paketi admin panelindən açırsınız.

## Tənzimləmə

| Nə | Harada |
| --- | --- |
| Saytın ünvanı (paylaşma şəkilləri və sitemap üçün) | `SITE_URL` mühit dəyişəni, məsələn `https://sayt.az` |
| Məktub göndərmək (e-poçt təsdiqi, şifrə bərpası, xəbərlər) | `SMTP_URL` və `MAIL_FROM` mühit dəyişənləri, nümunə `.env.example` faylında |
| Mətnlər və tərcümələr | `messages/az.json`, `en.json`, `ru.json` |
| Rənglər, gecə rejimi, animasiyalar | `styles/globals.css` |
| Sosial şəbəkə linkləri, əlaqə e-poçtu, kateqoriyalar | `lib/site.ts` |
| İstifadə qaydaları və məxfilik mətni | `messages/*.json`, `Terms` və `Privacy` bölmələri. Açılışdan əvvəl hüquqşünasa göstərin |
| Şəhər və rayonlar, xəritə | `lib/regions.ts` |

Yeni dil əlavə etmək üçün `messages/` qovluğuna fayl qoyun, dili `i18n/routing.ts` və `components/LanguageSwitch.tsx` fayllarına yazın.

Şrift: [Onest](https://github.com/googlefonts/onest), SIL Open Font License 1.1.
