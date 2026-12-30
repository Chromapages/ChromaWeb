"use client";

import {useActionState, useEffect, useRef, useState} from "react";
import {confirmClientCode, requestClientCode} from "../actions";
import styles from "./login.module.css";

type Step = "email" | "existing-code" | "requested-code";
type FocusTarget = "email" | "code" | "retry" | "error";

export function ClientSignIn({next}: {next: string}) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [focus, setFocus] = useState<{target: FocusTarget}>();
  const emailInput = useRef<HTMLInputElement>(null);
  const codeInput = useRef<HTMLInputElement>(null);
  const errorMessage = useRef<HTMLParagraphElement>(null);

  const [, send, sending] = useActionState(async (_: null, data: FormData) => {
    setError("");
    const result = await requestClientCode({}, data);
    if (result.notice && result.email) {
      setEmail(result.email);
      setCode("");
      setNotice(result.notice);
      setStep("requested-code");
      setFocus({target: "code"});
    } else if (result.error) {
      setError(result.error);
      setFocus({target: "error"});
    }
    return null;
  }, null);

  const [, verify, verifying] = useActionState(async (_: null, data: FormData) => {
    setError("");
    const result = await confirmClientCode({}, data);
    if (result.error) {
      setError(result.error);
      setFocus({target: "retry"});
    }
    return null;
  }, null);

  useEffect(() => {
    if (focus?.target === "email") emailInput.current?.focus();
    if (focus?.target === "code" || focus?.target === "retry") {
      codeInput.current?.focus();
      if (focus.target === "retry") codeInput.current?.select();
    }
    if (focus?.target === "error") errorMessage.current?.focus();
  }, [focus]);

  function changeStep(target: "email" | "existing-code") {
    setStep(target);
    setCode("");
    setNotice("");
    setError("");
    setFocus({target: target === "existing-code" && emailInput.current?.validity.valid ? "code" : "email"});
  }

  const enteringCode = step !== "email";
  const requested = step === "requested-code";
  const pending = sending || verifying;
  const emailField = (
    <div>
      <label className={styles.label} htmlFor="client-email">Invited email address</label>
      <input autoCapitalize="none" autoComplete="email" className={styles.input} id="client-email" maxLength={254}
        name="email" onChange={(event) => {
          setEmail(event.target.value);
          setCode("");
          setError("");
        }} readOnly={pending} ref={emailInput} required spellCheck={false} type="email" value={email} />
    </div>
  );
  const feedback = (
    <p className={error ? styles.error : styles.emptyMessage} id="client-sign-in-error" ref={errorMessage} role="alert" tabIndex={-1}>
      {error}
    </p>
  );

  return (
    <section aria-labelledby="client-sign-in-title" className={styles.panel}>
      <h1 className={styles.title} id="client-sign-in-title">Client portal</h1>
      {enteringCode ? (
        <>
          <h2 className={styles.stepTitle}>Enter your code</h2>
          <p className={styles.instructions} id="client-code-instructions">
            {requested ? `${notice} Return to this tab and paste your code.` : "Enter your invited email and the latest code from your inbox."}
          </p>
          <form action={verify} className={styles.form}>
            <input name="next" type="hidden" value={next} />
            {requested ? (
              <div className={styles.address}>
                <span>{email}</span>
                <input name="email" type="hidden" value={email} />
                <button className={styles.textAction} disabled={pending} onClick={() => changeStep("email")} type="button">
                  Edit email
                </button>
              </div>
            ) : emailField}
            <div>
              <label className={styles.label} htmlFor="client-code">Code from your email</label>
              <input aria-describedby={error ? "client-code-instructions client-sign-in-error" : "client-code-instructions"}
                autoComplete="one-time-code" className={`${styles.input} ${styles.code}`} id="client-code"
                inputMode="numeric" maxLength={10} name="code" onChange={(event) => {
                  setCode(event.target.value);
                  setError("");
                }} pattern="[0-9]{6,10}" readOnly={pending} ref={codeInput} required spellCheck={false}
                title="Enter the 6 to 10 digits from your sign-in email" type="text" value={code} />
            </div>
            {feedback}
            <button className={styles.primary} disabled={pending} type="submit">{verifying ? "Checking code…" : "Sign in"}</button>
          </form>
          {requested ? (
            <form action={send} className={styles.recovery}>
              <input name="email" type="hidden" value={email} />
              <button className={styles.textAction} disabled={pending} type="submit">
                {sending ? "Requesting code…" : "Send a new code"}
              </button>
            </form>
          ) : (
            <div className={styles.recovery}>
              <button className={styles.textAction} disabled={pending} onClick={() => changeStep("email")} type="button">
                Need a code?
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <p className={styles.intro}>Use the email address we invited. Sign in with a code from your inbox. No password needed.</p>
          <form action={send} className={styles.form}>
            {emailField}
            {feedback}
            <button className={styles.primary} disabled={pending} type="submit">
              {sending ? "Requesting code…" : "Email me a code"}
            </button>
          </form>
          <div className={styles.recovery}>
            <button className={styles.textAction} disabled={pending} onClick={() => changeStep("existing-code")} type="button">
              Already have a code?
            </button>
          </div>
        </>
      )}
      <p className="sr-only" role="status">
        {sending ? "Requesting code…" : verifying ? "Checking code…" : notice}
      </p>
      <div className={styles.help}>
        <p>No invitation, or can’t access that inbox?</p>
        <a className={styles.textAction} href="mailto:support@chromapages.com">Email support</a>
      </div>
    </section>
  );
}
