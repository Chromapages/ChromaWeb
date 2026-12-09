import {intakeStaffAuth, staffNoStore as headers} from "@/lib/intake-staff";

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") !== "same-origin") return new Response(null, {status: 403, headers});
  const auth = await intakeStaffAuth(true);
  const expected = request.headers.get("x-staff-account");
  if (!auth) return new Response(null, {status: 503, headers});
  if (expected) {
    const claims = await auth.auth.getClaims().catch(() => null);
    if (!claims) return new Response(null, {status: 503, headers});
    if (claims.data?.claims.sub && claims.data.claims.sub !== expected) return new Response(null, {status: 403, headers});
  }
  const result = await auth.auth.signOut({scope: "local"}).catch(() => null);
  return new Response(null, {status: result && !result.error ? 204 : 502, headers});
}
