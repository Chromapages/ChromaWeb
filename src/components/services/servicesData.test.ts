import {describe, expect, it} from "vitest";
import {serviceOffers, serviceSlugs} from "@/lib/service-offers";
import {normalizeServicesOffers, recommendService} from "./servicesData";

describe("recommendService", () => {
  const offers = normalizeServicesOffers([...serviceOffers]);
  const options = [...serviceSlugs, "unsure"] as const;
  const combinations = options.flatMap(a => options.flatMap(b => options.map(c => ({a, b, c}))));

  it.each(combinations)("chooses only a repeated service for $a, $b, $c", ({a, b, c}) => {
    const majority = a === b || a === c ? a : b === c ? b : undefined;
    expect(recommendService(offers, [a, b, c])?.slug).toBe(majority === "unsure" ? undefined : majority);
  });
});

describe("normalizeServicesOffers", () => {
  it("uses only current offers and preserves published copy, order, and meaningful media", () => {
    const offers = [
      {title: "Website & App Care", slug: "website-app-care", summary: "Care summary."},
      {title: "Old offer", slug: "digital-elevation-audit"},
      {
        title: " Business Website Builds ",
        slug: "business-website-builds",
        outcomePrompt: "CMS outcome",
        image: {url: "https://cdn.sanity.io/example", alt: "Website page"},
        fitReasons: ["First", "", "Second", "Third", "Fourth"],
      },
      {slug: "local-ai-setup-care"},
    ];
    const results = normalizeServicesOffers(offers);

    expect(results.map(({slug}) => slug)).toEqual(["website-app-care", "business-website-builds"]);
    expect(results[0]).toMatchObject({name: "Website & App Care", primaryGoal: "Care summary."});
    expect(results[1]).toMatchObject({
      name: "Business Website Builds",
      outcomePrompt: "CMS outcome",
      fitReasons: ["First", "Second", "Third"],
      optionalMedia: offers[2].image,
    });
  });
});
