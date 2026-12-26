"use client";

import Image from "next/image";
import Link from "next/link";
import {useSyncExternalStore} from "react";

import {ChromaEdge} from "@/components/ui/ChromaEdge";
import {ProjectMediaFrame} from "@/components/work/CaseStudyMedia";
import {getClassificationLabel} from "@/components/work/classification";
import type {WorkCard} from "@/components/work/WorkIndex";
import {isPublicCaseStudyMedia} from "@/lib/caseStudyMedia";
import {isProofClassification} from "@/lib/proofClassification";
import {selectPrimaryProofSignal} from "@/lib/proofHierarchy";

import {ServicesDetailLink} from "./ServicesDetailLink";
import type {ServicesEngagement} from "./servicesData";

const shortNames = {
  "local-ai-setup-care": "Local AI",
  "business-website-builds": "New website",
  "website-app-care": "Website & app care",
};

const selectionChange = "services-selection-change";

function subscribe(onChange: () => void) {
  window.addEventListener(selectionChange, onChange);
  window.addEventListener("popstate", onChange);
  window.addEventListener("pageshow", onChange);
  return () => {
    window.removeEventListener(selectionChange, onChange);
    window.removeEventListener("popstate", onChange);
    window.removeEventListener("pageshow", onChange);
  };
}

function readSelection(): string | null {
  const saved = window.history.state?.servicesSelection;
  return window.location.pathname === "/services" && typeof saved === "string" ? saved : null;
}

function selectService(slug: ServicesEngagement["slug"]) {
  window.history.replaceState({...window.history.state, servicesSelection: slug}, "");
  window.dispatchEvent(new Event(selectionChange));
}

const actionClass = "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-teal px-6 py-2 text-center text-sm font-semibold text-white hover:bg-indigo active:bg-indigo motion-safe:transition-colors motion-safe:duration-[160ms] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo";

