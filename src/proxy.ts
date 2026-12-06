import {NextResponse} from "next/server";
import type {NextRequest} from "next/server";

import {createPortalAuth} from "./lib/portal/supabase";

export const proxy = async (request: NextRequest): Promise<NextResponse> => {
  const {hostname, pathname} = request.nextUrl;
  const privatePreview = process.env.PRIVATE_PREVIEW === "1" || hostname.endsWith(".hostingersite.com");
  const portalPath = /^\/(?:portal|portal-admin|admin|api\/portal|api\/admin)(?:\/|$)/.test(pathname);
  const entryPath = /^\/(?:login|reset-password|invite|api\/auth)(?:\/|$)/.test(pathname) ||
    pathname === "/api/portal/invitations/accept";
  const assetPath = /^\/(?:_next|brand)(?:\/|$)/.test(pathname) || pathname === "/favicon.ico";
  if ((!portalPath && !privatePreview) || entryPath || assetPath) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/portal/") && request.method === "POST" &&
      !request.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json({error: "Expected a JSON request."}, {status: 415});
  }

  let response = NextResponse.next({request});
  const auth = createPortalAuth({
    getAll: () => request.cookies.getAll(),
    setAll: (entries, headers) => {
      for (const {name, value} of entries) request.cookies.set(name, value);
      response = NextResponse.next({request});
      for (const {name, value, options} of entries) response.cookies.set(name, value, options);
      for (const [name, value] of Object.entries(headers ?? {})) response.headers.set(name, value);
    },
  });
  const {data} = auth ? await auth.auth.getClaims() : {data: null};

  if (!data?.claims) {
    const login = new URL("/login", request.url);
    login.searchParams.set("redirect", pathname);
    const redirect = pathname.startsWith("/api/")
      ? NextResponse.json({error: "Unauthenticated"}, {status: 401})
      : NextResponse.redirect(login, 303);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    response = redirect;
  }

  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
};

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
