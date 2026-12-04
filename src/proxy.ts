import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";

/**
 * Brza (optimistična) provera: bez kolačića sesije nema ulaza u /panel i /admin.
 * Prava provera (sesija, uloga, firma) je UVEK na serveru, u layout-ima i
 * Server Action-ima preko src/lib/permissions.ts.
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const url = new URL("/prijava", request.url);
    url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/panel/:path*", "/admin/:path*", "/vozac/:path*"],
};
