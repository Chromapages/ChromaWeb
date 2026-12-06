import {NextResponse} from "next/server";
import {z} from "zod";

import {readJsonBody} from "@/lib/http-json";
import {loadPortal, portalWriteError} from "@/lib/portal/repository";
import {portalAuth, portalDatabase} from "@/lib/portal/supabase";

const acceptance = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  displayName: z.string().trim().min(1).max(120),
  password: z.string().min(1).max(256),
});

export const POST = async (request: Request) => {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json({error: "Expected JSON credentials."}, {status: 415});
  }
  const body = await readJsonBody(request, 4096);
  if (!body.ok) return NextResponse.json({error: body.message}, {status: body.status});
  const input = acceptance.safeParse(body.value);
  if (!input.success) {
    return NextResponse.json({error: "A valid invitation, name, and password are required."}, {status: 400});
  }
  const {token, displayName, password} = input.data;

  try {
    const {store, save} = await loadPortal();
    const invitation = store.getInvitationByToken(token);
    if (!invitation) {
      return NextResponse.json({error: "Invalid, revoked, or expired invitation."}, {status: 400});
    }
    const auth = await portalAuth(true);
    if (!auth) return NextResponse.json({error: "Portal sign-in is unavailable."}, {status: 503});

    const email = invitation.invitedEmail;
    let result = await auth.auth.signInWithPassword({email, password});
    if (result.error?.code === "invalid_credentials" && password.length >= 8) {
      // The privately delivered invitation authorizes creating this one email.
      // An existing account must supply its current password; it is never reset.
      const created = await portalDatabase().auth.admin.createUser({email, password, email_confirm: true});
      if (!created.error) result = await auth.auth.signInWithPassword({email, password});
    }
    const user = result.data.user;
    if (result.error || !user?.email || !user.email_confirmed_at || user.is_anonymous) {
      return NextResponse.json(
        {error: "Use your existing password, or choose at least 8 characters for a new account."},
        {status: 401}
      );
    }

    store.acceptInvitation(token, displayName, {id: user.id, email: user.email});
    await save();
    return NextResponse.json({success: true});
  } catch (error) {
    return portalWriteError(error, "Could not accept the invitation.");
  }
};
