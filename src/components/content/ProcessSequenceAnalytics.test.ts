import {afterEach, expect, it, vi} from "vitest";

import {analyticsReadyEvent} from "@/lib/analytics";
import {observeProcessSequence} from "./ProcessSequenceAnalytics";

afterEach(() => vi.unstubAllGlobals());

it("requires current consent and a visible intersection, then stops after one exposure", () => {
  const page = Object.assign(new EventTarget(), {visibilityState: "visible", referrer: ""});
  vi.stubGlobal("document", page);
  vi.stubGlobal("window", Object.assign(new EventTarget(), {location: new URL("https://chromapages.com/process")}));
  const observe = vi.fn();
  let intersect: (ratio: number) => void;
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: (entries: Partial<IntersectionObserverEntry>[]) => void) {
      intersect = (ratio) => callback([{isIntersecting: ratio > 0, intersectionRatio: ratio}]);
    }
    observe = observe;
    disconnect = vi.fn();
    takeRecords = vi.fn();
  });

  const stop = observeProcessSequence({} as HTMLElement, 4);
  expect(observe).not.toHaveBeenCalled();
  const gtag = vi.fn();
  window.gtag = gtag;
  window.dispatchEvent(new Event(analyticsReadyEvent));
  expect(observe).toHaveBeenCalledTimes(1);
  intersect!(0);
  page.visibilityState = "hidden";
  page.dispatchEvent(new Event("visibilitychange"));
  intersect!(0.5);
  expect(gtag).not.toHaveBeenCalled();
  page.visibilityState = "visible";
  page.dispatchEvent(new Event("visibilitychange"));
  intersect!(0.2);
  intersect!(0.3);
  expect(gtag).toHaveBeenCalledExactlyOnceWith("event", "process_sequence_section_view", expect.objectContaining({step_count: 4}));
  stop?.();
});
