"use client";

import Link from "next/link";
import {useActionState, useEffect, useRef, useState} from "react";
import {submitProjectFit, type ProjectFitState} from "@/app/contact/actions";
import {ChromaEdge} from "@/components/ui/ChromaEdge";
import {intakeRequestTypes, type IntakeRequestType, type ProjectFitService} from "@/types/intake";

const initialState: ProjectFitState = {
  success: false,
};

export function ProjectFitForm({attemptKey, serviceHint}: {
  attemptKey: string;
  serviceHint?: ProjectFitService;
}) {
  const [reason, setReason] = useState<IntakeRequestType | "">(serviceHint ? "prospect" : "");
  const [state, formAction, isPending] = useActionState(submitProjectFit, initialState);
  const form = useRef<HTMLFormElement>(null);
  const draft = useRef<FormData | null>(null);
  const receiptHeading = useRef<HTMLHeadingElement>(null);
  const isProspect = reason === "prospect";
  const isShortMessage = reason === "client" || reason === "question";

  useEffect(() => {
    if (state.success) receiptHeading.current?.focus();
  }, [state.success]);

  useEffect(() => {
    if (isPending || !state.message || !draft.current || !form.current) return;
    for (const [name, value] of draft.current) {
      const field = form.current.elements.namedItem(name);
      if (typeof value === "string" && (field instanceof HTMLInputElement ||
        field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement)) {
        field.value = value;
      }
    }
  }, [isPending, state.message]);

  const fieldState = (name: string) => ({
    "aria-invalid": Boolean(state.errors?.[name]),
    "aria-describedby": state.errors?.[name] ? `${name}-error` : undefined,
  });
  const fieldError = (name: string) => state.errors?.[name] ? (
    <span id={`${name}-error`} className="text-sm font-normal normal-case text-red-700">{state.errors[name][0]}</span>
  ) : null;

  if (state.success) {
    return (
      <div className="relative overflow-hidden rounded-xl border border-teal/40 bg-paper p-8 text-ink shadow-[0_12px_32px_rgba(35,105,140,0.08)] sm:p-12">
        <ChromaEdge />
        <div className="max-w-xl">
          <h2 ref={receiptHeading} tabIndex={-1} className="font-display text-3xl font-semibold tracking-[-0.03em] sm:text-4xl text-ink">
            Message received
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink/80">
            {state.message}
          </p>
          {state.reference ? <p className="mt-3 font-semibold">Reference: {state.reference}</p> : null}
        </div>
      </div>
    );
  }

  return (
    <form ref={form} action={formAction} onSubmit={(event) => {
      draft.current = new FormData(event.currentTarget);
    }} className="relative rounded-xl border border-ink/15 bg-paper p-6 sm:p-10 [&_input]:min-w-0 [&_select]:min-w-0 [&_textarea]:min-w-0">
      <input type="hidden" name="attemptKey" value={attemptKey} />
      {/* Anti-spam Honeypot Field */}
      <input type="text" name="hpField" className="hidden" tabIndex={-1} autoComplete="off" />

      {state.message && !state.success ? (
        <div role="alert" className="mb-8 rounded-lg border border-red-500/20 bg-red-50 p-4 text-sm font-medium text-red-800">
          {state.message}
        </div>
      ) : null}

      <fieldset disabled={isPending} className="min-w-0 space-y-7">
          <label className="grid gap-2 text-sm font-semibold text-ink">
            Why are you getting in touch?
            <select
              required
              name="requestType"
              value={reason}
              onChange={(event) => setReason(intakeRequestTypes.find((type) => type === event.target.value) ?? "")}
              {...fieldState("requestType")}
              className="rounded-lg border border-ink/30 bg-canvas px-4 py-3 text-base focus-visible:outline-2 focus-visible:outline-teal"
            >
              <option value="">Choose a reason</option>
              <option value="prospect">New project</option>
              <option value="client">Existing client</option>
              <option value="question">General question</option>
            </select>
            {fieldError("requestType")}
          </label>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <label className="grid gap-2 text-xs font-semibold text-ink uppercase tracking-wide">
              Full name
              <input
                required
                name="name"
                type="text"
                maxLength={120}
                autoComplete="name"
                {...fieldState("name")}
                className="rounded-lg border border-ink/20 bg-canvas px-4 py-3 text-sm text-ink focus:border-teal focus:outline-none focus:ring-1 focus:ring-teal"
              />
              {fieldError("name")}
            </label>

            <label className="grid gap-2 text-xs font-semibold text-ink uppercase tracking-wide">
              Reply email
              <input
                required
                name="email"
                type="email"
                maxLength={254}
                autoComplete="email"
                {...fieldState("email")}
                className="rounded-lg border border-ink/20 bg-canvas px-4 py-3 text-sm text-ink focus:border-teal focus:outline-none focus:ring-1 focus:ring-teal"
              />
              {fieldError("email")}
            </label>
          </div>

        <fieldset disabled={!isShortMessage} hidden={!isShortMessage}>
          <label className="grid gap-2 text-sm font-semibold text-ink">
            Message
            <textarea
              required
              name="message"
              minLength={10}
              maxLength={10000}
              rows={6}
              {...fieldState("message")}
              className="rounded-lg border border-ink/30 bg-canvas px-4 py-3 text-base focus-visible:outline-2 focus-visible:outline-teal"
            />
            {fieldError("message")}
          </label>
        </fieldset>
        {reason === "client" ? (
          <p className="text-sm leading-6 text-ink/75">
            For private project details or files, use your{" "}
            <Link className="font-semibold text-indigo underline underline-offset-4" href="/portal">client portal</Link>.
          </p>
        ) : null}

        <fieldset disabled={!isProspect} hidden={!isProspect} className="min-w-0 space-y-7">
          <legend className="mb-3 font-display text-lg font-semibold text-ink">Project Fit</legend>
        <div className="grid grid-cols-1 gap-6 border-b border-ink/10 pb-8">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <label className="grid gap-2 text-xs font-semibold text-ink uppercase tracking-wide">
              Company / Firm Name *
              <input
                required
                name="company"
                type="text"
                maxLength={120}
                autoComplete="organization"
                {...fieldState("company")}
                placeholder="Apex Advisory Group"
                className="rounded-lg border border-ink/20 bg-canvas px-4 py-3 text-sm text-ink focus:border-teal focus:outline-none focus:ring-1 focus:ring-teal"
              />
              {fieldError("company")}
            </label>

            <label className="grid gap-2 text-xs font-semibold text-ink uppercase tracking-wide">
              Current Website URL
              <input
                name="website"
                type="text"
                maxLength={500}
                {...fieldState("website")}
                placeholder="https://company.com"
                className="rounded-lg border border-ink/20 bg-canvas px-4 py-3 text-sm text-ink focus:border-teal focus:outline-none focus:ring-1 focus:ring-teal"
              />
              {fieldError("website")}
            </label>
          </div>

          <label className="grid gap-2 text-xs font-semibold text-ink uppercase tracking-wide">
            Industry / Sector *
            <select
              required
              name="industry"
              defaultValue="other"
              {...fieldState("industry")}
              className="rounded-lg border border-ink/20 bg-canvas px-4 py-3 text-sm text-ink focus:border-teal focus:outline-none focus:ring-1 focus:ring-teal"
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
        </div>

        {/* Section 2: Trigger & Tension */}
        <fieldset className="grid min-w-0 grid-cols-1 gap-6 border-b border-ink/10 pb-8">
          <legend className="font-display text-lg font-semibold text-ink">
            02 / Trigger & Digital Mismatch
          </legend>

          <label className="grid gap-2 text-xs font-semibold text-ink uppercase tracking-wide">
            What changed that makes the website important now? *
            <span className="text-[11px] font-normal normal-case text-ink/60">
              E.g., higher pricing, advisory repositioning, new locations, marketing campaigns, leadership frustration.
            </span>
            <textarea
              required
              name="trigger"
              maxLength={1500}
              {...fieldState("trigger")}
              rows={3}
              placeholder="We recently expanded into advisory services and raised our fees, but our website still looks like a basic tax filing office."
              className="rounded-lg border border-ink/20 bg-canvas px-4 py-3 text-sm text-ink focus:border-teal focus:outline-none focus:ring-1 focus:ring-teal"
            />
            {fieldError("trigger")}
          </label>

          <label className="grid gap-2 text-xs font-semibold text-ink uppercase tracking-wide">
            What should qualified visitors understand or do more clearly? *
            <textarea
              required
              name="desiredAction"
              maxLength={1500}
              {...fieldState("desiredAction")}
              rows={2}
              placeholder="Book a high-value consultation, understand our partner depth, and trust our pricing before the first call."
              className="rounded-lg border border-ink/20 bg-canvas px-4 py-3 text-sm text-ink focus:border-teal focus:outline-none focus:ring-1 focus:ring-teal"
            />
            {fieldError("desiredAction")}
          </label>
        </fieldset>

        {/* Section 3: Engagement Scope & Parameters */}
        <fieldset className="grid min-w-0 grid-cols-1 gap-6 border-b border-ink/10 pb-8">
          <legend className="font-display text-lg font-semibold text-ink">
            03 / Engagement Parameters
          </legend>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <label className="grid gap-2 text-xs font-semibold text-ink uppercase tracking-wide">
              Likely Service Interest *
              <select
                required
                name="serviceInterest"
                defaultValue={serviceHint ?? "unsure"}
                {...fieldState("serviceInterest")}
                className="rounded-lg border border-ink/20 bg-canvas px-4 py-3 text-sm text-ink focus:border-teal focus:outline-none focus:ring-1 focus:ring-teal"
              >
                <option value="signature-website">Signature Website</option>
                <option value="landing-page-sprint">Landing Page Sprint</option>
                <option value="digital-product-build">Digital Product Build</option>
                <option value="growth-partnership">Growth Partnership</option>
                <option value="digital-elevation-audit">Digital Elevation Audit</option>
                <option value="website-care-plan">Website Care Plan</option>
                <option value="unsure">Not sure yet</option>
              </select>
              {fieldError("serviceInterest")}
            </label>

            <label className="grid gap-2 text-xs font-semibold text-ink uppercase tracking-wide">
              Budget readiness
              <select
                required
                name="investmentRange"
                defaultValue="flexible"
                {...fieldState("investmentRange")}
                className="rounded-lg border border-ink/20 bg-canvas px-4 py-3 text-sm text-ink focus:border-teal focus:outline-none focus:ring-1 focus:ring-teal"
              >
                <option value="flexible">Still planning</option>
                <option value="budget-set">Budget set</option>
              </select>
              {fieldError("investmentRange")}
            </label>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <label className="grid gap-2 text-xs font-semibold text-ink uppercase tracking-wide">
              Target Timeline *
              <select
                required
                name="timeline"
                defaultValue="1-3-months"
                {...fieldState("timeline")}
                className="rounded-lg border border-ink/20 bg-canvas px-4 py-3 text-sm text-ink focus:border-teal focus:outline-none focus:ring-1 focus:ring-teal"
              >
                <option value="immediate">Immediate (Ready to begin within 2–4 weeks)</option>
                <option value="1-3-months">1–3 Months</option>
                <option value="3-6-months">3–6 Months</option>
                <option value="exploratory">Exploratory / Planning Ahead</option>
              </select>
              {fieldError("timeline")}
            </label>

            <label className="grid gap-2 text-xs font-semibold text-ink uppercase tracking-wide">
              Decision Authority *
              <select
                required
                name="isDecisionMaker"
                defaultValue="evaluating"
                {...fieldState("isDecisionMaker")}
                className="rounded-lg border border-ink/20 bg-canvas px-4 py-3 text-sm text-ink focus:border-teal focus:outline-none focus:ring-1 focus:ring-teal"
              >
                <option value="yes">Founder / Owner / Managing Principal</option>
                <option value="partner">Executive Partner / Leadership Committee</option>
                <option value="marketing-lead">Marketing or Operations Director</option>
                <option value="evaluating">Evaluating on behalf of leadership</option>
              </select>
              {fieldError("isDecisionMaker")}
            </label>
          </div>

          <label className="grid gap-2 text-xs font-semibold text-ink uppercase tracking-wide">
            Additional Context or Specific Notes
            <textarea
              name="notes"
              maxLength={3000}
              {...fieldState("notes")}
              rows={2}
              placeholder="Any specific integrations, team requirements, or reference websites..."
              className="rounded-lg border border-ink/20 bg-canvas px-4 py-3 text-sm text-ink focus:border-teal focus:outline-none focus:ring-1 focus:ring-teal"
            />
            {fieldError("notes")}
          </label>
        </fieldset>
        </fieldset>

        {/* Submit Button */}
        <div className="flex flex-col items-start justify-between gap-4 pt-2 sm:flex-row sm:items-center">
          <p className="text-xs text-ink/60">
            Leave out passwords, payment details, and confidential information.
          </p>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex w-full items-center justify-center rounded-lg bg-teal px-8 py-3.5 text-sm font-semibold text-canvas transition-colors hover:bg-indigo disabled:opacity-50 sm:w-auto focus-visible:outline-2 focus-visible:outline-teal"
          >
            {isPending ? "Sending…" : "Send message"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
