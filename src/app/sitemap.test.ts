import {describe, expect, it, vi} from "vitest";
import {absoluteUrl} from "@/lib/seo";
import {getSitemapContent} from "@/sanity/lib/siteSeo";
import sitemap from "./sitemap";

vi.mock("@/sanity/lib/siteSeo", () => ({getSitemapContent: vi.fn()}));

describe("sitemap publishing eligibility", () => {
  it("omits empty Work and Insights indexes and keeps core public pages", async () => {
    vi.mocked(getSitemapContent).mockResolvedValue({
      status: "connected",
      data: {caseStudies: [], insights: [{slug: "placeholder"}, {slug: null}]},
    });
    const urls = (await sitemap()).map(({url}) => url);
    expect(urls).toContain(absoluteUrl("/contact"));
    expect(urls).toContain(absoluteUrl("/services"));
    expect(urls).not.toContain(absoluteUrl("/industries"));
    expect(urls).not.toContain(absoluteUrl("/work"));
    expect(urls).not.toContain(absoluteUrl("/insights"));
  });

  it("includes published offer URLs and indexes with public detail URLs", async () => {
    vi.mocked(getSitemapContent).mockResolvedValue({
      status: "connected",
      data: {
        offers: [{slug: "local-ai-setup-care"}],
        caseStudies: [{slug: "published-project"}],
        insights: [{slug: "published-article"}],
      },
    });
    const urls = (await sitemap()).map(({url}) => url);
    expect(urls).toEqual(expect.arrayContaining(
      ["/services/local-ai-setup-care", "/work", "/work/published-project", "/insights", "/insights/published-article"].map(absoluteUrl),
    ));
  });
});
