"use client";

import {useActionState} from "react";
import {signOutStaffAccount} from "../form-actions";

export function SignOut({accountId}: {accountId: string}) {
  const [state, signOut, pending] = useActionState(signOutStaffAccount.bind(null, accountId), {kind: "sign-in"});
  return <form action={signOut} className="staff-account-signout">
    <button type="submit" disabled={pending}>
      {pending ? "Signing out…" : "Sign out"}
    </button>
    <span className="sr-only" role="status">{pending ? "Signing out…" : ""}</span>
    {state.message && <p role="alert">{state.message}</p>}
  </form>;
}
