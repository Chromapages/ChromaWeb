import {renderToStaticMarkup} from "react-dom/server";
import {describe, expect, it} from "vitest";
import {retiredOfferSlugs} from "@/lib/service-offers";
import {IndustryPage, type IndustryPageData} from "./IndustryPage";

function checkActions(data: IndustryPageData, label: string, href: string) {
  const markup = renderToStaticMarkup(<IndustryPage data={data} />);
  const actions = markup.match(/<a\b[^>]*data-analytics-location="industry_(?:hero_primary|closing)"[^>]*>.*?<\/a>/g) ?? [];
  expect(actions.some(link => link.includes("industry_hero_primary"))).toBe(true);
  expect(actions.some(link => link.includes("industry_closing"))).toBe(true);
  for (const link of actions) {
    expect(link).toContain(`href="${href}"`);
    expect(link).toContain(label);
  }
  return markup;
}

describe("IndustryPage actions", () => {
  it("replaces the legacy accounting offer and only its obsolete advice", () => {
    const markup = checkActions({
      slug: "accounting-advisory",
      cta: {href: "/services/digital-elevation-audit", label: "Explore the Digital Elevation Audit"},
      content: "Describe your audit practice.\n\nConsider an audit first if you already have a website and want to identify the biggest gaps.",
    }, "Explore Business Website Builds", "/services/business-website-builds");
    expect(markup).toContain("Describe your audit practice.");
    expect(markup).not.toMatch(/Consider an audit first|Digital Elevation Audit|digital-elevation-audit/);
  });

  it.each(retiredOfferSlugs)("uses a neutral comparison for a retired %s link", slug => {
    const markup = checkActions({
      slug: "another-sector",
      cta: {href: `https://chromapages.com/services/${slug}/?ref=sector#details`, label: "Explore a retired offer"},
    }, "Compare services", "/services#compare-services");
    expect(markup).not.toContain("Explore a retired offer");
  });

  it("preselects Builds only for the restaurant website action and preserves other contact links", () => {
    const slug = "restaurant-qsr";
    const label = "Discuss your restaurant website";
    checkActions({slug, cta: {label, href: "/contact"}}, label, "/contact?service=business-website-builds");
    checkActions({slug, cta: {label: "Ask us", href: "/contact"}}, "Ask us", "/contact");
    checkActions({slug, cta: {label, href: "/contact?reason=client"}}, label, "/contact?reason=client");
  });
});
