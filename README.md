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

Next.js 16 (App Router, Server Actions, Turbopack), React 19 (React Compiler, View Transitions), TypeScript 7, Tailwind CSS 4, Motion, next-intl, SQLite (`@libsql/client`: kompüterdə fayl, internetdə [Turso](https://turso.tech)).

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
| `npm run make-admin -- e-poct` | Qeydiyyatdan keçmiş istifadəçini admin edir (internetdəki saytda: sona `--turso` yazın) |
| `npm run push-db` | Kompüterdəki bazanı boş Turso bazasına köçürür (nümunə məlumatsız) |
| `npm run backup` | İnternetdəki bazanı şəkillərlə birlikdə `data/backup/` qovluğuna endirir |

## Rollar

- **İstifadəçi**: şikayət və şərh yazır, markanı izləyir, öz şikayətini həll olunmuş kimi işarələyir və ya silir.
- **Marka nümayəndəsi**: öz markasına yazılan şikayətdəki şərhi rəsmi cavab sayılır. Admin təyin edir (`/markalar-ucun` səhifəsindən müraciət gəlir). `/kabinet` səhifəsi var; Pro paketdə rəhbər komandaya əməkdaş dəvət edir.
- **Admin**: `/admin` səhifəsində statistikaya baxır, şikayətləri və bildirişləri idarə edir, istifadəçi bloklayır, marka əlavə edir, müraciətlərə cavab verir.

## Verilənlər bazası

Kompüterdə baza `data/sikayetvar.db` faylındadır və git-ə düşmür. Başqa yer üçün `DATABASE_PATH` mühit dəyişənini verin. `TURSO_DATABASE_URL` və `TURSO_AUTH_TOKEN` verilibsə, sayt internetdəki Turso bazası ilə işləyir.

Yüklənən şəkillər də bazanın içindədir, ayrıca qovluq yoxdur. Köhnə baza sayt açılanda özü yenilənir, məlumat itmir.

### Ehtiyat nüsxə

`npm run backup` hər dəfə yeni fayl yaradır, köhnələri silmir və Turso-da heç nəyi dəyişmir. Fayl git-ə düşmür. İçində istifadəçilərin e-poçtları olur, ona görə başqasına verməyin və bir surətini başqa yerdə də saxlayın.

Geri yükləmək üçün Turso-da yeni boş baza yaradın, onun ünvanını və açarını `.env.turso.local` faylına yazın, sonra:

```bash
npm run push-db -- data/backup/sikayetvar-TARIX.db
```

Sonda yeni ünvanı və açarı Render ayarlarına da yazın. Yükləmə yarımçıq kəsilsə, Turso-da təzə boş baza yaradıb təkrar edin. Girişlər nüsxəyə düşmür: istifadəçilər yenidən daxil olur, şifrələri dəyişmir.

Pro paket üçün saytda ödəniş yoxdur: pulu özünüz alırsınız, paketi admin panelindən açırsınız.

## Pulsuz yerləşdirmək (Render + Turso)

1. [turso.tech](https://turso.tech) saytında baza yaradın, bölgə kimi Avropanı seçin (sayt Frankfurtda işləyir). Bazanın ünvanını və açarını (token) götürün.
2. Layihənin qovluğunda `.env.turso.local` faylı yaradın (git-ə düşmür) və içinə yazın:

   ```
   TURSO_DATABASE_URL=libsql://...
   TURSO_AUTH_TOKEN=...
   ```
3. `npm run push-db` işlədin: istifadəçilər və şikayətlər Turso-ya köçür. Boş baza ilə başlamaq istəyirsinizsə, bu addımı buraxın.
4. [render.com](https://render.com) saytında **New → Blueprint** seçib bu repozitoriyanı qoşun. Ayarlar `render.yaml` faylındadır, Render yalnız ünvanı və açarı soruşacaq.

Pulsuz planda 15 dəqiqə ziyarətçi olmasa sayt yatır və növbəti dəfə bir dəqiqəyə qədər gec açılır. Poçt üçün 25, 465 və 587 portları bağlıdır: 2525 portu olan xidmət seçin və `SMTP_URL`, `MAIL_FROM` dəyərlərini Render ayarlarına əlavə edin.

## Tənzimləmə

| Nə | Harada |
| --- | --- |
| Saytın ünvanı (paylaşma şəkilləri və sitemap üçün) | `SITE_URL` mühit dəyişəni, məsələn `https://sayt.az`. Render-də öz domeniniz yoxdursa, lazım deyil |
| Məktub göndərmək (e-poçt təsdiqi, şifrə bərpası, xəbərlər) | `SMTP_URL` və `MAIL_FROM` mühit dəyişənləri, nümunə `.env.example` faylında |
| Mətnlər və tərcümələr | `messages/az.json`, `en.json`, `ru.json` |
| Rənglər, gecə rejimi, animasiyalar | `styles/globals.css` |
| Sosial şəbəkə linkləri, əlaqə e-poçtu, kateqoriyalar | `lib/site.ts` |
| İstifadə qaydaları və məxfilik mətni | `messages/*.json`, `Terms` və `Privacy` bölmələri. Açılışdan əvvəl hüquqşünasa göstərin |
| Şəhər və rayonlar, xəritə | `lib/regions.ts` |

Yeni dil əlavə etmək üçün `messages/` qovluğuna fayl qoyun, dili `i18n/routing.ts` və `components/LanguageSwitch.tsx` fayllarına yazın.

Şrift: [Onest](https://github.com/googlefonts/onest), SIL Open Font License 1.1.
