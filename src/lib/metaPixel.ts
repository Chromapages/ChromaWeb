const pixelId = "1889653908351870";
const marketingPages = new Set(["/", "/process", "/about", "/contact", "/privacy", "/terms"]);
const marketingSection = /^\/(?:services|work|industries|insights)(?:\/[^/]+)?\/?$/;

type MetaCommand = (...args: unknown[]) => void;
type MetaPixel = MetaCommand & {
  callMethod?: MetaCommand;
  disablePushState: boolean;
  loaded: boolean;
  push: MetaCommand;
  queue: unknown[][];
  version: string;
};

declare global {
  interface Window {
    fbq?: MetaPixel;
    _fbq?: MetaPixel;
  }
}

let active = false;
let initialized = false;
let lastPath: string | undefined;

export function isMetaPixelAvailable() {
  return window.location.hostname === "chromapages.com" || window.location.hostname === "www.chromapages.com";
}

function loadMetaPixel() {
  if (window.fbq) return window.fbq;

  const dispatch = (...args: unknown[]) => {
    if (pixel.callMethod) pixel.callMethod(...args);
    else pixel.queue.push(args);
  };
  const pixel: MetaPixel = Object.assign(dispatch, {
    disablePushState: true,
    loaded: true,
    push: dispatch,
    queue: [],
    version: "2.0",
  });
  window.fbq = pixel;
  window._fbq = pixel;

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);
  return pixel;
}

export function syncMetaPixel(pathname: string, allowed: boolean) {
  if (!allowed || !isMetaPixelAvailable() || !(marketingPages.has(pathname) || marketingSection.test(pathname))) {
    pauseMetaPixel();
    return;
  }
  if (lastPath === pathname) return;

  const pixel = loadMetaPixel();
  if (!active) {
    pixel("consent", "grant");
    active = true;
  }
  if (!initialized) {
    pixel("set", "autoConfig", false, pixelId);
    pixel("init", pixelId);
    initialized = true;
  }
  pixel("trackSingle", pixelId, "PageView");
  lastPath = pathname;
}

export function pauseMetaPixel() {
  if (!active) return;

  const pixel = window.fbq;
  // If the SDK is still loading, send only the latest consent state when it starts.
  if (pixel && !pixel.callMethod) {
    pixel.queue.length = 0;
    initialized = false;
  }
  pixel?.("consent", "revoke");
  active = false;
  lastPath = undefined;
}

export function revokeMetaPixel() {
  pauseMetaPixel();
  if (!isMetaPixelAvailable()) return;

  for (const name of ["_fbp", "_fbc"]) {
    document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
    document.cookie = `${name}=; Max-Age=0; path=/; domain=.chromapages.com; SameSite=Lax`;
  }
}
