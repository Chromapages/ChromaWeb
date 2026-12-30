import {NextResponse} from "next/server";
import type {NextRequest} from "next/server";

import {createIntakeStaffAuth} from "./lib/intake-staff";
import {createClientPortalAuth} from "./lib/client-portal";
import {clientPortalEnabled} from "./lib/client-portal-path";
import {projectId} from "./sanity/lib/env";
import {siteUrl} from "./lib/seo";

export const proxy = async (request: NextRequest): Promise<NextResponse> => {
  const {pathname, search} = request.nextUrl;
  if (/^\/(?:$|(?:services|industries|work|insights|process|contact|privacy|terms|about|sitemap\.xml|robots\.txt)(?:\/|$))/.test(pathname)) {
    if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();
    // Keep host redirects off until the hosting rules and certificate have been checked.
    const redirect = process.env.CHROMA_WWW_REDIRECT;
    if ((redirect === "307" || redirect === "308") && request.headers.get("host")?.toLowerCase() === "www.chromapages.com") {
      const target = new URL(siteUrl);
      target.pathname = pathname;
      target.search = search;
      return NextResponse.redirect(target, {status: Number(redirect), headers: {"Cache-Control": "no-store"}});
    }
    if (!projectId && /^\/(?:$|(?:services|industries|work|insights|process|contact)(?:\/|$))/.test(pathname)) {
      return new NextResponse(request.method === "HEAD" ? null :
        '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Temporarily unavailable | ChromaPages</title><main><h1>This page is temporarily unavailable</h1><p>Please try again in a minute or email <a href="mailto:support@chromapages.com">support@chromapages.com</a>.</p></main></html>', {
        status: 503,
        headers: {"Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Retry-After": "60"},
      });
    }
    return NextResponse.next();
  }

  if (pathname === "/portal-admin" || pathname.startsWith("/portal-admin/")) {
    let response = NextResponse.next({request});
    if (pathname === "/portal-admin" || pathname === "/portal-admin/login" || pathname === "/portal-admin/account" || pathname.startsWith("/portal-admin/clients")) {
      const auth = createIntakeStaffAuth({
        getAll: () => request.cookies.getAll(),
        setAll: (entries) => {
          for (const {name, value} of entries) request.cookies.set(name, value);
          response = NextResponse.next({request});
          for (const {name, value, options} of entries) response.cookies.set(name, value, options);
        },
      });
      // Persist refreshed cookies before the Server Component independently checks access.
      await auth?.auth.getSession().catch(() => {});
    }
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }

  if (clientPortalEnabled() && (pathname === "/portal" || pathname.startsWith("/portal/"))) {
    let response = NextResponse.next({request});
    if (pathname !== "/portal/login" && request.cookies.getAll().some(({name}) => name.startsWith("chroma-client-auth"))) {
      const auth = createClientPortalAuth({
        getAll: () => request.cookies.getAll(),
        setAll: (entries) => {
          for (const {name, value} of entries) request.cookies.set(name, value);
          response = NextResponse.next({request});
          for (const {name, value, options} of entries) response.cookies.set(name, value, options);
        },
      });
      // The page and database independently check the caller; this only persists refreshes.
      await auth?.auth.getSession().catch(() => {});
    }
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    return new NextResponse(null, {status: 410, headers: {"Cache-Control": "no-store"}});
  }

  return NextResponse.redirect(new URL("/contact?reason=client#contact-form", request.url), {
    status: 307,
    headers: {"Cache-Control": "no-store"},
  });
};

export const config = {
  matcher: [
    "/", "/services/:path*", "/industries/:path*", "/work/:path*", "/insights/:path*",
    "/process", "/contact", "/privacy", "/terms", "/about", "/sitemap.xml", "/robots.txt",
    "/portal-admin/:path*",
    "/portal/:path*",
    "/admin/:path*",
    "/login/:path*",
    "/reset-password/:path*",
    "/invite/:path*",
  ],
};
