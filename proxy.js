/**
 * proxy.js  (Next.js 16+ Proxy — replaces the old middleware.js)
 * ---------------------------------------------------------------
 * Runs on every request that matches the `config.matcher` pattern.
 *
 * Rules:
 *  - /signin and /signup are always public.
 *  - All other routes (especially /) require a valid `jwt` cookie.
 *    If the cookie is absent the user is redirected to /signin.
 *  - If a logged-in user tries to visit /signin or /signup they are
 *    redirected to the Dashboard (/).
 *
 * NOTE: In Next.js 16 the file was renamed from `middleware.js` to
 *       `proxy.js` and the exported function must be named `proxy`
 *       (or be the default export named proxy).
 */

import { NextResponse } from "next/server";

// Public routes that don't need authentication
const PUBLIC_ROUTES = ["/signin", "/signup"];

/**
 * proxy() — called on every matched request at the edge.
 * @param {Request} request
 */
export function proxy(request) {
  const { pathname } = request.nextUrl;
  const jwt = request.cookies.get("jwt")?.value;
  const isPublicRoute = PUBLIC_ROUTES.includes(pathname);

  // ── Logged-in user visiting auth pages → redirect to dashboard ────────────
  if (isPublicRoute && jwt) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // ── Unauthenticated user visiting a protected route → redirect to /signin ──
  if (!isPublicRoute && !jwt) {
    const signinUrl = new URL("/signin", request.url);
    // Pass the original destination so we could do a post-login redirect
    signinUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(signinUrl);
  }

  // Allow the request to proceed
  return NextResponse.next();
}

// Only run on these paths (skip static assets, _next internals, etc.)
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};
