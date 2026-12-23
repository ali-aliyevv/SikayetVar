/** Nümunə istifadəçiləri, onların yazdıqlarını və boş qalan nümunə markaları silir.
 * @param {{ execute: (sql: string) => Promise<unknown> }} db */
export async function removeDemo(db) {
  await db.execute("DELETE FROM users WHERE email LIKE '%@demo.invalid'"); // şikayət, şərh və baxışlar da silinir
  await db.execute("DELETE FROM brands WHERE slug LIKE 'numune-%' AND id NOT IN (SELECT brand_id FROM complaints)");
}
