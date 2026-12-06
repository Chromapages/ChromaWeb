import {NextResponse} from "next/server";

import {portalAuth} from "@/lib/portal/supabase";

export const POST = async () => {
  const auth = await portalAuth(true);
  const result = await auth?.auth.signOut({scope: "local"});
  return result?.error
    ? NextResponse.json({error: "Could not sign out. Try again."}, {status: 503})
    : NextResponse.json({success: true});
};
