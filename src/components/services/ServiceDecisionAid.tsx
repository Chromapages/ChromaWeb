"use client";

import {useEffect, useRef, useState} from "react";
import Link from "next/link";

import {ChromaEdge} from "@/components/ui/ChromaEdge";
import type {ServiceSlug} from "@/lib/service-offers";
import type {ServicesEngagement} from "./servicesData";

type Answer = ServiceSlug | "unsure";
const options = [
  {value: "business-website-builds", label: "Build or redesign a website"},
  {value: "website-app-care", label: "Maintain or fix a website or app"},
  {value: "local-ai-setup-care", label: "Set up a local AI assistant"},
  {value: "unsure", label: "Help me choose"},
] as const satisfies ReadonlyArray<{value: Answer; label: string}>;

const actionClass = "inline-flex min-h-11 items-center justify-center rounded-lg bg-teal px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300";
const quietActionClass = "inline-flex min-h-11 items-center px-2 text-sm text-canvas underline underline-offset-4 hover:text-teal-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300";

export function ServiceDecisionAid({engagements}: {engagements: ServicesEngagement[]}) {
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState<Answer>();
  const launch = useRef<HTMLButtonElement>(null);
  const legend = useRef<HTMLLegendElement>(null);
  const discuss = useRef<HTMLAnchorElement>(null);
  const recommendation = engagements.find((item) => item.slug === answer);

  // Only the public recommendation belongs to this history entry, never typed answers.
  useEffect(() => {
    function restore() {
      const saved = window.history.state?.serviceFit;
      if (saved !== "unsure" && !engagements.some((item) => item.slug === saved)) return;
      setOpen(true);
      setAnswer(saved);
      requestAnimationFrame(() => {
        const link = discuss.current;
        if (!link) return;
        link.focus({preventScroll: true});
        const box = link.getBoundingClientRect();
        if (box.top < 80 || box.bottom > window.innerHeight - 140) link.scrollIntoView({block: "center"});
      });
    }
    restore();
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, [engagements]);

  function choose(value?: Answer) {
    setAnswer(value);
    window.history.replaceState({...window.history.state, serviceFit: value}, "");
  }

  return (
    <div className="relative rounded-xl border border-white/15 bg-white/[0.04] p-5 text-canvas sm:p-7">
      <ChromaEdge dark />
      <h2 className="font-display text-2xl font-bold">Not sure which service fits?</h2>
      {!open ? (
        <>
          <p className="mt-3 text-sm leading-6 text-canvas/80">Choose one goal to see where to start.</p>
          <button className={`${actionClass} mt-5`} onClick={() => {
            setOpen(true);
            requestAnimationFrame(() => legend.current?.focus());
          }} ref={launch} type="button">Find My Best Fit</button>
        </>
      ) : (
        <>
          <fieldset className="mt-4 min-w-0">
            <legend ref={legend} tabIndex={-1} className="scroll-mt-24 font-semibold">What do you need help with?</legend>
            <div className="mt-3 grid gap-2">
              {options.filter(({value}) => value === "unsure" || engagements.some((item) => item.slug === value)).map(({value, label}) => (
                <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-white/30 px-3 py-2 text-sm hover:border-teal-300 has-checked:border-teal-300 has-checked:bg-teal/30 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-teal-300" key={value}>
                  <input checked={answer === value} name="service-fit" onChange={() => choose(value)}
                    className="size-4 shrink-0 accent-teal-300" type="radio" value={value} />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <div role="status" className="mt-4">
            {answer && <>
              <h3 className="text-lg font-semibold">{recommendation ? recommendation.name : "Help me choose"}</h3>
              <p className="mt-1 text-sm leading-6 text-canvas/85">{recommendation?.shortDescription ?? "Tell us what you want to solve and we’ll help you choose."}</p>
            </>}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {answer && <Link ref={discuss} className={actionClass} data-analytics-event="cta_click" data-analytics-location="quiz_result" data-analytics-destination="/contact" href={`/contact?service=${answer}`}>
              {recommendation ? `Discuss ${recommendation.name}` : "Ask for help choosing"}
            </Link>}
            {recommendation && <Link className={quietActionClass} href={recommendation.detailHref}>Explore {recommendation.name}</Link>}
            <button className={quietActionClass} type="button" onClick={() => {
              choose();
              setOpen(false);
              requestAnimationFrame(() => launch.current?.focus());
            }}>Close</button>
          </div>
        </>
      )}
    </div>
  );
}
