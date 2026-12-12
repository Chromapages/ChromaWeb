import {renderToStaticMarkup} from "react-dom/server";
import {afterEach, expect, it, vi} from "vitest";
import {serviceOffers} from "@/lib/service-offers";
import {getOffers} from "@/sanity/lib/offer";
import {CarePreview} from "../offer/CarePreview";
import {TaskRoutes} from "./TaskRoutes";

vi.mock("@/sanity/lib/offer", () => ({getOffers: vi.fn()}));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

it("never exposes trial content or loads extra offers in production", async () => {
  vi.stubEnv("CHROMA_TASK_PREVIEW", "1");
  vi.stubEnv("NODE_ENV", "production");
  expect(await TaskRoutes()).toBeNull();
  expect(CarePreview()).toBeNull();
  expect(getOffers).not.toHaveBeenCalled();
});

it("uses all three published first deliverables or retains the ordinary hero", async () => {
  vi.stubEnv("CHROMA_TASK_PREVIEW", "1");
  vi.stubEnv("NODE_ENV", "development");
  vi.mocked(getOffers).mockResolvedValueOnce({data: null, status: "unavailable"});
  expect(await TaskRoutes()).toBeNull();
  const data = serviceOffers.map((offer) => ({...offer, deliverables: [`Review ${offer.slug}`]}));
  vi.mocked(getOffers).mockResolvedValueOnce({data, status: "connected"});
  const html = renderToStaticMarkup(await TaskRoutes());
  for (const {slug} of serviceOffers) {
    expect(html).toContain(`href="/services/${slug}"`);
    expect(html).toContain(`Review ${slug}`);
  }
  expect(renderToStaticMarkup(<CarePreview />)).toContain("Prototype work");
});
