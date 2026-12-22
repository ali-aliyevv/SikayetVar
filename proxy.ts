import createMiddleware from "next-intl/middleware";
import { NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const handle = createMiddleware(routing);

// Sayt azərbaycanca açılır. Dil brauzerin tənzimləməsinə görə yox, istifadəçinin öz seçiminə görə dəyişir.
export default function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.delete("accept-language");
  return handle(new NextRequest(request.url, { headers }));
}

export const config = {
  matcher: "/((?!api|_next|.*opengraph-image|.*\\..*).*)",
};
