import {renderToStaticMarkup} from "react-dom/server";
import {describe, expect, it} from "vitest";
import {serviceOffers} from "@/lib/service-offers";
import {normalizeServicesOffers, recommendService} from "./servicesData";
import {ServicesPage} from "./ServicesPage";

describe("ServicesPage", () => {
  it("places mobile shortcuts before the comparison without covering focused links", () => {
    const markup = renderToStaticMarkup(<ServicesPage industries={[]} offers={[...serviceOffers]} />);
    const shortcuts = markup.match(/<nav aria-label="Service shortcuts"[^>]*>[\s\S]*?<\/nav>/)?.[0] ?? "";

    expect(shortcuts).toContain('href="#compare-services"');
    expect(shortcuts).toContain('href="/contact"');
    expect(shortcuts).not.toMatch(/\b(fixed|sticky)\b/);
    expect(markup.indexOf(shortcuts)).toBeLessThan(markup.indexOf('id="compare-services"'));
  });

  it("compares the three current offers using Sanity copy and leaves out pricing and retired offers", () => {
    const offers = [
      {...serviceOffers[0], timeline: "CMS timeline", summary: "CMS summary", investmentRange: "Private range"},
      serviceOffers[1],
      serviceOffers[2],
      {title: "Digital Elevation Audit", slug: "digital-elevation-audit"},
    ];
    const markup = renderToStaticMarkup(<ServicesPage industries={[]} offers={offers} />);

    for (const offer of serviceOffers) {
      expect(markup).toContain(`href="/services/${offer.slug}"`);
      expect(markup).toContain(`id="offer-${offer.slug}"`);
    }
    expect(markup).toContain("CMS timeline");
    expect(markup).toContain("CMS summary");
    expect(markup).not.toContain("Private range");
    expect(markup).not.toContain("Digital Elevation Audit");
    expect(markup).not.toContain("Active Industry Solutions");
    expect(markup).not.toContain('href="/industries/');
    expect(markup.match(/<main\b/g)).toHaveLength(1);
    expect(markup.match(/<h1\b/g)).toHaveLength(1);
  });

  it("only recommends a current majority, never the first service by default", () => {
    const offers = normalizeServicesOffers([...serviceOffers]);
    for (const {slug} of serviceOffers) {
      expect(recommendService(offers, [slug, slug, slug])?.slug).toBe(slug);
      expect(recommendService(offers, [slug, "unsure", slug])?.slug).toBe(slug);
    }
    const [ai, builds, care] = serviceOffers.map(({slug}) => slug);
    expect(recommendService(offers, [care, ai, care])?.slug).toBe(care);
    expect(recommendService(offers, [ai, builds, care])).toBeUndefined();
    expect(recommendService(offers, ["unsure", care, "unsure"])).toBeUndefined();
    expect(recommendService(offers.slice(0, 2), [care, care, care])).toBeUndefined();
    expect(recommendService(offers, [])).toBeUndefined();
  });

  it("keeps comparison neutral in both layouts and only links to classified, related work", () => {
    const [ai, builds, care] = serviceOffers;
    const example = {slug: "example", title: "Internal demo", relatedServices: [care]};
    const offers = [care, ai, builds];
    const markup = renderToStaticMarkup(<ServicesPage industries={[]} offers={offers} caseStudies={[
      example,
      {...example, slug: "unrelated", classification: "concept-study", relatedServices: [ai]},
    ]} />);
    expect(markup).not.toContain('href="/work');
    expect(markup).not.toContain('href="/contact?service=');
    expect(markup).not.toMatch(/Recommended engagement|Discuss Your Project/i);
    expect(markup).not.toMatch(/<h[56]\b/);
    expect(markup).toContain('href="/contact"');

    const withProof = renderToStaticMarkup(<ServicesPage industries={[]} offers={offers} caseStudies={[
      {...example, classification: "internal-prototype"},
    ]} />);
    expect(withProof).toContain('href="/work/example"');
    expect(withProof).toContain("Prototype work");
    expect(withProof).toMatch(/<h3[^>]*id="desktop-service-details-title"[^>]*>[^<]+<\/h3>[\s\S]*?<h4[^>]*>Internal demo<\/h4>/);
    expect(withProof).not.toContain('href="/contact?service=');
  });

  it("keeps a contact path when no current offer is available", () => {
    const markup = renderToStaticMarkup(<ServicesPage industries={null} offers={[{title: "Old offer", slug: "growth-partnership"}]} />);

    expect(markup).toContain("Service details are temporarily unavailable.");
    expect(markup).toContain('href="/contact"');
    expect(markup).not.toContain('href="#compare-services"');
    expect(markup).not.toContain("Old offer");
  });
});
