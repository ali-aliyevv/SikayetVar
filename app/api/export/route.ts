import { currentUser } from "@lib/auth";
import { toCsv } from "@lib/csv";
import { all } from "@lib/db";
import { brandById, isPro } from "@lib/queries";

// Pro paket: markanın bütün şikayətləri Excel üçün. Müəllifin adı və e-poçtu fayla düşmür.
export async function GET() {
  const user = await currentUser();
  const brand = user?.role === "brand" && user.brand_id ? await brandById(user.brand_id) : undefined;
  if (!brand || !isPro(brand)) return new Response(null, { status: 404 });
  const day = (at: number | null) => (at ? new Date(at + 4 * 3600000).toISOString().slice(0, 10) : "");
  const rows = await all<{ id: number; created_at: number; title: string; body: string; status: string; region: string | null; rating: number | null; resolved_at: number | null }>(
    "SELECT id, created_at, title, body, status, region, rating, resolved_at FROM complaints WHERE brand_id = ? AND hidden = 0 ORDER BY created_at DESC", brand.id);
  const csv = toCsv([
    ["id", "tarix", "baslig", "metn", "status", "rayon", "qiymet", "hell_tarixi"],
    ...rows.map((r) => [r.id, day(r.created_at), r.title, r.body, r.status, r.region, r.rating, day(r.resolved_at)]),
  ]);
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="sikayetler-${day(Date.now())}.csv"`, "Cache-Control": "no-store" },
  });
}
