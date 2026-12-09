"use client";

import {useActionState, useEffect, useRef, useState, type ComponentProps} from "react";
import {useFormStatus} from "react-dom";
import {
  cancelStaffSignIn, requestStaffReset, setStaffPassword, staffSignIn, submitStaffEmailCode,
} from "./form-actions";
import type {AuthState} from "./auth-state";

const linkClass = "text-indigo-300 underline underline-offset-4 hover:text-white";
type StaffAction = (state: AuthState, data: FormData) => Promise<AuthState>;

function reauthenticate(action: "sign-in" | "email-code" | "cancel"): StaffAction {
  return async (state, data) => {
    try {
      const response = await fetch("/api/admin/requests/sign-in", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({action, fields: Object.fromEntries(data)}),
        signal: AbortSignal.timeout(15_000),
      });
      if (response.ok || response.status === 429 || response.status === 503) return await response.json();
    } catch {
      // A failed request must leave the locked tab and its draft intact.
    }
    return {kind: state.kind, message: "Couldn’t complete that step. Try again in a few minutes."};
  };
}

const inlineSignIn = reauthenticate("sign-in");
const inlineEmailCode = reauthenticate("email-code");
const inlineCancel = reauthenticate("cancel");

function StaffField({label, ...props}: ComponentProps<"input"> & {label: string}) {
  return (
    <label className="grid gap-2 font-medium">
      {label}
      <input {...props} required className="min-h-11 min-w-0 rounded-lg border border-slate-500 bg-slate-900 px-3 py-2 text-base" />
    </label>
  );
}

function EmailField() {
  return <StaffField label="Staff email" name="email" type="email" autoComplete="username" spellCheck={false} autoCapitalize="none" maxLength={254} />;
}

function CodeField({label, recovery = false}: {label: string; recovery?: boolean}) {
  return <StaffField label={label} name="code" inputMode="numeric" autoComplete="one-time-code" spellCheck={false}
    maxLength={recovery ? 10 : 6} pattern={recovery ? "[0-9]{6,10}" : "[0-9]{6}"} />;
}

function Submit({children}: {children: string}) {
  const {pending} = useFormStatus();
  return (
    <button disabled={pending} type="submit" className="min-h-11 justify-self-start rounded-lg bg-teal px-5 py-2.5 font-semibold text-white hover:bg-teal/80 disabled:opacity-60">
      {pending ? "Please wait…" : children}
    </button>
  );
}

function Notice({message, error = true}: {message?: string; error?: boolean}) {
  const text = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (message) text.current?.focus();
  }, [message]);
  if (!message) return null;
  return <p ref={text} tabIndex={-1} role={error ? "alert" : "status"} className={error ? "text-red-300" : "text-slate-200"}>{message}</p>;
}

export function StaffShell({children}: {children: React.ReactNode}) {
  return <main id="main-content" tabIndex={-1} className="mx-auto grid w-full max-w-md gap-5 px-6 py-12 sm:py-20">{children}</main>;
}

export function StaffTitle({children, focus = false}: {children: string; focus?: boolean}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focus) heading.current?.focus();
  }, [children, focus]);
  return <h1 ref={heading} tabIndex={-1} className="font-display text-3xl font-semibold text-balance">{children}</h1>;
}

export function StaffSignInForm({initial, lockedMessage, onComplete, onCancel}: {
  initial: AuthState;
  lockedMessage?: string;
  onComplete?: () => void;
  onCancel?: () => void;
}) {
  const [restart, setRestart] = useState(0);
  return (
    <SignInStep key={String(restart)} initial={restart ? {kind: "sign-in"} : initial}
      lockedMessage={lockedMessage} onComplete={onComplete}
      onCancel={() => {
        onCancel?.();
        setRestart((value) => value + 1);
      }}
    />
  );
}

function SignInStep({initial, lockedMessage, onComplete, onCancel}: {
  initial: AuthState; lockedMessage?: string; onComplete?: () => void; onCancel: () => void;
}) {
  const [state, signIn] = useActionState(onComplete ? inlineSignIn : staffSignIn, initial);

  if (state.kind === "challenge" || state.kind === "denied") {
    return (
      <VerifyEmail initial={state} onComplete={onComplete} onCancel={onCancel} />
    );
  }
  return (
    <StaffShell>
      <StaffTitle focus={Boolean(lockedMessage)}>Contact inbox</StaffTitle>
      <p className="text-slate-300">{lockedMessage ?? "Sign in with your ChromaPages staff account."}</p>
      <form action={signIn} className="grid gap-5">
        <Notice message={state.message} />
        <EmailField />
        <StaffField label="Password" name="password" type="password" autoComplete="current-password" maxLength={256} />
        <Submit>Sign in</Submit>
      </form>
      <RecoveryLinks />
    </StaffShell>
  );
}

