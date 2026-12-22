// npm run seed          → nümunə məlumat əlavə edir (markalar uydurmadır)
// npm run seed -- --sil → yalnız həmin nümunə məlumatı silir
import { openDatabase, fold, slugify } from "../lib/schema.mjs";

const db = openDatabase();
const DEMO = "%@demo.invalid";

db.exec("BEGIN IMMEDIATE");
db.prepare("DELETE FROM users WHERE email LIKE ?").run(DEMO); // şikayət, şərh və baxışlar da silinir
db.exec("DELETE FROM brands WHERE slug LIKE 'numune-%' AND id NOT IN (SELECT brand_id FROM complaints)");

if (!process.argv.includes("--sil")) {
  const now = Date.now();
  const DAY = 86400000;
  const addUser = db.prepare("INSERT INTO users (name, email, password_hash, role, brand_id, created_at) VALUES (?, ?, '', ?, ?, ?)");
  const people = ["Aysel", "Murad", "Nigar", "Elvin", "Günel", "Tural"].map((name, i) =>
    Number(addUser.run(name, `user${i}@demo.invalid`, "user", null, now - 60 * DAY).lastInsertRowid)
  );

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
  ];
  const brandId = (name, category) => {
    db.prepare("INSERT OR IGNORE INTO brands (name, slug, category) VALUES (?, ?, ?)").run(name, slugify(name), category);
    return db.prepare("SELECT id FROM brands WHERE slug = ?").get(slugify(name)).id;
  };
  const comment = db.prepare("INSERT INTO comments (complaint_id, user_id, body, official, created_at) VALUES (?, ?, ?, ?, ?)");
  rows.forEach(([brand, category, title, body, status, views, mood, rating = null], i) => {
    const bid = brandId(brand, category);
    const at = now - (i * 2 + 1) * DAY;
    const id = Number(
      db.prepare("INSERT INTO complaints (user_id, brand_id, category, title, body, search, status, mood, rating, resolved_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .run(people[i % 6], bid, category, title, body, fold(`${brand} ${title} ${body}`), status, mood, rating, rating && at + 3 * DAY, at).lastInsertRowid
    );
    comment.run(id, people[(i + 1) % 6], "Eyni problem məndə də olub, nəticəni yazarsınız.", 0, at + DAY / 4);
    if (status !== "open") {
      const rep = Number(addUser.run(`${brand} dəstək`, `rep${i}@demo.invalid`, "brand", bid, now - 60 * DAY).lastInsertRowid);
      comment.run(id, rep, "Narahatlığa görə üzr istəyirik. Müraciətiniz araşdırılır, sizinlə əlaqə saxlayacağıq.", 1, at + (i + 2) * (DAY / 12));
    }
    for (let v = 0; v < views; v++) db.prepare("INSERT INTO views VALUES (?, ?)").run(id, `demo-${v}`);
    for (let s = 1; s <= i % 4; s++) db.prepare("INSERT INTO supports VALUES (?, ?)").run(id, people[(i + s) % 6]);
  });
}
db.exec("COMMIT");
console.log(process.argv.includes("--sil") ? "Nümunə məlumat silindi." : "Nümunə məlumat əlavə olundu.");
