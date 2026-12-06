import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {z} from "zod";

import {readJsonBody} from "@/lib/http-json";
import {portalAuth} from "@/lib/portal/supabase";

const recoveryCookie = "chromapages_recovery";
const recoveryInput = z.union([
  z.object({email: z.email().max(254), code: z.string().regex(/^\d{6,10}$/)}).strict(),
  z.object({email: z.email().max(254)}).strict(),
  z.object({password: z.string().min(8).max(256)}),
]);

export async function GET(request: Request) {
  const origin = process.env.PORTAL_ORIGIN;
  if (!origin) return new Response("Password recovery is unavailable.", {status: 503});
  const destination = new URL("/reset-password", origin);
  const params = new URL(request.url).searchParams;
  const code = params.get("code");
  const flowId = params.get("sb_flow_id");
  const auth = await portalAuth(true);
  const result = auth && code ? await auth.auth.exchangeCodeForSession(code, flowId ? {flowId} : undefined) : null;
  const data = result?.data;
  if (data?.user && "redirectType" in data && data.redirectType === "recovery") {
    (await cookies()).set(recoveryCookie, data.user.id, {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax",
      path: "/api/auth/recovery", maxAge: 600,
    });
    destination.searchParams.set("mode", "update");
  } else {
    destination.searchParams.set("mode", "expired");
  }
  return NextResponse.redirect(destination, {headers: {"Cache-Control": "private, no-store"}});
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json({error: "Expected a JSON request."}, {status: 415});
  }
  const json = await readJsonBody(request, 4096);
  if (!json.ok) return NextResponse.json({error: json.message}, {status: json.status});
  const input = recoveryInput.safeParse(json.value);
  if (!input.success) return NextResponse.json({error: "Enter a valid email or password."}, {status: 400});
  const auth = await portalAuth(true);
  const origin = process.env.PORTAL_ORIGIN;
  if (!auth || !origin) return NextResponse.json({error: "Password recovery is unavailable."}, {status: 503});

  if ("code" in input.data) {
    const {data, error} = await auth.auth.verifyOtp({
      email: input.data.email, token: input.data.code, type: "recovery",
    });
    if (error || !data.user) {
      return NextResponse.json({error: "That code is invalid or has expired."}, {status: 401});
    }
    (await cookies()).set(recoveryCookie, data.user.id, {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax",
      path: "/api/auth/recovery", maxAge: 600,
    });
    return NextResponse.json({success: true});
  }

  if ("email" in input.data) {
    const redirectTo = new URL("/api/auth/recovery", origin).href;
    const {error} = await auth.auth.resetPasswordForEmail(input.data.email, {redirectTo});
    if (error && error.status !== 404) {
      return NextResponse.json({error: "Could not request a reset. Try again later."}, {status: 503});
    }
    return NextResponse.json({success: true});
  }

  const store = await cookies();
  const {data: {user}} = await auth.auth.getUser();
  if (!user || store.get(recoveryCookie)?.value !== user.id) {
    return NextResponse.json({error: "Request a new recovery link."}, {status: 401});
  }
  const {error} = await auth.auth.updateUser({password: input.data.password});
  if (error) return NextResponse.json({error: "Choose a different password and try again."}, {status: 400});
  store.set(recoveryCookie, "", {path: "/api/auth/recovery", maxAge: 0});
  await auth.auth.signOut({scope: "global"});
  return NextResponse.json({success: true});
}
