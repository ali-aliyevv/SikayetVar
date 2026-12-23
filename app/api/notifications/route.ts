import { currentUser } from "@lib/auth";
import { run } from "@lib/db";
import { unreadCount } from "@lib/queries";

export async function GET() {
  const user = await currentUser();
  return Response.json({ unread: user ? await unreadCount(user.id) : 0 }, { headers: { "Cache-Control": "no-store" } });
}

/** Bildirişlər səhifəsi açılanda hamısı oxunmuş sayılır. */
export async function POST() {
  const user = await currentUser();
  if (user) await run("UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL", Date.now(), user.id);
  return new Response(null, { status: 204 });
}
