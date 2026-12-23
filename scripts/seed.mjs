// npm run seed          → nümunə məlumat əlavə edir (markalar uydurmadır)
// npm run seed -- --sil → yalnız həmin nümunə məlumatı silir
import { turso } from "./env.mjs";
import { openDatabase, fold, slugify } from "../lib/schema.mjs";
import { removeDemo } from "./demo.mjs";

const remove = process.argv.includes("--sil");
if (turso && !remove) {
  console.error("Nümunə məlumat yalnız kompüterdəki bazaya əlavə olunur.");
  process.exit(1);
}

const client = await openDatabase();
const db = await client.transaction("write");
/** @param {string} sql */
const run = async (sql, ...args) => Number((await db.execute({ sql, args })).lastInsertRowid ?? 0);
await removeDemo(db);

if (!remove) {
  const now = Date.now();
  const DAY = 86400000;
  const addUser = (...values) => run("INSERT INTO users (name, email, password_hash, role, brand_id, brand_owner, email_verified_at, created_at) VALUES (?, ?, '', ?, ?, ?, 1, ?)", ...values);
  const people = [];
  for (const [i, name] of ["Aysel", "Murad", "Nigar", "Elvin", "Günel", "Tural"].entries())
    people.push(await addUser(name, `user${i}@demo.invalid`, "user", null, 0, now - 200 * DAY));

  const reps = new Map(); // hər markanın bir nümayəndəsi

  // [marka, kateqoriya, başlıq, mətn, status, baxış, əhval (1–5), həll olunubsa qiymət]
  const rows = [
    ["Nümunə Bank", "bank", "Kartdan iki dəfə pul çıxılıb", "Marketdə ödəniş edəndə terminal xəta verdi, təkrar ödədim. Hər iki məbləğ hesabdan çıxılıb, üç gündür geri qayıtmır.", "answered", 84, 4],
    ["Nümunə Elektronika", "elektronika", "Zəmanətdə olan noutbuk bir aydır təmirdədir", "Noutbuku servisə bir ay əvvəl təhvil vermişəm. Hər zəngdə gələn həftə hazır olacağını deyirlər, konkret tarix verən yoxdur.", "open", 71, 5],
    ["Nümunə Kuryer", "catdirilma", "Bağlama çatdırılmış göstərilir, amma almamışam", "Tətbiqdə bağlamanın təhvil verildiyi yazılıb. Evdə idim, heç kim gəlməyib və zəng etməyib.", "resolved", 65, 4, 5],
    ["Nümunə Taksi", "taksi", "Gediş haqqı sonda iki dəfə artdı", "Sifariş zamanı göstərilən qiymətlə sonda çıxılan məbləğ fərqli oldu. Marşrut dəyişməyib, dayanacaq da olmayıb.", "answered", 58, 3],
    ["Nümunə Mobil", "mobil-operator", "Qoşulmadığım xidmətə görə balans azalır", "Hər həftə balansdan pul çıxılır. Dəstək xəttində əyləncə paketinə qoşulduğumu deyirlər, mən isə qoşulmamışam.", "open", 52, 5],
    ["Nümunə Market", "market", "Rəfdəki qiymətlə kassadakı qiymət fərqlidir", "Endirim etiketi olan məhsul kassada köhnə qiymətlə vuruldu. Fərqi geri qaytarmaqdan imtina etdilər.", "resolved", 47, 2, 3],
    ["Nümunə Restoran", "yemek", "Sifariş soyuq və natamam gəldi", "İki saat gözlədik, sifarişin yarısı yox idi, qalanı isə soyumuşdu. Pulun qaytarılmasını istədik, cavab gəlmədi.", "open", 41, 4],
    ["Nümunə Klinika", "tibb", "Təyin olunmuş saatda həkim yerində yox idi", "Növbəni bir həftə əvvəl götürmüşdüm. Gələndə həkimin məzuniyyətdə olduğunu öyrəndim, heç kim xəbər etməyib.", "answered", 36, 3],
    ["Nümunə Bank", "bank", "Mobil tətbiqə iki gündür daxil ola bilmirəm", "Yeniləmədən sonra tətbiq açılan kimi bağlanır. Silib yenidən yükləmək də kömək etmədi.", "resolved", 30, 2, 4],
    ["Nümunə Elektronika", "elektronika", "Qutudan işlənmiş telefon çıxdı", "Yeni telefon almışam, ekranında cızıq var və əvvəlki istifadəçinin şəkilləri qalıb. Dəyişdirmək istəmirlər.", "open", 24, 5],
    // Köhnə aylar: qrafik, reytinq və xəritə boş görünməsin.
    ["Nümunə Bank", "bank", "Kredit bağlanıb, amma faiz hələ yazılır", "Krediti vaxtından əvvəl bağlamışam, arayış da veriblər. Bir ay sonra yenə faiz hesablandığını gördüm.", "resolved", 33, 4, 4],
    ["Nümunə Bank", "bank", "Bankomat kartı uddu, geri vermirlər", "Bankomat kartı saxladı. Filialda üç iş günü gözləməli olduğumu dedilər, bir həftə keçib.", "answered", 21, 3],
    ["Nümunə Kuryer", "catdirilma", "Kuryer ünvana gəlmədən sifarişi ləğv etdi", "Bütün günü evdə gözlədim. Axşam sifarişin mənim tərəfimdən ləğv edildiyi yazıldı.", "resolved", 27, 4, 5],
    ["Nümunə Kuryer", "catdirilma", "Qutu əzilmiş və açılmış vəziyyətdə gəldi", "Bağlama əzik idi, lent başqa rəngdə təkrar yapışdırılmışdı. İçindəki qabların ikisi sınıb.", "answered", 19, 3],
    ["Nümunə Kuryer", "catdirilma", "Çatdırılma günü üç dəfə dəyişdirildi", "Hər səhər bu gün çatacağını yazırlar, axşam isə tarix sabaha keçir. Artıq dördüncü gündür.", "resolved", 16, 3, 4],
    ["Nümunə Taksi", "taksi", "Sürücü sifarişi qəbul edib gəlmədi", "İyirmi dəqiqə gözlədim, maşın yerindən tərpənmədi. Ləğv edəndə məndən cərimə tutuldu.", "resolved", 22, 4, 4],
    ["Nümunə Taksi", "taksi", "Unudulan əşya barədə cavab verən yoxdur", "Maşında çantam qalıb. Tətbiqdən yazdım, sürücü ilə əlaqə yaratmağın yolu göstərilmir.", "answered", 14, 4],
    ["Nümunə Market", "market", "Vaxtı keçmiş süd satılıb", "Evdə baxanda süddə son istifadə tarixinin iki gün əvvəl bitdiyini gördüm. Qəbz də var.", "answered", 38, 5],
    ["Nümunə Mobil", "mobil-operator", "Rayonda internet axşamlar işləmir", "Saat yeddidən sonra səhifə açılmır. Dəstək xətti telefonu söndürüb yandırmağı məsləhət görür.", "open", 44, 4],
    ["Nümunə Mobil", "mobil-operator", "Tarif xəbərdarlıqsız bahalaşıb", "Aylıq paketin qiyməti artıb, nə mesaj gəlib, nə də zəng. Əvvəlki tarifə qayıtmağa icazə vermirlər.", "answered", 29, 3],
    ["Nümunə Klinika", "tibb", "Analiz nəticəsi iki həftə gecikdi", "Nəticənin üç günə hazır olacağını demişdilər. Hər dəfə zəng edəndə sabah deyirlər.", "resolved", 18, 3, 5],
    ["Nümunə Restoran", "yemek", "Hesaba sifariş etmədiyimiz yemək yazılıb", "Qəbzdə almadığımız iki yemək var idi. Düzəltmək üçün yarım saat gözlədik.", "resolved", 13, 2, 4],
  ];
  // Hər sətir neçə gün əvvəl və harada yazılıb.
  const DAYS = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 34, 6, 4, 12, 41, 8, 16, 66, 72, 98, 105, 131];
  const PLACES = ["baki", "baki", "sumqayit", "baki", "gence", "baki", "seki", "lenkeran", "baki", "gence", "mingecevir", "baki", "sumqayit", "xacmaz", "naxcivan", "baki", "gence", "quba", "agdam", "sirvan", "susa", null];
  const brandId = async (name, category) => {
    await run("INSERT OR IGNORE INTO brands (name, slug, category) VALUES (?, ?, ?)", name, slugify(name), category);
    return (await db.execute({ sql: "SELECT id FROM brands WHERE slug = ?", args: [slugify(name)] })).rows[0].id;
  };
  const comment = (...values) => run("INSERT INTO comments (complaint_id, user_id, body, official, created_at) VALUES (?, ?, ?, ?, ?)", ...values);
  for (const [i, [brand, category, title, body, status, views, mood, rating = null]] of rows.entries()) {
    const bid = await brandId(brand, category);
    const at = now - DAYS[i] * DAY;
    const id = await run(
      "INSERT INTO complaints (user_id, brand_id, category, title, body, search, status, mood, rating, resolved_at, region, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      people[i % 6], bid, category, title, body, fold(`${brand} ${title} ${body}`), status, mood, rating, rating && Math.min(now, at + 3 * DAY), PLACES[i], at
    );
    await comment(id, people[(i + 1) % 6], "Eyni problem məndə də olub, nəticəni yazarsınız.", 0, at + DAY / 4);
    if (status !== "open") {
      if (!reps.has(bid)) reps.set(bid, await addUser(`${brand} dəstək`, `rep${bid}@demo.invalid`, "brand", bid, 1, now - 200 * DAY));
      const rep = reps.get(bid);
      await comment(id, rep, "Narahatlığa görə üzr istəyirik. Müraciətiniz araşdırılır, sizinlə əlaqə saxlayacağıq.", 1, at + ((i % 7) + 2) * (DAY / 14));
    }
    for (let v = 0; v < views; v++) await run("INSERT INTO views VALUES (?, ?)", id, `demo-${v}`);
    for (let s = 1; s <= i % 4; s++) await run("INSERT INTO supports VALUES (?, ?)", id, people[(i + s) % 6]);
  }
  await db.execute("UPDATE brands SET verified = 1 WHERE slug IN ('numune-bank', 'numune-kuryer', 'numune-taksi', 'numune-klinika')");
}
await db.commit();
client.close();
console.log(remove ? "Nümunə məlumat silindi." : "Nümunə məlumat əlavə olundu.");
