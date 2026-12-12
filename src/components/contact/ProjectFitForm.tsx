"use client";

import {useActionState, useEffect, useRef, useState} from "react";
import {submitProjectFit, type ProjectFitState} from "@/app/contact/actions";
import {ChromaEdge} from "@/components/ui/ChromaEdge";
import {trackEvent, trackProjectCompletion} from "@/lib/analytics";
import {serviceOffers} from "@/lib/service-offers";
import {intakeRequestTypes, type IntakeRequestType, type ProjectFitService} from "@/types/intake";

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

export function ProjectFitForm({attemptKey, serviceHint, existingClient, portalEnabled, email, shortCare = false}: {
  email: string;
  shortCare?: boolean;
  attemptKey: string;
  serviceHint?: ProjectFitService;
  existingClient: boolean;
  portalEnabled: boolean;
}) {
  const [reason, setReason] = useState<IntakeRequestType | "">(existingClient ? "client" : serviceHint ? "prospect" : "");
  const [state, formAction, isPending] = useActionState(submitProjectFit, initialState);
  const form = useRef<HTMLFormElement>(null);
  const draft = useRef<FormData | null>(null);
  const receiptHeading = useRef<HTMLHeadingElement>(null);
  const trackedStart = useRef(false);
  const trackedCompletion = useRef(false);
  const isProspect = reason === "prospect";
  const [expandedTask, setExpandedTask] = useState<string>();
  const showShortCare = shortCare && expandedTask === undefined;
  useEffect(() => {
    if (expandedTask !== undefined) form.current?.querySelector<HTMLSelectElement>('[name="industry"]')?.focus();
  }, [expandedTask]);
  const isShortMessage = reason === "client" || reason === "question";

  useEffect(() => {
    if (!state.success) return;
    receiptHeading.current?.focus();
    if (state.requestType === "prospect" && !trackedCompletion.current) {
      trackedCompletion.current = true;
      void trackProjectCompletion(attemptKey);
    }
  }, [state.success, state.requestType, attemptKey]);

  useEffect(() => {
    if (isPending || !state.message || !draft.current || !form.current) return;
    const submittedForm = form.current;
    for (const [name, value] of draft.current) {
      const field = submittedForm.elements.namedItem(name);
      if (typeof value === "string" && (field instanceof HTMLInputElement ||
        field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement)) {
        field.value = value;
      }
    }
    const invalid = submittedForm.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled)');
    (invalid ?? submittedForm.querySelector<HTMLElement>('[role="alert"]'))?.focus();
  }, [isPending, state]);

  const fieldState = (name: string) => ({
    "aria-invalid": Boolean(state.errors?.[name]),
    "aria-describedby": state.errors?.[name] ? `${name}-error` : undefined,
  });
  const fieldError = (name: string) => state.errors?.[name] ? (
    <span id={`${name}-error`} className="text-sm font-normal text-red-700">{state.errors[name][0]}</span>
  ) : null;

  if (state.success) {
    return (
      <div className="relative overflow-hidden rounded-xl border border-teal/40 bg-paper p-8 text-ink shadow-[0_12px_32px_rgba(35,105,140,0.08)] sm:p-12">
        <ChromaEdge />
        <div className="max-w-xl">
          <h2 ref={receiptHeading} tabIndex={-1} className="scroll-mt-24 font-display text-3xl font-semibold tracking-[-0.03em] sm:text-4xl text-ink">
            Message received
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink/80">
            {state.message}
          </p>
          {state.reference ? <p className="mt-3 font-semibold">Reference: {state.reference}</p> : null}
          <p className="mt-4 leading-7">
            To follow up, email{" "}
            <a href={`mailto:${email}`} className="font-semibold wrap-anywhere text-indigo underline underline-offset-4">{email}</a>
            {" "}with your reference. You don’t need to submit the form again.
          </p>
          {state.requestType === "client" && portalEnabled && (
            <p className="mt-3 leading-7">
              For private project details, use your{" "}
              <a href="/portal/login" className="font-semibold text-indigo underline underline-offset-4">invited client portal</a>.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <form ref={form} action={formAction} onFocus={({target}) => {
      // Reverse tabbing can leave the focused control behind the sticky header.
      const group = target.closest("label") ?? target;
      if (group.getBoundingClientRect().top < 80) group.scrollIntoView({block: "start"});
    }} onChange={(event) => {
      if (trackedStart.current) return;
      const field = event.target;
      if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)
        || field.name === "hpField" || field.type === "hidden" || !field.value.trim()) return;
      const startingProject = field instanceof HTMLSelectElement && field.name === "requestType"
        ? field.value === "prospect"
        : isProspect;
      if (startingProject) trackedStart.current = trackEvent("project_fit_start");
    }} onSubmit={(event) => {
      draft.current = new FormData(event.currentTarget);
    }} className="relative rounded-xl border border-ink/15 bg-white p-4 sm:p-8">
      <input type="hidden" name="attemptKey" value={attemptKey} />
      {/* Anti-spam Honeypot Field */}
      <input type="text" name="hpField" className="hidden" tabIndex={-1} autoComplete="off" />

      {state.message && !state.success ? (
        <div role="alert" tabIndex={-1} className="mb-8 scroll-mt-24 rounded-lg border border-red-500/20 bg-red-50 p-4 text-sm font-medium text-red-800">
          {state.message}
        </div>
      ) : null}

      <fieldset disabled={isPending} className="min-w-0 space-y-6">
          <p className="mb-4 text-sm text-ink/75">Required unless marked optional.</p>
          <label className={labelClass}>
            Why are you getting in touch?
            <select
              required
              name="requestType"
              value={reason}
              onChange={(event) => setReason(intakeRequestTypes.find((type) => type === event.target.value) ?? "")}
              {...fieldState("requestType")}
              aria-describedby={reason === "client" ? "existing-client-guidance" : fieldState("requestType")["aria-describedby"]}
              className={selectClass}
            >
              <option value="">Choose a reason</option>
              <option value="prospect">New project</option>
              <option value="client">Existing client</option>
              <option value="question">General question</option>
            </select>
            {fieldError("requestType")}
          </label>
          {reason === "client" && <ExistingClientGuidance portalEnabled={portalEnabled} />}

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <label className={labelClass}>
              Full name
              <input
                required
                name="name"
                type="text"
                maxLength={120}
                autoComplete="name"
                {...fieldState("name")}
                className={fieldClass}
              />
              {fieldError("name")}
            </label>

            <label className={labelClass}>
              Reply email
              <input
                required
                name="email"
                type="email"
                spellCheck={false}
                maxLength={254}
                autoComplete="email"
                {...fieldState("email")}
                className={fieldClass}
              />
              {fieldError("email")}
            </label>
          </div>

        <fieldset disabled={!isShortMessage} hidden={!isShortMessage} className="min-w-0">
          <label className={labelClass}>
            Message
            <textarea
              required
              name="message"
              minLength={10}
              maxLength={10000}
              rows={6}
              {...fieldState("message")}
              className={fieldClass}
            />
            {fieldError("message")}
          </label>
        </fieldset>

        <fieldset disabled={!isProspect} hidden={!isProspect} className="min-w-0 space-y-6">
          <legend className="mb-4 font-display text-xl font-semibold text-indigo">01 / Project Fit</legend>
        <div className="grid grid-cols-1 gap-6 border-b border-ink/10 pb-8">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <label className={labelClass}>
              Company or firm name
              <input
                required
                name="company"
                type="text"
                maxLength={120}
                autoComplete="organization"
                {...fieldState("company")}
                placeholder="Apex Advisory Group"
                className={fieldClass}
              />
              {fieldError("company")}
            </label>

            <label className={labelClass}>
              Current website (optional)
              <input
                name="website"
              type="text"
              inputMode="url"
              autoComplete="url"
              spellCheck={false}
              maxLength={500}
                {...fieldState("website")}
                placeholder="https://company.com"
                className={fieldClass}
              />
              {fieldError("website")}
            </label>
          </div>

          {showShortCare ? (
            <>
              <p className="font-semibold text-ink">Service of interest · Website &amp; App Care</p>
              <input type="hidden" name="serviceInterest" value="website-app-care" />
              <label className={labelClass}>
                What task should your website or app help someone complete?
                <textarea required name="careTask" minLength={5} maxLength={1500} rows={4} {...fieldState("careTask")} className={fieldClass} />
                {fieldError("careTask")}
              </label>
              <button type="button" className="min-h-11 justify-self-start text-left font-semibold text-indigo underline underline-offset-4"
                onClick={() => setExpandedTask(form.current?.querySelector<HTMLTextAreaElement>('[name="careTask"]')?.value ?? "")}>
                Choose another service or use the full form
              </button>
            </>
          ) : (
          <label className={labelClass}>
            Industry or sector
            <select
              required
              name="industry"
              defaultValue="other"
              {...fieldState("industry")}
              className={selectClass}
            >
              <option value="accounting-advisory">Tax, Accounting & Advisory</option>
              <option value="restaurant-qsr">Restaurant & QSR Growth Brands</option>
              <option value="professional-services">B2B Professional Services / Consulting</option>
              <option value="insurance">Insurance & Financial Risk</option>
              <option value="hospitality">Multi-Location Hospitality & Venues</option>
              <option value="contractor-trades">Contractors & Trade Services (BuiltExpert)</option>
              <option value="nonprofit-church">Churches & Non-Profits (ServeStrategy)</option>
              <option value="other">Other Service Business</option>
            </select>
            {fieldError("industry")}
          </label>
          )}
        </div>

        {!showShortCare && <>
        {/* Section 2: Trigger & Tension */}
        <fieldset className="grid min-w-0 grid-cols-1 gap-6 border-b border-ink/10 pb-8">
          <legend className="mb-4 font-display text-xl font-semibold text-indigo">
            02 / What you need
          </legend>

          <label className={labelClass}>
            Why is this a priority now?
            <span className="font-normal leading-5 text-ink/75">
              For example, a new website launch, recurring bugs, or a process your team struggles with.
            </span>
            <textarea
              required
              name="trigger"
              maxLength={1500}
              {...fieldState("trigger")}
              rows={3}
              className={fieldClass}
            />
            {fieldError("trigger")}
          </label>

          <label className={labelClass}>
            What should this help people do?
            <textarea
              required
              name="desiredAction"
              defaultValue={expandedTask}
              maxLength={1500}
              {...fieldState("desiredAction")}
              rows={2}
              className={fieldClass}
            />
            {fieldError("desiredAction")}
          </label>
        </fieldset>

        {/* Section 3: Engagement Scope & Parameters */}
        <fieldset className="grid min-w-0 grid-cols-1 gap-6 border-b border-ink/10 pb-8">
          <legend className="mb-4 font-display text-xl font-semibold text-indigo">
            03 / Project details
          </legend>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <label className={labelClass}>
              Service of interest
              <select
                required
                name="serviceInterest"
                defaultValue={serviceHint ?? "unsure"}
                {...fieldState("serviceInterest")}
                className={selectClass}
              >
                {serviceOffers.map(({slug, title}) => <option key={slug} value={slug}>{title}</option>)}
                <option value="unsure">Not sure yet</option>
              </select>
              {fieldError("serviceInterest")}
            </label>

            <label className={labelClass}>
              Budget readiness
              <select
                required
                name="investmentRange"
                defaultValue="flexible"
                {...fieldState("investmentRange")}
                className={selectClass}
              >
                <option value="flexible">Still planning</option>
                <option value="budget-set">Budget set</option>
              </select>
              {fieldError("investmentRange")}
            </label>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <label className={labelClass}>
              Target timeline
              <select
                required
                name="timeline"
                defaultValue="1-3-months"
                {...fieldState("timeline")}
                className={selectClass}
              >
                <option value="immediate">Immediate (Ready to begin within 2–4 weeks)</option>
                <option value="1-3-months">1–3 Months</option>
                <option value="3-6-months">3–6 Months</option>
                <option value="exploratory">Exploratory / Planning Ahead</option>
              </select>
              {fieldError("timeline")}
            </label>

            <label className={labelClass}>
              Decision authority
              <select
                required
                name="isDecisionMaker"
                defaultValue="evaluating"
                {...fieldState("isDecisionMaker")}
                className={selectClass}
              >
                <option value="yes">Founder / Owner / Managing Principal</option>
                <option value="partner">Executive Partner / Leadership Committee</option>
                <option value="marketing-lead">Marketing or Operations Director</option>
                <option value="evaluating">Evaluating on behalf of leadership</option>
              </select>
              {fieldError("isDecisionMaker")}
            </label>
          </div>

          <label className={labelClass}>
            Additional notes (optional)
            <textarea
              name="notes"
              maxLength={3000}
              {...fieldState("notes")}
              rows={2}
              placeholder="Any specific integrations, team requirements, or reference websites..."
              className={fieldClass}
            />
            {fieldError("notes")}
          </label>
        </fieldset>
        </>}
        </fieldset>

        {isProspect && <p className="text-sm leading-6 text-ink/80">If you’d like a call, mention it in your message. Sending an inquiry doesn’t book a time.</p>}
        <div className="flex flex-col items-start justify-between gap-4 pt-2 sm:flex-row sm:items-center">
          <p className="text-sm leading-5 text-ink/75">
            Leave out passwords, payment details, and confidential information. Keep your receipt for follow-up.
          </p>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex w-full shrink-0 scroll-mt-24 items-center justify-center rounded-lg bg-teal px-6 py-3.5 text-sm font-semibold text-canvas transition-colors hover:bg-indigo disabled:opacity-50 sm:w-auto focus-visible:outline-2 focus-visible:outline-teal"
          >
            {isPending ? "Sending…" : "Send message"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
