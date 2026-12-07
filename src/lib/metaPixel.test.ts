import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";

const pixelId = "1889653908351870";
const appendChild = vi.fn();

beforeEach(() => {
  vi.resetModules();
  appendChild.mockClear();
  vi.stubGlobal("window", {location: {hostname: "chromapages.com"}});
  vi.stubGlobal("document", {createElement: () => ({}), head: {appendChild}});
});

afterEach(() => vi.unstubAllGlobals());

describe("Meta Pixel", () => {
  it("never loads for denied consent, private routes, or the preview host", async () => {
    const {syncMetaPixel} = await import("./metaPixel");
    syncMetaPixel("/", false);
    for (const path of ["/studio/structure", "/portal", "/admin", "/invite/token", "/login", "/reset-password"]) {
      syncMetaPixel(path, true);
    }
    vi.stubGlobal("window", {location: {hostname: "preview.hostingersite.com"}});
    syncMetaPixel("/", true);

    expect(window.fbq).toBeUndefined();
    expect(appendChild).not.toHaveBeenCalled();
  });

  it("initializes the configured pixel once and tracks each public route once", async () => {
    const {syncMetaPixel, revokeMetaPixel} = await import("./metaPixel");
    syncMetaPixel("/", true);
    syncMetaPixel("/", true);

    expect(appendChild).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      async: true,
      src: "https://connect.facebook.net/en_US/fbevents.js",
    }));
    expect(window.fbq?.disablePushState).toBe(true);
    expect(window.fbq?.queue).toEqual([
      ["consent", "grant"],
      ["set", "autoConfig", false, pixelId],
      ["init", pixelId],
      ["trackSingle", pixelId, "PageView"],
    ]);

    const callMethod = vi.fn();
    window.fbq!.callMethod = callMethod;
    syncMetaPixel("/services", true);
    syncMetaPixel("/studio", true);
    syncMetaPixel("/contact", true);
    revokeMetaPixel();
    syncMetaPixel("/process", false);

    expect(callMethod.mock.calls).toEqual([
      ["trackSingle", pixelId, "PageView"],
      ["consent", "revoke"],
      ["consent", "grant"],
      ["trackSingle", pixelId, "PageView"],
      ["consent", "revoke"],
    ]);
    expect(appendChild).toHaveBeenCalledTimes(1);
  });

  it("drops pending page views if consent is withdrawn before the library loads", async () => {
    const {syncMetaPixel} = await import("./metaPixel");
    syncMetaPixel("/", true);
    syncMetaPixel("/", false);

    expect(window.fbq?.queue).toEqual([["consent", "revoke"]]);
  });
});
