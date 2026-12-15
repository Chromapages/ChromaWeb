"use client";

import {usePathname} from "next/navigation";
import {useEffect, useRef, useState} from "react";

import {analyticsReadyEvent, forgetProjectCompletion, initializeGoogleAnalytics, privacySettingsEvent, trackEvent, type AnalyticsEventName} from "@/lib/analytics";
import {isMetaPixelAvailable, pauseMetaPixel, revokeMetaPixel, syncMetaPixel} from "@/lib/metaPixel";

const consentKey = "chromapages-analytics-consent-v1";
const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

type ConsentChoice = "accepted" | "accepted-with-ads" | "rejected";

function parseChoice(saved: string | null): ConsentChoice | null {
  return saved === "accepted" || saved === "accepted-with-ads" || saved === "rejected" ? saved : null;
}

function removeGoogleAnalyticsCookies() {
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0]?.trim();
    if (!name || (name !== "_ga" && !name.startsWith("_ga_"))) continue;
    document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
    document.cookie = `${name}=; Max-Age=0; path=/; domain=.chromapages.com; SameSite=Lax`;
  }
}

function suspendGoogleAnalytics(id?: string) {
  if (id) Object.assign(window, {[`ga-disable-${id}`]: true});
  window.gtag = undefined;
}

function disableGoogleAnalytics(id?: string) {
  suspendGoogleAnalytics(id);
  forgetProjectCompletion();
  removeGoogleAnalyticsCookies();
}

function routeEvent(pathname: string): {name: AnalyticsEventName; params: Record<string, string>} | null {
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] === "services" && parts[1]) return {name: "offer_view", params: {offer_slug: parts[1]}};
  if (parts[0] === "work" && parts[1]) {
    const proofClassification = document.querySelector<HTMLElement>("[data-proof-classification]")?.dataset.proofClassification;
    return {name: "case_study_view", params: {case_study_slug: parts[1], ...(proofClassification ? {proof_classification: proofClassification} : {})}};
  }
  if (parts[0] === "industries" && parts[1]) return {name: "industry_view", params: {industry_slug: parts[1]}};
  if (parts[0] === "insights" && parts[1]) return {name: "insight_view", params: {insight_slug: parts[1]}};
  if (pathname === "/contact") return {name: "contact_view", params: {}};
  return null;
}

