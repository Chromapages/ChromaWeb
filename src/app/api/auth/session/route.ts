import {NextResponse} from "next/server";
import {z} from "zod";

import {readJsonBody} from "@/lib/http-json";
import {getPortalSession} from "@/lib/portal/membership";
import {loadPortal} from "@/lib/portal/repository";
import {portalAuth} from "@/lib/portal/supabase";

const credentials = z.object({email: z.email().max(254), password: z.string().min(1).max(256)});

export const POST = async (request: Request) => {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json({error: "Expected JSON credentials."}, {status: 415});
  }
  const body = await readJsonBody(request, 4096);
  if (!body.ok) return NextResponse.json({error: body.message}, {status: body.status});
  const input = credentials.safeParse(body.value);
  if (!input.success) return NextResponse.json({error: "Email and password are required."}, {status: 400});

  const auth = await portalAuth(true);
  if (!auth) return NextResponse.json({error: "Portal sign-in is unavailable."}, {status: 503});

  const invalidLogin = () => NextResponse.json({error: "Invalid email or password, or no workspace access."}, {status: 401});
  try {
    const {data: {user}, error} = await auth.auth.signInWithPassword(input.data);
    if (error || !user?.email || !user.email_confirmed_at || user.is_anonymous) return invalidLogin();

    const {store} = await loadPortal();
    const session = getPortalSession(store, {id: user.id, email: user.email});
    if (!session) {
      await auth.auth.signOut({scope: "local"});
      return invalidLogin();
    }
    return NextResponse.json({success: true, session});
  } catch {
    return NextResponse.json({error: "Portal sign-in is unavailable."}, {status: 503});
  }
};
