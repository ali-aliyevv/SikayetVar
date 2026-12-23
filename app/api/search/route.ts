import { suggest } from "@lib/queries";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q") ?? "";
  return Response.json(await suggest(q.slice(0, 100)));
}
