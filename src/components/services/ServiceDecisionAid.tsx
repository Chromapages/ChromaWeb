"use client";

import {useEffect, useRef, useState} from "react";
import Link from "next/link";

import {ChromaEdge} from "@/components/ui/ChromaEdge";
import type {ServiceSlug} from "@/lib/service-offers";
import {recommendService, type ServicesEngagement} from "./servicesData";

type Answer = ServiceSlug | "unsure";
const questions = [
  {
    prompt: "What do you need help with?",
    options: [
      {value: "local-ai-setup-care", label: "Setting up a local AI assistant"},
      {value: "business-website-builds", label: "Building or replacing a business website"},
      {value: "website-app-care", label: "Maintaining an existing website or app"},
    ],
  },
  {
    prompt: "What are you starting with?",
    options: [
      {value: "local-ai-setup-care", label: "Internal procedures my team needs to find and use"},
      {value: "business-website-builds", label: "A website that needs a new build or redesign"},
      {value: "website-app-care", label: "A live website or app with updates or fixes to make"},
    ],
  },
  {
    prompt: "What outcome matters most?",
    options: [
      {value: "local-ai-setup-care", label: "Help my team find answers in approved procedures"},
      {value: "business-website-builds", label: "Help customers understand my services and get in touch"},
      {value: "website-app-care", label: "Keep the website or app I already use running well"},
    ],
  },
] as const satisfies ReadonlyArray<{prompt: string; options: ReadonlyArray<{value: Answer; label: string}>}>;

const actionClass = "inline-flex min-h-11 items-center justify-center rounded-lg bg-teal px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300";
const quietActionClass = "inline-flex min-h-11 items-center px-2 text-sm text-canvas underline underline-offset-4 hover:text-teal-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300";

export function ServiceDecisionAid({engagements}: {engagements: ServicesEngagement[]}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const launch = useRef<HTMLButtonElement>(null);
  const legend = useRef<HTMLLegendElement>(null);
  const result = useRef<HTMLHeadingElement>(null);
  const restoreLaunchFocus = useRef(false);
  const question = questions[step];
  const recommendation = question ? undefined : recommendService(engagements, answers);

  useEffect(() => {
    if (open) {
      (question ? legend.current : result.current)?.focus();
    } else if (restoreLaunchFocus.current) {
      launch.current?.focus();
      restoreLaunchFocus.current = false;
    }
  }, [open, question]);

  function close() {
    restoreLaunchFocus.current = true;
    setOpen(false);
  }

  return (
    <div data-quiz-open={open || undefined} className="relative rounded-xl border border-white/15 bg-white/[0.04] p-5 text-canvas sm:p-7">
      <ChromaEdge dark />
      <h2 className="font-display text-2xl font-bold">Not sure which service fits?</h2>
      {!open ? (
        <>
          <p className="mt-3 text-sm leading-6 text-canvas/75">Answer 3 questions about what you need. No email required.</p>
          <button className={`${actionClass} mt-5`} onClick={() => setOpen(true)} ref={launch} type="button">Find My Best Fit</button>
        </>
      ) : question ? (
        <form className="mt-4" onSubmit={(event) => {event.preventDefault(); setStep(step + 1);}}>
          <fieldset key={step}>
            <legend className="scroll-mt-24 text-base font-semibold" ref={legend} tabIndex={-1}>{step + 1} of {questions.length}: {question.prompt}</legend>
            <div className="mt-3 grid gap-2">
              {[...question.options, {value: "unsure" as const, label: "Not sure yet"}].map(({value, label}) => (
                <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-white/20 px-3 py-2 text-sm hover:border-teal-300 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-teal-300" key={value}>
                  <input checked={answers[step] === value} name="service-fit" onChange={() => {
                    setAnswers((current) => {
                      const updated = [...current];
                      updated[step] = value;
                      return updated;
                    });
                  }} required type="radio" value={value} />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className={actionClass} type="submit">{step + 1 === questions.length ? "See My Result" : "Next Question"}</button>
            {step > 0 ? <button className={quietActionClass} onClick={() => setStep(step - 1)} type="button">Back</button> : null}
            <button className={quietActionClass} onClick={close} type="button">Close</button>
          </div>
        </form>
      ) : (
        <div className="mt-4 rounded-lg border border-teal-300/40 p-4">
          <h3 className="scroll-mt-24 text-lg font-semibold" ref={result} tabIndex={-1}>{recommendation ? `Recommended: ${recommendation.name}` : "Start with a conversation"}</h3>
          <p className="mt-2 text-sm leading-6 text-canvas/80">{recommendation?.shortDescription ?? "Tell us what you need help with, and we’ll work out which service fits."}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link className={actionClass} data-analytics-event="cta_click" data-analytics-location="quiz_result" data-analytics-destination="/contact" href={recommendation ? `/contact?service=${recommendation.slug}` : "/contact"}>{recommendation ? `Discuss ${recommendation.name}` : "Contact us"}</Link>
            {recommendation ? <Link className={quietActionClass} href={recommendation.detailHref}>Explore {recommendation.name}</Link> : null}
            <button className={quietActionClass} onClick={() => {setAnswers([]); setStep(0);}} type="button">Start Over</button>
            <button className={quietActionClass} onClick={close} type="button">Done</button>
          </div>
        </div>
      )}
    </div>
  );
}
