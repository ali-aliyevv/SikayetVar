import { currentUser } from "@lib/auth";
import { get } from "@lib/db";

// Şəkil şikayətlə eyni qaydada görünür: gizlədiləndə yalnız müəllif və admin üçün.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const image = /^\d{1,15}$/.test(id)
    ? await get<{ hidden: number; user_id: number }>(
        "SELECT c.hidden, c.user_id FROM images i JOIN complaints c ON c.id = i.complaint_id WHERE i.id = ?", Number(id))
    : undefined;
  if (!image) return new Response(null, { status: 404 });
  if (image.hidden) {
    const user = await currentUser();
    if (user?.role !== "admin" && user?.id !== image.user_id) return new Response(null, { status: 404 });
  }
  const file = await get<{ data: ArrayBuffer }>("SELECT data FROM image_data WHERE image_id = ?", Number(id));
  if (!file) return new Response(null, { status: 404 });
  return new Response(file.data, {
    headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff" },
  });
}
