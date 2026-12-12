import {renderToStaticMarkup} from "react-dom/server";
import {describe, expect, it, vi} from "vitest";
import {fetchSanity} from "@/sanity/lib/fetchPage";
import Industry, {generateMetadata as industryMetadata} from "./industries/[slug]/page";
import Insight, {generateMetadata as insightMetadata} from "./insights/[slug]/page";
import Service, {generateMetadata as serviceMetadata} from "./services/[slug]/page";
import Work, {generateMetadata as workMetadata} from "./work/[slug]/page";

vi.mock("@/sanity/lib/fetchPage", () => ({fetchSanity: vi.fn()}));

const params = Promise.resolve({slug: "example"});
const published = {slug: "example", title: "Sample task", classification: "internal-prototype"};

describe.each([
  {section: "services", page: Service, metadata: serviceMetadata},
  {section: "work", page: Work, metadata: workMetadata},
  {section: "insights", page: Insight, metadata: insightMetadata},
  {section: "industries", page: Industry, metadata: industryMetadata},
])("$section detail availability", ({page, metadata}) => {
  it.each(["unavailable", "unconfigured"] as const)("offers recovery without removing an %s page from search", async (status) => {
    vi.mocked(fetchSanity).mockResolvedValue({data: null, status});
    const html = renderToStaticMarkup(await page({params}));
    expect(html).toContain("Try again");
    expect(html).toContain('href="/contact"');
    expect((await metadata({params})).robots).toBeUndefined();

    vi.mocked(fetchSanity).mockResolvedValue({status: "connected", data: published});
    expect(renderToStaticMarkup(await page({params}))).toContain("Sample task");
  });

  it("only returns not found for confirmed absence, including withdrawal", async () => {
    vi.mocked(fetchSanity).mockResolvedValue({status: "empty", data: null});
    await expect(page({params})).rejects.toThrow(/404/);
  });
});

it.each(["accounting-advisory", "restaurant-qsr", "constructor"])("does not restore a withdrawn industry from a fallback: %s", async (slug) => {
  vi.mocked(fetchSanity).mockResolvedValue({status: "empty", data: null});
  await expect(Industry({params: Promise.resolve({slug})})).rejects.toThrow(/404/);
});
