"use client";

import {type FormEvent, useEffect, useRef, useState} from "react";
import {submitProjectFit, type ProjectFitState} from "@/app/contact/actions";
import {ChromaEdge} from "@/components/ui/ChromaEdge";
import {trackEvent, trackProjectCompletion} from "@/lib/analytics";
import {needs} from "@/lib/contact-needs";
import type {ProjectFitService} from "@/types/intake";

const initialState: ProjectFitState = {
  success: false,
};

const labelClass = "grid min-w-0 scroll-mt-24 content-start gap-2 text-sm font-semibold text-ink";
const fieldClass = "min-w-0 w-full rounded-lg border border-ink/55 bg-white px-3 py-3 text-base font-normal text-ink placeholder:text-ink/65 hover:border-teal focus:border-indigo aria-invalid:border-red-700";
const selectClass = `${fieldClass} cursor-pointer whitespace-normal [appearance:base-select] [&::picker(select)]:[appearance:base-select] [&::picker(select)]:w-[anchor-size(width)] [&::picker(select)]:min-w-0 [&::picker(select)]:rounded-lg [&_option]:min-h-11 [&_option]:px-3 [&_option]:py-2 [&_option]:leading-5 [&_option:checked]:bg-indigo/10 [&_option:focus-visible]:-outline-offset-3! [&_option]:whitespace-normal`;

export function ExistingClientGuidance({portalEnabled, formAvailable = true}: {
  portalEnabled: boolean;
  formAvailable?: boolean;
}) {
  return (
    <p id="existing-client-guidance" className="text-sm leading-6 text-ink/80">
      {portalEnabled && (
        <>If you’ve been invited, <a href="/portal/login" className="font-semibold text-indigo underline underline-offset-4">sign in to the client portal</a> for private project details.{" "}</>
      )}
      {formAvailable ? "You can use this form or email support." : "You can email support."}
    </p>
  );
}

function revealControl(target: HTMLElement) {
  const label = target.closest("label") ?? target;
  const view = window.visualViewport;
  const top = (view?.offsetTop ?? 0) + (window.innerWidth >= 1024 ? 80 : 64);
  const bottom = (view?.offsetTop ?? 0) + (view?.height ?? window.innerHeight)
    - (parseFloat(document.documentElement.style.scrollPaddingBottom) || 8);
  const box = label.getBoundingClientRect();
  const end = (label.querySelector('[id$="-error"]') ?? target).getBoundingClientRect().bottom;
  if (box.top < top || end > bottom) {
    const start = end - box.top <= bottom - top ? box.top : target.getBoundingClientRect().top;
    window.scrollBy({top: start - top, behavior: "instant"});
  }
}

