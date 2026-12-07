import {intakeStaffAuth} from "@/lib/intake-staff";

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") !== "same-origin") return new Response(null, {status: 403});
  const auth = await intakeStaffAuth(true);
  const result = await auth?.auth.signOut({scope: "local"});
  if (result?.error) return new Response(null, {status: 502});
  return new Response(null, {status: 204});
}
