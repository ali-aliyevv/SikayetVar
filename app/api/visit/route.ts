import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { get, run } from "@lib/db";

// Ziyarətçi və baxış sayğacı: hər brauzer gündə bir dəfə, hər şikayət üçün isə cəmi bir dəfə sayılır.
export async function POST(request: Request) {
  const { complaintId } = await request.json().catch(() => ({ complaintId: null }));
  const jar = await cookies();
  let visitor = jar.get("sv_visitor")?.value;
  if (!visitor || !/^[0-9a-f-]{36}$/.test(visitor)) {
    visitor = randomUUID();
    jar.set("sv_visitor", visitor, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 365 * 24 * 60 * 60,
    });
  }
  await run("INSERT OR IGNORE INTO visits VALUES (?, ?)", Math.floor(Date.now() / 86400000), visitor);
  if (Number.isSafeInteger(complaintId) && await get("SELECT 1 FROM complaints WHERE id = ?", complaintId))
    await run("INSERT OR IGNORE INTO views VALUES (?, ?)", complaintId, visitor);
  return new Response(null, { status: 204 });
}
