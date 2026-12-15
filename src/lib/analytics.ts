export const analyticsEvents = [
  "page_view",
  "cta_click",
  "offer_view",
  "case_study_view",
  "case_study_open",
  "industry_view",
  "industry_vertical_explore_click",
  "insight_view",
  "contact_view",
  "project_fit_start",
  "project_fit_complete",
  "process_sequence_section_view",
  "process_sequence_cta_click",
] as const;

export const privacySettingsEvent = "chromapages:open-privacy-settings";
export const analyticsReadyEvent = "chromapages:analytics-ready";

export type AnalyticsEventName = (typeof analyticsEvents)[number];

type AnalyticsParameters = Record<string, string | number | boolean>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function initializeGoogleAnalytics(id: string) {
  window.dataLayer = window.dataLayer ?? [];
  window.gtag = function gtag() {
    // The Google tag uses an Arguments object to distinguish commands from other data layer entries.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer?.push(arguments);
  };
  // Suppress the automatic first view before Google starts. The route listener counts it.
  window.gtag("set", {send_page_view: false});
  window.gtag("js", new Date());
  window.gtag("config", id, {send_page_view: false, ...pageContext()});

  if (document.querySelector(`script[data-ga-measurement-id="${id}"]`)) return;

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  script.dataset.gaMeasurementId = id;
  document.head.appendChild(script);
}

const safeValue = /^[a-z0-9/_:.\-]+$/i;

function sanitizeParameters(parameters: AnalyticsParameters) {
  return Object.entries(parameters).reduce<AnalyticsParameters>((safeParameters, [key, value]) => {
    if (!safeValue.test(key)) return safeParameters;
    if (typeof value === "string") {
      const cleanValue = value.split("?")[0].slice(0, 120);
      if (safeValue.test(cleanValue)) safeParameters[key] = cleanValue;
      return safeParameters;
    }
    safeParameters[key] = value;
    return safeParameters;
  }, {});
}

export function trackEvent(name: AnalyticsEventName, parameters: AnalyticsParameters = {}) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return false;
  try {
    const contactEvent = name === "contact_view" || name === "project_fit_start" || name === "project_fit_complete";
    window.gtag("event", name, {...(contactEvent ? {} : sanitizeParameters(parameters)), ...pageContext()});
    return true;
  } catch {
    // An unavailable analytics provider must not interrupt navigation or intake.
    return false;
  }
}

const completionKey = "chromapages-last-project-completion";

export function forgetProjectCompletion() {
  try {
    window.sessionStorage.removeItem(completionKey);
  } catch {
    // Storage can be blocked by the browser.
  }
}

export async function trackProjectCompletion(attemptKey: string) {
  const tag = window.gtag;
  if (typeof tag !== "function") return;
  let marker: string;
  try {
    // A tab-local digest avoids saving the attempt key or sharing it with Google.
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("completed:" + attemptKey));
    marker = btoa(String.fromCharCode(...new Uint8Array(bytes)));
    if (window.gtag !== tag || window.sessionStorage.getItem(completionKey) === marker) return;
  } catch {
    if (window.gtag === tag) trackEvent("project_fit_complete");
    return;
  }
  if (trackEvent("project_fit_complete")) {
    try {
      window.sessionStorage.setItem(completionKey, marker);
    } catch {
      // The form still guards against duplicate renders when storage is unavailable.
    }
  }
}

function pageContext() {
  const {origin, pathname} = window.location;
  return {
    page_location: `${origin}${pathname}`,
    page_path: pathname,
    page_referrer: document.referrer ? new URL(document.referrer).origin : "",
  };
}
