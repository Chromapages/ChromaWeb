import {renderToStaticMarkup} from "react-dom/server";
import {describe, expect, it} from "vitest";
import {serviceOffers} from "@/lib/service-offers";
import {ServicesPage} from "./ServicesPage";

describe("ServicesPage", () => {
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
    expect(markup).toContain("Active Industry Solutions");
    expect(markup.match(/<main\b/g)).toHaveLength(1);
    expect(markup.match(/<h1\b/g)).toHaveLength(1);
  });

  it("keeps a contact path when no current offer is available", () => {
    const markup = renderToStaticMarkup(<ServicesPage industries={null} offers={[{title: "Old offer", slug: "growth-partnership"}]} />);

    expect(markup).toContain("Service details are temporarily unavailable.");
    expect(markup).toContain('href="/contact"');
    expect(markup).not.toContain('href="#compare-services"');
    expect(markup).not.toContain("Old offer");
  });
});
