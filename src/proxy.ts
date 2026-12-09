import {NextResponse} from "next/server";
import type {NextRequest} from "next/server";

import {createIntakeStaffAuth} from "./lib/intake-staff";

export const proxy = async (request: NextRequest): Promise<NextResponse> => {
  const {pathname} = request.nextUrl;

  if (pathname === "/portal-admin" || pathname.startsWith("/portal-admin/")) {
    let response = NextResponse.next({request});
    if (pathname === "/portal-admin" || pathname === "/portal-admin/login") {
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
    "/portal-admin/:path*",
    "/portal/:path*",
    "/admin/:path*",
    "/login/:path*",
    "/reset-password/:path*",
    "/invite/:path*",
  ],
};
