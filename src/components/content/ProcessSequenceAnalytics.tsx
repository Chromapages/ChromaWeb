"use client";

import Link from "next/link";
import {useEffect, useRef} from "react";

import type {PageAction} from "./PagePrimitives";
import {analyticsReadyEvent, trackEvent} from "@/lib/analytics";

function getCtaIdentifier(href: string) {
  return href.split("?")[0].replace(/^\/+/, "") || "home";
}

export function observeProcessSequence(section: HTMLElement, stepCount: number) {
  if (!stepCount || typeof IntersectionObserver === "undefined") return;
  let stopped = false;
  const observer = new IntersectionObserver((entries) => {
    if (stopped || document.visibilityState !== "visible") return;
    if (!entries.some((entry) => entry.isIntersecting && entry.intersectionRatio > 0)) return;
    if (trackEvent("process_sequence_section_view", {step_count: stepCount})) stop();
  }, {threshold: 0.001});

  // Recheck the current viewport after consent or tab activation, never replay a past exposure.
  function observe() {
    observer.disconnect();
    observer.takeRecords();
    if (document.visibilityState === "visible" && typeof window.gtag === "function") observer.observe(section);
  }
  function stop() {
    stopped = true;
    observer.disconnect();
    document.removeEventListener("visibilitychange", observe);
    window.removeEventListener(analyticsReadyEvent, observe);
  }
  window.addEventListener(analyticsReadyEvent, observe);
  document.addEventListener("visibilitychange", observe);
  observe();
  return stop;
}

export function ProcessSequenceSectionView({stepCount}: {stepCount: number}) {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const section = marker.current?.closest("section");
    if (section) return observeProcessSequence(section, stepCount);
  }, [stepCount]);

  return <span hidden ref={marker} />;
}

export function ProcessSequenceCta({action, stepCount}: {action?: PageAction; stepCount: number}) {
  if (!action?.label || !action.href) return null;

  const ctaId = getCtaIdentifier(action.href);
  return (
    <Link className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-teal px-5 text-sm font-semibold text-canvas transition-colors hover:bg-indigo focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-canvas sm:w-auto" href={action.href} onClick={() => trackEvent("process_sequence_cta_click", {step_count: stepCount, cta_id: ctaId})}>
      {action.label}
    </Link>
  );
}
