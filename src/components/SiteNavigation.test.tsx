import {renderToStaticMarkup} from "react-dom/server";
import {describe, expect, it, vi} from "vitest";
import {BuildResources} from "./content/BuildResources";
import {SiteHeader} from "./SiteHeader";
import {SiteFooter} from "./SiteFooter";

vi.mock("next/navigation", () => ({usePathname: () => "/"}));
vi.mock("./SiteLogo", () => ({SiteLogo: () => null}));

describe("published library links", () => {
  it("omits unavailable resources and labels published examples on Builds and Process", () => {
    const example = {slug: "example", title: "Example", classification: "owned-brand"};
    const guide = {slug: "checklist", title: "Checklist"};
    expect(renderToStaticMarkup(<BuildResources />)).toBe("");
    expect(renderToStaticMarkup(<BuildResources data={{example: {...example, classification: ""}}} />)).toBe("");
    const html = renderToStaticMarkup(<BuildResources data={{example, guide}} />);
    expect(html).toContain('href="/work/example"');
    expect(html).toContain("Owned-brand work");
    expect(html).toContain('href="/insights/checklist"');
  });

  it.each([[false, false], [true, false], [false, true], [true, true]])(
    "uses Work=%s and Insights=%s independently", (hasWork, hasInsights) => {
      for (const Component of [SiteHeader, SiteFooter]) {
        const html = renderToStaticMarkup(<Component hasWork={hasWork} hasInsights={hasInsights} />);
        expect(html.includes('href="/work"')).toBe(hasWork);
        expect(html.includes('href="/insights"')).toBe(hasInsights);
        expect(html).toContain('href="/process"');
      }
    },
  );
});
