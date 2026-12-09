import {getCurrentIntakeSession, intakeAccessError, staffNoStore as headers} from "@/lib/intake-staff";

async function check(request: Request, operation: "check" | "activity") {
  const access = await getCurrentIntakeSession(true, operation);
  const denied = intakeAccessError(access, request.headers.get("x-staff-account"));
  if (denied) return denied;
  if (access.kind !== "authorized") return new Response(null, {status: 503, headers});
  return Response.json({accountId: access.accountId, remainingMs: Date.parse(access.expiresAt) - Date.now()}, {headers});
}

export function GET(request: Request) {
  return check(request, "check");
}

export function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") !== "same-origin") return new Response(null, {status: 403, headers});
  return check(request, "activity");
}