export function ServicesOutcomeRail({engagements, caseStudies}: {
  engagements: ServicesEngagement[];
  caseStudies?: WorkCard[] | null;
}) {
  const saved = useSyncExternalStore(subscribe, readSelection, () => null);
  const selected = engagements.find(({slug}) => slug === saved) ?? engagements[0];
  if (!selected) return null;

  const activeProof = caseStudies?.find((caseStudy) =>
    caseStudy.slug && caseStudy.title && isProofClassification(caseStudy.classification) &&
    caseStudy.relatedServices?.some((service) => service?.slug === selected.slug),
  );
  const proofSignal = activeProof && selectPrimaryProofSignal(activeProof.proofSignals);

  return (
    <section aria-labelledby="outcome-pathways-title" className="w-full bg-canvas pt-12 pb-6 lg:pt-16 lg:pb-8">
      <div className="mx-auto w-full max-w-[112rem] px-5 sm:px-8 lg:px-12 2xl:px-20">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)] lg:items-end">
          <h2 className="max-w-3xl text-balance font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl" id="outcome-pathways-title">
            Start with what needs to change.
          </h2>
          <p className="max-w-xl text-sm leading-6 text-ink/80 lg:justify-self-end">Compare services by the task you need help with.</p>
        </div>

        <div className="mt-8 grid min-w-0 gap-3 xl:grid-cols-[20rem_minmax(0,1fr)] xl:gap-0 xl:rounded-2xl xl:border xl:border-ink/15 xl:bg-paper">
          <fieldset className="grid min-w-0 grid-cols-3 gap-1.5 sm:gap-3 xl:flex xl:flex-col xl:gap-0 xl:border-r xl:border-ink/15">
            <legend className="sr-only">Choose a service to explore</legend>
            {engagements.map((engagement) => {
              const isSelected = engagement.slug === selected.slug;
              return (
                <label className="relative flex min-w-0 cursor-pointer xl:flex-1" key={engagement.slug}>
                  <input aria-label={`${shortNames[engagement.slug]}: ${engagement.name}`} checked={isSelected}
                    className="peer sr-only"
                    name="service-outcome"
                    onChange={() => selectService(engagement.slug)}
                    type="radio"
                    value={engagement.slug}
                  />
                  <span className={`relative flex min-h-16 w-full min-w-0 flex-col items-center justify-center gap-2 rounded-lg border p-2 pb-3 text-center text-xs leading-snug font-bold [overflow-wrap:anywhere] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo sm:text-base xl:min-h-28 xl:items-start xl:rounded-none xl:border-0 xl:p-6 xl:text-left ${isSelected ? "border-ink bg-ink text-canvas" : "border-ink/25 bg-paper text-ink hover:border-teal xl:hover:bg-canvas"}`}>
                    <span aria-hidden="true" className="xl:hidden">{shortNames[engagement.slug]}</span>
                    <span aria-hidden="true" className="hidden font-display text-xl tracking-tight xl:block">{engagement.name}</span>
                    <span aria-hidden="true" className={`hidden text-sm leading-5 font-medium xl:block ${isSelected ? "text-canvas/80" : "text-ink/80"}`}>{engagement.outcomePrompt}</span>
                    <span aria-hidden="true" className={`absolute inset-x-2 bottom-1.5 h-0.5 origin-left rounded-full bg-teal-300 motion-safe:transition-transform motion-safe:duration-[160ms] motion-safe:ease-out xl:inset-y-0 xl:right-auto xl:left-0 xl:h-auto xl:w-1 xl:origin-top ${isSelected ? "scale-x-100 xl:scale-y-100" : "scale-x-0 xl:scale-x-100 xl:scale-y-0"}`} />
                  </span>
                </label>
              );
            })}
          </fieldset>

          <article aria-labelledby="service-details-title" className="relative grid min-w-0 content-start gap-6 rounded-xl border border-ink/15 bg-paper p-5 sm:p-8 xl:rounded-none xl:border-0 xl:bg-transparent">
            <ChromaEdge />
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-4 pr-4">
              <h3 className="max-w-lg font-display text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl" id="service-details-title">{selected.name}</h3>
              <ServicesDetailLink className={`group w-full sm:w-auto ${actionClass}`} href={selected.detailHref} id="explore-service">
                Explore <span className="sr-only">{selected.name}</span>
                <span aria-hidden="true" className="motion-safe:transition-transform motion-safe:duration-[160ms] motion-safe:group-hover:translate-x-[3px]">→</span>
              </ServicesDetailLink>
            </div>
            {selected.shortTransformation && <p className="font-display text-base font-semibold text-indigo sm:text-lg">{selected.shortTransformation}</p>}
            {selected.shortDescription && <p className="max-w-prose text-sm leading-6 text-ink/80 sm:text-base sm:leading-7">{selected.shortDescription}</p>}
            {selected.fitReasons.length ? (
              <ul aria-label="Service highlights" className="grid gap-2 text-sm leading-6 text-ink/80 sm:grid-cols-2">
                {selected.fitReasons.map((reason) => (
                  <li className="flex gap-2" key={reason}><span aria-hidden="true" className="font-bold text-teal">✓</span>{reason}</li>
                ))}
              </ul>
            ) : null}
            {selected.bestFor || selected.timeline ? (
              <dl className="grid gap-4 border-t border-ink/15 pt-4 text-sm leading-6 sm:grid-cols-2">
                {selected.bestFor && <div><dt className="font-semibold text-teal">Best when</dt><dd>{selected.bestFor}</dd></div>}
                {selected.timeline && <div><dt className="font-semibold text-teal">Timing</dt><dd>{selected.timeline}</dd></div>}
              </dl>
            ) : null}
            {activeProof ? (
              <div className="grid min-w-0 items-start gap-5 border-t border-ink/15 pt-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                {activeProof.image && isPublicCaseStudyMedia(activeProof.image) &&
                  <ProjectMediaFrame compact media={activeProof.image} />}
                <div>
                  <p className="text-xs font-semibold text-indigo">{getClassificationLabel(activeProof.classification)}</p>
                  {proofSignal && <p className="mt-2 text-sm leading-6 text-ink/80">{proofSignal.statement}</p>}
                  <Link className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-teal underline underline-offset-4 hover:text-indigo focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo" data-proof-classification={activeProof.classification ?? undefined} href={`/work/${activeProof.slug}`}>
                    {activeProof.title} <span aria-hidden="true">↗</span>
                  </Link>
                </div>
              </div>
            ) : selected.optionalMedia ? (
              <div className="relative aspect-[8/5] max-w-xl overflow-hidden rounded-lg bg-ink">
                <Image alt={selected.optionalMedia.alt} className="object-cover" fill sizes="(min-width: 640px) 36rem, 85vw" src={selected.optionalMedia.url} />
              </div>
            ) : null}
          </article>
        </div>
      </div>
    </section>
  );
}
