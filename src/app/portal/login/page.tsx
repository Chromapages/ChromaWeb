import type {Metadata} from "next";
import {clientReturnPath} from "@/lib/client-portal-path";
import {ClientCodeForms} from "../PortalForms";

export const metadata: Metadata = {title: "Client sign-in"};

export default async function ClientLogin({searchParams}: {searchParams: Promise<{next?: string}>}) {
  const next = clientReturnPath((await searchParams).next);
  return (
    <div className="mx-auto grid w-full max-w-md gap-6">
      <header className="grid gap-2">
        <h1 className="font-display text-3xl font-semibold text-balance">Sign in to ChromaPages</h1>
        <p>Use the email address we invited. We’ll send a fresh code each time, so there’s no password to reset.</p>
      </header>
      <ClientCodeForms next={next} />
      <p className="text-sm">
        No invitation, or can’t access that inbox?{" "}
        <a className="font-semibold underline underline-offset-4" href="mailto:support@chromapages.com">Email support</a>.
      </p>
    </div>
  );
}
