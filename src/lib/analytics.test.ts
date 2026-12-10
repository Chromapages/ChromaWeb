import {afterEach, expect, it, vi} from "vitest";
import {initializeGoogleAnalytics, trackEvent} from "./analytics";

afterEach(() => vi.unstubAllGlobals());

it("queues an event in Google's command format without form fields", () => {
  const dataLayer: IArguments[] = [];
  vi.stubGlobal("window", {dataLayer, location: new URL("https://chromapages.com/contact?fake=private#hidden")});
  vi.stubGlobal("document", {querySelector: () => ({}), referrer: "https://example.test/private?foo=bar"});
  const page = {
    page_location: "https://chromapages.com/contact",
    page_path: "/contact",
    page_referrer: "https://example.test",
  };

  expect(trackEvent("project_fit_complete")).toBe(false);
  initializeGoogleAnalytics("G-TEST");
  expect(trackEvent("project_fit_complete")).toBe(true);

  expect(dataLayer.map((entry) => Object.prototype.toString.call(entry))).toEqual([
    "[object Arguments]",
    "[object Arguments]",
    "[object Arguments]",
  ]);
  expect(Array.from(dataLayer[1])).toEqual(["config", "G-TEST", {send_page_view: false, ...page}]);
  expect(Array.from(dataLayer[2])).toEqual(["event", "project_fit_complete", page]);
});
