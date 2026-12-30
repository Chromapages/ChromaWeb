"use client";

import Image from "next/image";
import {useActionState, useEffect, useId, useRef, useState, type ComponentProps} from "react";
import {useFormStatus} from "react-dom";
import {
  cancelStaffSignIn, requestStaffReset, setStaffPassword, staffSignIn, submitStaffEmailCode,
} from "./form-actions";
import type {AuthState} from "./auth-state";
import login from "./login/EmployeeLogin.module.css";
import {StaffInstall} from "./StaffPwa";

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

function EmailField({value, onChange}: Pick<ComponentProps<"input">, "value" | "onChange"> = {}) {
  return <StaffField label="Staff email" name="email" type="email" autoComplete="username" spellCheck={false}
    autoCapitalize="none" maxLength={254} value={value} onChange={onChange} />;
}

function CodeField({label, recovery = false}: {label: string; recovery?: boolean}) {
  return <StaffField label={label} name="code" inputMode="numeric" autoComplete="one-time-code" spellCheck={false}
    maxLength={recovery ? 10 : 6} pattern={recovery ? "[0-9]{6,10}" : "[0-9]{6}"} />;
}

function Submit({children, pendingLabel, secondary = false}: {children: string; pendingLabel?: string; secondary?: boolean}) {
  const {pending, data} = useFormStatus();
  const label = pending && (!pendingLabel || data?.get("intent") !== "resend") ? pendingLabel ?? "Please wait…" : children;
  return (
    <>
      <button disabled={pending} type="submit" className={secondary ? login.secondary :
        `${login.submit} min-h-11 justify-self-start rounded-lg bg-teal px-5 py-2.5 font-semibold text-white hover:bg-teal/80 disabled:opacity-60`}>
        {label}
      </button>
      {pendingLabel && <span role="status" className="sr-only">{label === pendingLabel ? pendingLabel : ""}</span>}
    </>
  );
}

function Notice({message, error = true}: {message?: string; error?: boolean}) {
  const text = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (message) text.current?.focus();
  }, [message]);
  if (!message) return null;
  return <p ref={text} tabIndex={-1} role={error ? "alert" : "status"}
    className={error ? `${login.error} text-red-300` : "text-slate-200"}>{message}</p>;
}

export function StaffShell({children, employee = false}: {children: React.ReactNode; employee?: boolean}) {
  if (employee) {
    return (
      <div className={login.frame}>
        <div className={login.art} aria-hidden="true" />
        <main id="main-content" tabIndex={-1} className={login.main}>
          <div className={login.content}>
            <Image className={login.wordmark} src="/brand/staff-sign-in-wordmark.webp" alt="ChromaPages"
              width={486} height={98} unoptimized />
            {children}
          </div>
        </main>
      </div>
    );
  }
  return <main id="main-content" tabIndex={-1} className={`${login.compact} mx-auto grid w-full max-w-md gap-5 px-6 py-12 sm:py-20`}>
    <Image className="staff-mobile-only" src="/brand/staff-sign-in-wordmark.webp" alt="ChromaPages"
      width={142} height={29} unoptimized />
    {children}
  </main>;
}

export function StaffTitle({children, focus = false}: {children: string; focus?: boolean}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focus) heading.current?.focus();
  }, [children, focus]);
  return <h1 ref={heading} tabIndex={-1} className="font-display text-3xl font-semibold text-balance">{children}</h1>;
}

export function StaffSignInForm({initial, lockedMessage, onComplete, onCancel, employee = false}: {
  initial: AuthState;
  lockedMessage?: string;
  onComplete?: () => void;
  onCancel?: () => void;
  employee?: boolean;
}) {
  const [restart, setRestart] = useState(0);
  return (
    <SignInStep key={String(restart)} initial={restart ? {kind: "sign-in"} : initial}
      lockedMessage={lockedMessage} onComplete={onComplete} employee={employee} returning={restart > 0}
      onCancel={() => {
        onCancel?.();
        setRestart((value) => value + 1);
      }}
    />
  );
}

function EmployeePassword() {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className={login.password}>
      <div className={login.passwordHeading}>
        <label htmlFor={id}>Password</label>
        <a href="/portal-admin/reset-password">Reset password</a>
      </div>
      <div className={login.passwordField}>
        <input id={id} name="password" type={visible ? "text" : "password"} autoComplete="current-password"
          spellCheck={false} autoCapitalize="none" maxLength={256} required />
        <button type="button" aria-controls={id} aria-label={visible ? "Hide password" : "Show password"}
          onClick={() => setVisible((value) => !value)}>{visible ? "Hide" : "Show"}</button>
      </div>
    </div>
  );
}

