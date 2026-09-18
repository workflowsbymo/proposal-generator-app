import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";

/**
 * Runs on the Edge runtime, so this only verifies the JWT signature — no Prisma,
 * no database access. Everything under /api except the client-facing
 * /api/p/[slug]/* endpoints and the login route requires the admin session.
 */
const PUBLIC_API_PREFIXES = [
  "/api/p/",
  "/api/auth/login",
  "/api/auth/logout",
  // Stripe posts here with a signed payload and no cookie; the route verifies
  // the signature itself.
  "/api/webhooks/",
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_API_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  const authorized = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
  if (authorized) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/dashboard/:path*", "/api/:path*"],
};
