"use client";

import {useActionState, useEffect, useRef, useState, type ReactNode} from "react";
import {confirmClientCode, requestClientCode, signOutClient, type PortalActionState} from "./actions";

type FormAction = (state: PortalActionState, fields: FormData) => Promise<PortalActionState>;
export const portalInput = "min-h-11 w-full rounded-lg border border-current/40 bg-transparent px-3 py-2 text-base";
const primary = "inline-flex min-h-11 items-center rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-white hover:bg-indigo disabled:opacity-60";
const secondary = "inline-flex min-h-11 items-center rounded-lg border border-current/40 px-4 py-2 text-sm font-semibold hover:underline disabled:opacity-60";

function Feedback({state}: {state: PortalActionState}) {
  const feedback = useRef<HTMLParagraphElement>(null);
  const message = state.error ?? state.notice;
  useEffect(() => {
    if (message) feedback.current?.focus();
  }, [message, state]);
  return message ? (
    <p className="rounded-lg border border-current/30 px-3 py-2 text-sm" ref={feedback} role={state.error ? "alert" : "status"} tabIndex={-1}>
      {message}
      {state.signIn ? <>{" "}<a className="font-semibold underline" href={state.signIn} rel="noopener" target="_blank">Sign in in a new tab</a>.</> : null}
    </p>
  ) : null;
}

export function PortalForm({action, label, children, quiet = false}: {
  action: FormAction; label: string; children?: ReactNode; quiet?: boolean;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form action={submit} className="grid gap-3">
      {children}
      <Feedback state={state} />
      <button className={`${quiet ? secondary : primary} justify-self-start`} disabled={pending} type="submit">
        {pending ? "Please wait…" : label}
      </button>
    </form>
  );
}

export function ClientSignOut() {
  return <PortalForm action={signOutClient} label="Sign out" quiet />;
}

export function ClientCodeForms({next}: {next: string}) {
  const [sent, send, sending] = useActionState(requestClientCode, {});
  const [verification, verify, verifying] = useActionState(confirmClientCode, {});
  const [email, setEmail] = useState("");
  const [codeEmail, setCodeEmail] = useState<string | null>(null);
  const destination = codeEmail ?? sent.email ?? email;
  return (
    <div className="grid gap-6">
      <form action={send} className="grid gap-3">
        <label className="grid gap-1.5 font-medium">
          Invited email address
          <input autoComplete="email" autoCapitalize="none" className={portalInput} maxLength={254} name="email"
            onChange={(event) => setEmail(event.target.value)} required spellCheck={false} type="email" value={email} />
        </label>
        <Feedback state={sent} />
        <button className={`${primary} justify-self-start`} disabled={sending || verifying} type="submit">
          {sending ? "Requesting code…" : sent.notice ? "Send a new code" : "Email me a code"}
        </button>
      </form>
      <form action={verify} className="grid gap-3 border-t border-ink/20 pt-5">
        <h2 className="font-display text-lg font-semibold">Already have a code?</h2>
        <input name="next" type="hidden" value={next} />
        <label className="grid gap-1.5 font-medium">
          Email address
          <input autoComplete="email" autoCapitalize="none" className={portalInput} maxLength={254} name="email"
            onChange={(event) => setCodeEmail(event.target.value)} required spellCheck={false} type="email" value={destination} />
        </label>
        <label className="grid gap-1.5 font-medium">
          Code from your email
          <input autoComplete="one-time-code" className={`${portalInput} max-w-[14rem]`} inputMode="numeric" maxLength={10}
            name="code" pattern="[0-9]{6,10}" required spellCheck={false} />
        </label>
        <Feedback state={verification} />
        <button className={`${primary} justify-self-start`} disabled={verifying || sending} type="submit">
          {verifying ? "Checking code…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}

export function MessageForm({action, draftId, request = false, label}: {
  action: FormAction; draftId: string; request?: boolean; label: string;
}) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  useEffect(() => {
    if (!title && !body) return;
    const warn = (event: BeforeUnloadEvent) => {event.preventDefault();};
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [title, body]);
  return (
    <PortalForm action={action} label={label}>
      <input name="draftId" type="hidden" value={draftId} />
      {request ? (
        <label className="grid gap-1.5 font-medium">
          Request title
          <input autoComplete="off" className={portalInput} maxLength={120} name="title" required
            onChange={(event) => setTitle(event.target.value)} value={title} />
        </label>
      ) : null}
      <label className="grid gap-1.5 font-medium">
        {request ? "What do you need help with?" : "Your reply"}
        <textarea className={portalInput} maxLength={request ? 4000 : 2000} name={request ? "description" : "body"}
          onChange={(event) => setBody(event.target.value)} required rows={4} value={body} />
      </label>
    </PortalForm>
  );
}

export function ConfirmRemoval({label, action}: {label: string; action: FormAction}) {
  return (
    <details className="text-sm">
      <summary className="min-h-11 cursor-pointer py-3 font-semibold underline underline-offset-4">Remove access</summary>
      <p className="mb-2">Remove access for {label}? Their earlier requests and replies will stay.</p>
      <PortalForm action={action} label="Confirm removal" quiet />
    </details>
  );
}