function Resend({retryAt, sent}: {retryAt?: string | null; sent?: boolean}) {
  const {pending} = useFormStatus();
  const [seconds, setSeconds] = useState<number | null>(null);
  useEffect(() => {
    if (!retryAt) return;
    const deadline = Date.parse(retryAt);
    let timer: ReturnType<typeof setTimeout>;
    function update() {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSeconds(remaining);
      if (remaining) timer = setTimeout(update, 1000);
    }
    timer = setTimeout(update, 0);
    return () => clearTimeout(timer);
  }, [retryAt]);
  const waiting = Boolean(retryAt && (seconds === null || seconds > 0));
  return (
    <div className="grid gap-2">
      <button type="submit" name="intent" value="resend" formNoValidate disabled={pending || waiting}
        aria-describedby={waiting ? "staff-code-wait" : undefined}
        className={`${linkClass} min-h-11 justify-self-start font-semibold disabled:text-slate-400`}>
        {sent ? "Resend code" : "Send a new code"}
      </button>
      {waiting && (
        <p className="text-sm text-slate-300" id="staff-code-wait">
          {seconds === null ? "Wait before requesting another code." :
            seconds >= 60 ? `Try again in about ${Math.ceil(seconds / 60)} min.` : `Try again in ${seconds} sec.`}
        </p>
      )}
    </div>
  );
}

function VerifyEmail({initial, onComplete, onCancel}: {
  initial: AuthState; onComplete?: () => void; onCancel: () => void;
}) {
  const [status, submit] = useActionState(onComplete ? inlineEmailCode : submitStaffEmailCode, initial);
  const [cancelled, cancel] = useActionState(onComplete ? inlineCancel : cancelStaffSignIn, initial);
  const complete = status.kind === "complete";
  useEffect(() => {
    if (!complete) return;
    if (onComplete) onComplete();
    else window.location.replace("/portal-admin");
  }, [complete, onComplete]);
  useEffect(() => {
    if (cancelled.kind === "sign-in" && !cancelled.message) onCancel();
  }, [cancelled, onCancel]);
  const retryAt = status.retryAt === undefined ? initial.retryAt : status.retryAt;
  const sent = status.sent ?? initial.sent;

  return (
    <StaffShell>
      <StaffTitle focus>{status.kind === "denied" ? "Staff access required" : "Check your email"}</StaffTitle>
      {complete ? <p role="status">Opening the inbox…</p> : status.kind !== "challenge" ? <Notice message={status.message} /> : (
        <form action={submit} className="grid gap-4">
          <p className="wrap-anywhere text-slate-300" role="status">
            {sent ? <>We sent a six-digit sign-in code to {status.destination ?? initial.destination}.</> :
              <>Your sign-in code goes to {status.destination ?? initial.destination}.</>}
            {" "}Use the latest code. It expires after 10 minutes.
          </p>
          <Notice message={status.message} />
          <CodeField label="Sign-in code from your email" />
          <Submit>Verify code</Submit>
          <Resend key={retryAt ?? "ready"} retryAt={retryAt} sent={sent} />
        </form>
      )}
      {!complete && (
        <>
          <form action={cancel} className="grid gap-3">
            <Notice message={cancelled.message !== initial.message ? cancelled.message : undefined} />
            <Submit>Back to sign-in</Submit>
          </form>
          <RecoveryLinks />
        </>
      )}
    </StaffShell>
  );
}

function RecoveryLinks() {
  // A full navigation keeps this private workflow separate from pages with tracking scripts.
  return (
    <nav aria-label="Staff account recovery" className="flex flex-wrap gap-x-5 gap-y-3 text-sm">
      <a className={linkClass} href="/portal-admin/reset-password">Reset password</a>
      <a className={linkClass} href="/portal-admin/mailbox-recovery">Lost access to your email?</a>
    </nav>
  );
}

function PasswordResetForm({action, complete}: {action: StaffAction; complete?: boolean}) {
  const [state, submit] = useActionState(action, {kind: "reset"});
  if (state.kind === "reset-done") return <Notice message={state.message} error={false} />;
  return (
    <form action={submit} className="grid gap-4">
      <Notice message={state.message} error={complete} />
      <EmailField />
      {complete && (
        <>
          <CodeField label="Code from your reset email" recovery />
          <StaffField label="New password (at least 15 characters)" name="password" autoComplete="new-password" type="password" minLength={15} maxLength={256} />
          <StaffField label="Repeat new password" name="repeatPassword" autoComplete="new-password" type="password" minLength={15} maxLength={256} />
        </>
      )}
      <Submit>{complete ? "Change password" : "Email a reset code"}</Submit>
    </form>
  );
}

export function PasswordReset({enabled}: {enabled: boolean}) {
  return (
    <StaffShell>
      <StaffTitle>Reset staff password</StaffTitle>
      {enabled ? (
        <>
          <section className="grid gap-4" aria-labelledby="reset-request">
            <h2 id="reset-request" className="text-lg font-semibold">Request a code</h2>
            <PasswordResetForm action={requestStaffReset} />
          </section>
          <section className="grid gap-4 border-t border-slate-700 pt-5" aria-labelledby="reset-complete">
            <h2 id="reset-complete" className="text-lg font-semibold">Enter your code and new password</h2>
            <PasswordResetForm action={setStaffPassword} complete />
          </section>
        </>
      ) : <p>Online password reset is unavailable. Contact your ChromaPages administrator to recover access.</p>}
      <a className={linkClass} href="/portal-admin/login">Back to staff sign-in</a>
    </StaffShell>
  );
}