export function ProjectFitForm({attemptKey, serviceHint, existingClient, portalEnabled, email}: {
  email: string;
  attemptKey: string;
  serviceHint?: ProjectFitService;
  existingClient: boolean;
  portalEnabled: boolean;
}) {
  const [need, setNeed] = useState<string>(existingClient ? "client" : serviceHint ?? "");
  const selection = needs.find((item) => item.value === need);
  const project = Boolean(selection && need !== "client" && need !== "question");
  const [state, setState] = useState<ProjectFitState>(initialState);
  const [status, setStatus] = useState("");
  const pending = Boolean(status);
  const key = useRef(attemptKey);
  const sending = useRef<(() => void) | null>(null);
  const uncertain = useRef<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const receiptHeading = useRef<HTMLHeadingElement>(null);
  const trackedStart = useRef(false);
  const trackedCompletion = useRef(false);
  const [confirmNew, setConfirmNew] = useState(false);

  useEffect(() => {
    const viewport = window.visualViewport;
    const reveal = () => {
      const target = document.activeElement;
      if (target instanceof HTMLElement && form.current?.contains(target)) revealControl(target);
    };
    viewport?.addEventListener("resize", reveal);
    return () => {
      sending.current?.();
      viewport?.removeEventListener("resize", reveal);
    };
  }, []);

  useEffect(() => {
    if (state.success) {
      receiptHeading.current?.focus();
      if (state.requestType === "prospect" && !trackedCompletion.current) {
        trackedCompletion.current = true;
        void trackProjectCompletion(key.current);
      }
      return;
    }
    if (pending) {
      // Enter can submit from an input while the feedback is below the fold.
      const button = form.current?.querySelector<HTMLButtonElement>('button[type="submit"]');
      if (button) revealControl(button);
      return;
    }
    if (!state.message && !confirmNew) return;
    const invalid = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled)');
    const details = invalid?.closest("details");
    if (details) details.open = true;
    (invalid ?? form.current?.querySelector<HTMLElement>('[role="alert"]'))?.focus();
  }, [state, pending, confirmNew]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || confirmNew) return;
    const data = new FormData(event.currentTarget);
    const errors: Record<string, string[]> = {};
    if (!selection) errors.need = ["Choose what you need help with."];
    const reply = event.currentTarget.elements.namedItem("email");
    if (reply instanceof HTMLInputElement && !reply.validity.valid) {
      errors.email = ["Enter an email address where we can reply."];
    }
    if (String(data.get("message") ?? "").trim().length < 10) {
      errors.message = ["Please write at least 10 characters."];
    }
    if (Object.keys(errors).length) {
      setState({...state, errors, message: "Review the highlighted fields and try again."});
      return;
    }
    const snapshot = JSON.stringify([...data.entries()]);
    // An earlier request may already be stored. Never turn an edit into a silent duplicate.
    if (state.recovery === "conflict" || (uncertain.current !== null && uncertain.current !== snapshot)) {
      setConfirmNew(true);
      form.current?.querySelector<HTMLElement>('[role="alert"]')?.focus();
      return;
    }
    setConfirmNew(false);
    setStatus(uncertain.current ? "Retrying your message…" : "Sending your message…");
    setState(initialState);
    data.set("attemptKey", key.current);
    const unconfirmed: ProjectFitState = {
      success: false, recovery: "uncertain",
      message: "We couldn’t confirm receipt. Your answers are still here. Try again to check or finish sending.",
    };
    // Time out our wait only. The original save may still complete on the server.
    const slow = window.setTimeout(() => setStatus("Still waiting for confirmation."), 5000);
    const expire = () => finish(unconfirmed);
    sending.current = expire;
    const deadline = window.setTimeout(expire, 15000);

    function finish(result: ProjectFitState) {
      if (sending.current !== expire) return;
      window.clearTimeout(slow);
      window.clearTimeout(deadline);
      sending.current = null;
      if (result.recovery === "uncertain") uncertain.current = snapshot;
      setState(result);
      setStatus("");
    }

    try {
      finish(await submitProjectFit(initialState, data));
    } catch {
      finish(unconfirmed);
    }
  }

  function startNew() {
    key.current = crypto.randomUUID();
    uncertain.current = null;
    setConfirmNew(false);
    setState(initialState);
    form.current?.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus();
  }

  const fieldState = (name: string) => ({
    "aria-invalid": Boolean(state.errors?.[name]),
    "aria-describedby": state.errors?.[name] ? name + "-error" : undefined,
  });
  const fieldError = (name: string) => state.errors?.[name] ? (
    <span id={name + "-error"} className="text-sm font-normal text-red-700">{state.errors[name][0]}</span>
  ) : null;

  if (state.success && state.reference) {
    return (
      <div className="relative rounded-xl border border-teal/40 bg-white p-6 sm:p-8">
        <ChromaEdge />
        <h2 ref={receiptHeading} tabIndex={-1} className="scroll-mt-24 font-display text-2xl font-bold">
          We received your message.
        </h2>
        <p className="mt-4">Your reference is <strong>{state.reference}</strong>. We’ll reply by email.</p>
        <p className="mt-3 text-sm leading-6">For follow-up, email <a className="text-indigo underline" href={`mailto:${email}`}>{email}</a> with your reference. You don’t need to send the form again.</p>
        {state.requestType === "client" && portalEnabled && (
          <a href="/portal/login" className="mt-4 inline-block font-semibold text-indigo underline">Sign in for private project details</a>
        )}
      </div>
    );
  }

  return (
    <form noValidate method="post" ref={form} onSubmit={send} className="min-w-0 rounded-xl border border-ink/15 bg-white p-4 sm:p-8"
      onFocus={({target}) => revealControl(target)}
      onChange={({target}) => {
        if (trackedStart.current || !(target instanceof HTMLSelectElement || target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
        if (!target.value.trim() || target.name === "hpField") return;
        if (target.name === "need" ? !["client", "question"].includes(target.value) : project) {
          trackedStart.current = trackEvent("project_fit_start");
        }
      }}>
      <input type="text" name="hpField" className="hidden" tabIndex={-1} autoComplete="off" />
      {(state.message || confirmNew) && (
        <div role="alert" tabIndex={-1} className="mb-5 scroll-mt-24 rounded-lg border border-red-500/30 bg-red-50 p-4 text-sm text-red-900">
          {confirmNew ? "Your earlier message may already be saved. Restore the original text to retry, or start a separate request." : state.message}
          {" "}You can also email <a className="underline" href={`mailto:${email}`}>{email}</a>.
          {(confirmNew || state.recovery === "conflict") && (
            <div className="mt-2 flex flex-wrap gap-3">
              <button type="button" className="min-h-11 font-semibold underline" onClick={startNew}>Start a separate request</button>
              {confirmNew && <button type="button" className="min-h-11 underline" onClick={() => setConfirmNew(false)}>Keep editing</button>}
            </div>
          )}
        </div>
      )}
      <fieldset disabled={pending} className="grid min-w-0 gap-3 sm:gap-5">
        <legend className="sr-only">Contact details</legend>
        <label className={labelClass}>
          What do you need?
          <select required name="need" value={need} onChange={(event) => {
            setNeed(event.target.value);
            if (state.errors) setState({...state, errors: undefined, message: undefined});
          }}
            className={selectClass} {...fieldState("need")}>
            <option value="">Choose an option</option>
            {needs.map(({value, label}) => <option key={value} value={value}>{label}</option>)}
          </select>
          {fieldError("need")}
        </label>
        {need === "client" && <ExistingClientGuidance portalEnabled={portalEnabled} />}
        <label className={labelClass}>
          Reply email
          <input name="email" required type="email" autoComplete="email" inputMode="email" spellCheck={false}
            maxLength={254} className={fieldClass} {...fieldState("email")} />
          {fieldError("email")}
        </label>
        <label className={labelClass}>
          {selection?.prompt ?? "Tell us what you need"}
          <textarea name="message" required minLength={10} maxLength={6000} rows={3}
            className={fieldClass + " [@media(max-height:479px)]:h-20"} {...fieldState("message")} />
          {fieldError("message")}
          <span className="text-sm font-normal leading-5 text-ink/80">At least 10 characters. Please leave out passwords, payment details and confidential information.</span>
        </label>
        <details className="min-w-0 border-y border-ink/15">
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold text-indigo">Add details (optional)</summary>
          <div className="grid min-w-0 gap-4 pb-5 sm:grid-cols-2">
            <label className={labelClass}>Name
              <input name="name" autoComplete="name" maxLength={120} className={fieldClass} {...fieldState("name")} />
              {fieldError("name")}
            </label>
            {project && <>
              <label className={labelClass}>Company
                <input name="company" autoComplete="organization" maxLength={120} className={fieldClass} {...fieldState("company")} />
                {fieldError("company")}
              </label>
              <label className={labelClass}>Website
                <input name="website" inputMode="url" autoComplete="url" maxLength={500} className={fieldClass} {...fieldState("website")} />
                {fieldError("website")}
              </label>
              <label className={labelClass}>Timing
                <input name="timeline" maxLength={100} className={fieldClass} {...fieldState("timeline")} />
                {fieldError("timeline")}
              </label>
              <label className={labelClass}>Budget readiness
                <select name="budget" className={selectClass} {...fieldState("budget")}>
                  <option value="">Leave blank</option>
                  <option value="flexible">Still planning</option>
                  <option value="budget-set">Budget set</option>
                </select>
                {fieldError("budget")}
              </label>
            </>}
          </div>
        </details>
      </fieldset>
      <div className="relative mt-3 grid sm:mt-5 sm:max-w-72">
        <button type="submit" disabled={pending || confirmNew} className="min-h-14 scroll-mt-24 rounded-lg bg-teal px-2 py-1 text-sm font-semibold text-white hover:bg-indigo disabled:cursor-default">
          <span className={pending ? "sr-only" : undefined}>{state.recovery === "uncertain" ? "Try again" : "Send message"}</span>
        </button>
        <span role="status" aria-atomic="true" className="pointer-events-none absolute inset-0 grid place-items-center px-2 text-center text-sm font-semibold text-white">{status}</span>
      </div>
    </form>
  );
}