function SignInStep({initial, lockedMessage, onComplete, onCancel, employee, returning}: {
  initial: AuthState; lockedMessage?: string; onComplete?: () => void; onCancel: () => void;
  employee: boolean; returning: boolean;
}) {
  const [state, signIn] = useActionState(onComplete ? inlineSignIn : staffSignIn, initial);
  const [email, setEmail] = useState("");

  if (state.kind === "challenge" || state.kind === "denied") {
    return (
      <VerifyEmail initial={state} onComplete={onComplete} onCancel={onCancel} employee={employee} />
    );
  }
  return (
    <StaffShell employee={employee}>
      <StaffTitle focus={Boolean(lockedMessage) || (employee && returning)}>
        {employee ? "Staff sign-in" : "Contact inbox"}
      </StaffTitle>
      <p className={employee ? login.intro : "text-slate-300"}>
        {employee ? "We’ll email you a code to finish signing in to the Contact inbox." :
          lockedMessage ?? "Sign in with your ChromaPages staff account."}
      </p>
      <form action={signIn} className="grid gap-5">
        <Notice message={state.message} />
        {employee ? (
          <>
            <EmailField value={email} onChange={(event) => setEmail(event.target.value)} />
            <EmployeePassword />
          </>
        ) : (
          <>
            <EmailField />
            <StaffField label="Password" name="password" type="password" autoComplete="current-password" maxLength={256} />
          </>
        )}
        <Submit pendingLabel={employee ? "Checking your sign-in…" : undefined}>
          {employee ? "Continue to email code" : "Sign in"}
        </Submit>
      </form>
      <RecoveryLinks hideReset={employee} />
      {employee && <StaffInstall />}
    </StaffShell>
  );
}

function Resend({retryAt, sent, employee}: {retryAt?: string | null; sent?: boolean; employee: boolean}) {
  const {pending, data} = useFormStatus();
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
  const requesting = employee && pending && data?.get("intent") === "resend";
  return (
    <div className="grid gap-2">
      <button type="submit" name="intent" value="resend" formNoValidate disabled={pending || waiting}
        aria-describedby={waiting ? "staff-code-wait" : undefined}
        className={`${linkClass} min-h-11 justify-self-start font-semibold disabled:text-slate-400`}>
        {requesting ? "Requesting a code…" : sent ? "Resend code" : "Send a new code"}
      </button>
      {employee && <span role="status" className="sr-only">{requesting ? "Requesting a code…" : ""}</span>}
      {waiting && (
        <p className="text-sm text-slate-300" id="staff-code-wait">
          {seconds === null ? "Wait before requesting another code." :
            seconds >= 60 ? `Try again in about ${Math.ceil(seconds / 60)} min.` : `Try again in ${seconds} sec.`}
        </p>
      )}
    </div>
  );
}

function VerifyEmail({initial, onComplete, onCancel, employee}: {
  initial: AuthState; onComplete?: () => void; onCancel: () => void; employee: boolean;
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
    <StaffShell employee={employee}>
      <StaffTitle focus>{status.kind === "denied" ? "Staff access required" : "Check your email"}</StaffTitle>
      {complete ? <p role="status">Opening the inbox…</p> : status.kind !== "challenge" ? <Notice message={status.message} /> : (
        <form action={submit} className="grid gap-4">
          <p className={employee ? login.codeHelp : "wrap-anywhere text-slate-300"} role="status">
            {sent ? <>We sent a six-digit sign-in code to {status.destination ?? initial.destination}.</> :
              employee ? <>If no code arrived, request a new one below.</> :
                <>Your sign-in code goes to {status.destination ?? initial.destination}.</>}
            {" "}Use the latest code. It expires after 10 minutes.
          </p>
          <Notice message={status.message} />
          <CodeField label="Sign-in code from your email" />
          <Submit pendingLabel={employee ? "Verifying code…" : undefined}>Verify code</Submit>
          <Resend key={retryAt ?? "ready"} retryAt={retryAt} sent={sent} employee={employee} />
        </form>
      )}
      {!complete && (
        <>
          <form action={cancel} className="grid gap-3">
            <Notice message={cancelled.message !== initial.message ? cancelled.message : undefined} />
            <Submit secondary={employee}>Back to sign-in</Submit>
          </form>
          <RecoveryLinks />
        </>
      )}
    </StaffShell>
  );
}

function RecoveryLinks({hideReset = false}: {hideReset?: boolean}) {
  // A full navigation keeps this private workflow separate from pages with tracking scripts.
  return (
    <nav aria-label="Staff account recovery" className={`${login.recovery} flex flex-wrap gap-x-5 gap-y-3 text-sm`}>
      {!hideReset && <a className={linkClass} href="/portal-admin/reset-password">Reset password</a>}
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
