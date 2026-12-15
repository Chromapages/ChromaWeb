import {afterEach, expect, it, vi} from "vitest";
import {analyticsEvents, forgetProjectCompletion, initializeGoogleAnalytics, trackEvent, trackProjectCompletion} from "./analytics";

afterEach(() => vi.unstubAllGlobals());

it("counts only the latest confirmed attempt once per tab and drops its marker on withdrawal", async () => {
  const values = new Map<string, string>();
  const gtag = vi.fn();
  const sessionStorage = {setItem: values.set.bind(values), getItem: values.get.bind(values), removeItem: values.delete.bind(values)};
  vi.stubGlobal("window", {location: new URL("https://chromapages.com/contact"), sessionStorage});
  vi.stubGlobal("document", {referrer: ""});
  await trackProjectCompletion("private-attempt");
  expect(values.size).toBe(0);
  window.gtag = gtag;
  await Promise.all([trackProjectCompletion("private-attempt"), trackProjectCompletion("private-attempt")]);
  expect(gtag).toHaveBeenCalledTimes(1);
  expect(JSON.stringify([...values, ...gtag.mock.calls])).not.toContain("private-attempt");
  await trackProjectCompletion("another-attempt");
  expect(gtag).toHaveBeenCalledTimes(2);
  expect(values.size).toBe(1);
  window.gtag = undefined;
  forgetProjectCompletion();
  expect(values.size).toBe(0);
});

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
  expect(trackEvent("project_fit_complete", {receipt: "private", email: "private"})).toBe(true);

  expect(dataLayer.map((entry) => Object.prototype.toString.call(entry))).toEqual([
    "[object Arguments]",
    "[object Arguments]",
    "[object Arguments]",
    "[object Arguments]",
  ]);
  expect(Array.from(dataLayer[0])).toEqual(["set", {send_page_view: false}]);
  expect(Array.from(dataLayer[1])).toEqual(["js", expect.any(Date)]);
  expect(Array.from(dataLayer[2])).toEqual(["config", "G-TEST", {send_page_view: false, ...page}]);
  expect(Array.from(dataLayer[3])).toEqual(["event", "project_fit_complete", page]);
});

it("keeps mixed Contact traffic separate and drops the duplicate industry alias", () => {
  expect(analyticsEvents).toContain("contact_view");
  expect(analyticsEvents).not.toContain("project_fit_view");
  expect(analyticsEvents).not.toContain("industry_vertical_card_click");
  const gtag = vi.fn();
  vi.stubGlobal("window", {gtag, location: new URL("https://chromapages.com/contact?reason=client")});
  vi.stubGlobal("document", {referrer: ""});
  trackEvent("contact_view", {reason: "client"});
  expect(gtag).toHaveBeenCalledExactlyOnceWith("event", "contact_view", {
    page_location: "https://chromapages.com/contact", page_path: "/contact", page_referrer: "",
  });
  window.gtag = undefined;
  expect(trackEvent("project_fit_start")).toBe(false);
  expect(trackEvent("project_fit_complete")).toBe(false);
  expect(gtag).toHaveBeenCalledTimes(1);
});

it("does not interrupt navigation when the tag fails", () => {
  vi.stubGlobal("window", {location: new URL("https://chromapages.com/services"), gtag: () => { throw new Error("blocked"); }});
  vi.stubGlobal("document", {referrer: ""});
  expect(trackEvent("industry_vertical_explore_click")).toBe(false);
});