function AnalyticsConsentInner() {
  const pathname = usePathname();
  const [choice, setChoice] = useState<ConsentChoice | null>();
  const [adsAvailable, setAdsAvailable] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const settingsTrigger = useRef<HTMLElement>(null);
  const lastView = useRef<string | null>(null);
  const allowsAnalytics = choice === "accepted" || choice === "accepted-with-ads";

  useEffect(() => {
    const update = window.setTimeout(() => {
      try {
        const saved = parseChoice(window.localStorage.getItem(consentKey));
        if (saved === null || saved === "rejected") disableGoogleAnalytics(measurementId);
        setChoice(saved);
      } catch {
        disableGoogleAnalytics(measurementId);
        setChoice(null);
      }
      setAdsAvailable(isMetaPixelAvailable());
    }, 0);
    const syncChoice = (event: StorageEvent) => {
      if (event.key !== null && event.key !== consentKey) return;
      const saved = parseChoice(event.newValue);
      if (saved !== "accepted-with-ads") revokeMetaPixel();
      if (saved === "rejected" || saved === null) disableGoogleAnalytics(measurementId);
      setChoice(saved);
    };
    window.addEventListener("storage", syncChoice);
    return () => {
      window.clearTimeout(update);
      window.removeEventListener("storage", syncChoice);
    };
  }, []);

  useEffect(() => {
    // Once storage has been checked, React owns visibility, including cross-tab changes.
    if (choice !== undefined) delete document.documentElement.dataset.hasPrivacyChoice;
  }, [choice]);

  useEffect(() => {
    const openSettings = (event: Event) => {
      if (!dialog.current || dialog.current.open) return;
      if (event instanceof CustomEvent && event.detail instanceof HTMLElement) {
        settingsTrigger.current = event.detail;
      }
      dialog.current.showModal();
    };
    window.addEventListener(privacySettingsEvent, openSettings);
    return () => window.removeEventListener(privacySettingsEvent, openSettings);
  }, []);

  useEffect(() => {
    if (!allowsAnalytics || !measurementId) return;
    Object.assign(window, {[`ga-disable-${measurementId}`]: false});
    initializeGoogleAnalytics(measurementId);
    window.dispatchEvent(new Event(analyticsReadyEvent));
    return () => suspendGoogleAnalytics(measurementId);
  }, [allowsAnalytics]);

  useEffect(() => {
    if (lastView.current !== pathname) lastView.current = null;
    if (!allowsAnalytics || !measurementId) return;
    const recordView = () => {
      if (document.visibilityState !== "visible" || lastView.current === pathname) return;
      // A missing or recovering detail route must not count as a published page.
      if (!document.querySelector("main#main-content:not([data-unavailable])")) return;
      if (!trackEvent("page_view")) return;
      lastView.current = pathname;
      const contextualEvent = routeEvent(pathname);
      if (contextualEvent) trackEvent(contextualEvent.name, contextualEvent.params);
    };
    recordView();
    document.addEventListener("visibilitychange", recordView);
    return () => document.removeEventListener("visibilitychange", recordView);
  }, [allowsAnalytics, pathname]);

  useEffect(() => {
    syncMetaPixel(pathname, choice === "accepted-with-ads");
  }, [choice, pathname]);

  useEffect(() => pauseMetaPixel, []);

  useEffect(() => {
    if (!allowsAnalytics) return;
    const handleClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-analytics-event]") : null;
      if (!target) return;
      if (target.dataset.analyticsEvent === "case_study_open") {
        trackEvent("case_study_open", {
          case_study_slug: target.dataset.analyticsCaseStudySlug ?? "unknown",
          ...(target.dataset.proofClassification ? {proof_classification: target.dataset.proofClassification} : {}),
        });
        return;
      }
      if (target.dataset.analyticsEvent !== "cta_click") return;
      trackEvent("cta_click", {
        cta_location: target.dataset.analyticsLocation ?? pathname,
        destination: target.dataset.analyticsDestination ?? pathname,
      });
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [allowsAnalytics, pathname]);

  const saveChoice = (nextChoice: ConsentChoice) => {
    try {
      window.localStorage.setItem(consentKey, nextChoice);
    } catch {
      // Apply the choice for this page even when preferences cannot persist.
    }
    // The notice disappears on save. Keep keyboard focus near the next action.
    const fromNotice = choice == null && (!dialog.current?.open || settingsTrigger.current?.closest("[data-consent-banner]"));
    dialog.current?.close();
    if (fromNotice) {
      settingsTrigger.current = null;
      document.getElementById("main-content")?.focus({preventScroll: true});
    }
    setChoice(nextChoice);
    if (nextChoice !== "accepted-with-ads") revokeMetaPixel();
    if (nextChoice === "rejected") disableGoogleAnalytics(measurementId);
  };

  const panelClass = "max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto overscroll-contain border border-ink bg-canvas p-5 text-ink shadow-xl sm:p-6";
  const buttonClass = "min-h-11 rounded-lg border border-ink px-4 py-2.5 text-sm font-semibold text-ink hover:bg-ink hover:text-canvas focus-visible:outline-2 focus-visible:outline-indigo";
  const choices = (
    <>
      <p className="mt-3 text-sm leading-6 text-ink/75">
        Google Analytics helps us understand how people use the site. {adsAvailable ? "The Meta Pixel helps us measure ads by recording visits to public pages. " : ""}
        These tools load only if you allow them. We do not send form values to either service.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button className={buttonClass} onClick={() => saveChoice("accepted")} type="button">
          {adsAvailable ? "Allow analytics only" : "Allow analytics"}
        </button>
        {adsAvailable && (
          <button className={buttonClass} onClick={() => saveChoice("accepted-with-ads")} type="button">Allow analytics and ads</button>
        )}
        <button className={buttonClass} onClick={() => saveChoice("rejected")} type="button">Reject optional tracking</button>
      </div>
    </>
  );

  return (
    <>
      {choice == null && (
        <section
          aria-label="Privacy settings"
          className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b border-ink/15 bg-canvas px-3 py-1 text-sm text-ink"
          data-consent-banner
        >
          <p>Optional tracking is off.</p>
          <div className="flex gap-2">
            <button type="button" className={buttonClass} aria-label="Reject optional tracking" onClick={() => saveChoice("rejected")}>
              Reject
            </button>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label="Settings for optional tracking"
              className={buttonClass}
              onClick={(event) => {
                settingsTrigger.current = event.currentTarget;
                dialog.current?.showModal();
              }}
            >
              Settings
            </button>
          </div>
        </section>
      )}
      <dialog
        aria-labelledby="analytics-settings-title"
        className={`${panelClass} m-auto rounded-lg backdrop:bg-ink/50`}
        onClose={() => {
          settingsTrigger.current?.focus({preventScroll: true});
          settingsTrigger.current = null;
        }}
        ref={dialog}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="analytics-settings-title" className="font-display text-xl font-semibold">Privacy settings</h2>
          <button className={buttonClass} onClick={() => dialog.current?.close()} type="button">Close settings</button>
        </div>
        {choices}
      </dialog>
    </>
  );
}

export function AnalyticsConsent() {
  const pathname = usePathname();

  if (
    pathname === "/studio" ||
    pathname.startsWith("/studio/") ||
    pathname === "/portal" ||
    pathname.startsWith("/portal/") ||
    pathname === "/portal-admin" ||
    pathname.startsWith("/portal-admin/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname.startsWith("/invite/") ||
    pathname.startsWith("/reset-password")
  ) {
    return null;
  }

  return <AnalyticsConsentInner />;
}
