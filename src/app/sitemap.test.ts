import {describe, expect, it, vi} from "vitest";
import {absoluteUrl} from "@/lib/seo";
import {getSitemapContent} from "@/sanity/lib/siteSeo";
import {GET} from "./sitemap.xml/route";

vi.mock("@/sanity/lib/siteSeo", () => ({getSitemapContent: vi.fn()}));

async function sitemapUrls() {
  const response = await GET();
  expect(response.status).toBe(200);
  expect(response.headers.get("Content-Type")).toBe("application/xml");
  return Array.from((await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]);
}

describe("sitemap publishing eligibility", () => {
  it("omits empty Work and Insights indexes and keeps core public pages", async () => {
    vi.mocked(getSitemapContent).mockResolvedValue({
      status: "connected",
      data: {offers: [{slug: "signature-website"}, {slug: "website-app-care"}, {slug: "website-app-care"}], industries: [], caseStudies: [], insights: [{slug: "placeholder"}, {slug: null}]},
    });
    const urls = await sitemapUrls();
    expect(urls.filter(url => url === absoluteUrl("/services/website-app-care"))).toHaveLength(1);
    expect(urls).toContain(absoluteUrl("/contact"));
    expect(urls).toContain(absoluteUrl("/services"));
    expect(urls).not.toContain(absoluteUrl("/services/signature-website"));
    expect(urls).not.toContain(absoluteUrl("/industries"));
    expect(urls).not.toContain(absoluteUrl("/work"));
    expect(urls).not.toContain(absoluteUrl("/insights"));
  });

  it("restores only eligible URLs after an outage and withdrawal", async () => {
    vi.mocked(getSitemapContent).mockResolvedValue({
      status: "connected",
      data: {
        offers: [{slug: "local-ai-setup-care"}],
        industries: [{slug: "accounting-advisory"}],
        caseStudies: [{slug: "published-project"}],
        insights: [{slug: "published-article"}],
      },
    });
    const urls = await sitemapUrls();
    expect(urls).toEqual(expect.arrayContaining(
      ["/services/local-ai-setup-care", "/industries/accounting-advisory", "/work", "/work/published-project", "/insights", "/insights/published-article"].map(absoluteUrl),
    ));

    vi.mocked(getSitemapContent).mockResolvedValueOnce({status: "unavailable", data: null});
    expect((await GET()).status).toBe(503);
    vi.mocked(getSitemapContent).mockResolvedValueOnce({
      status: "connected",
      data: {offers: [{slug: "local-ai-setup-care"}], industries: [{slug: "accounting-advisory"}], insights: [{slug: "published-article"}], caseStudies: []},
    });
    expect(await sitemapUrls()).toEqual(urls.filter((url) => !url.startsWith(absoluteUrl("/work"))));
  });

  it.each(["empty", "unconfigured", "unavailable", "connected"] as const)("rejects missing or incomplete %s inventories", async (status) => {
    vi.mocked(getSitemapContent).mockResolvedValue({status, data: status === "connected" ? {offers: []} : null});
    const response = await GET();
    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("Retry-After")).toBe("60");
    expect(await response.text()).not.toContain("<urlset");
  });
});
