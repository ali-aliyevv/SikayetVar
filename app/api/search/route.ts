import { suggest } from "@lib/queries";

export function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q") ?? "";
  return Response.json(suggest(q.slice(0, 100)));
}
