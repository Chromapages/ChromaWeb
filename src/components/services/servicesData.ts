import type {OfferPageData} from "@/components/offer/OfferPage";
import {type ServiceSlug, serviceSlugs} from "@/lib/service-offers";

export type ServicesEngagement = {
  slug: ServiceSlug;
  name: string;
  outcomePrompt: string;
  shortTransformation?: string;
  shortDescription?: string;
  fitReasons: string[];
  primaryGoal?: string;
  timeline?: string;
  bestFor?: string;
  detailHref: string;
  optionalMedia?: {url: string; alt: string};
};

export function recommendService(engagements: ServicesEngagement[], answers: (ServiceSlug | "unsure")[]) {
  return engagements.find(({slug}) => answers.filter((answer) => answer === slug).length >= 2);
}

function clean(value?: string | null) {
  return value?.trim() || undefined;
}

export function normalizeServicesOffers(offers?: OfferPageData[] | null): ServicesEngagement[] {
  return (offers ?? []).flatMap((offer) => {
    const slug = serviceSlugs.find((service) => service === offer.slug);
    const name = clean(offer.title);
    if (!slug || !name) return [];

    const summary = clean(offer.summary);
    return [{
      slug,
      name,
      outcomePrompt: clean(offer.outcomePrompt) ?? name,
      shortTransformation: clean(offer.shortTransformation) ?? clean(offer.positioningStatement),
      shortDescription: summary,
      fitReasons: (offer.fitReasons ?? offer.deliverables ?? []).map(clean).filter((reason): reason is string => Boolean(reason)).slice(0, 3),
      primaryGoal: clean(offer.primaryGoal) ?? summary,
      timeline: clean(offer.timeline),
      bestFor: clean(offer.bestFor),
      detailHref: `/services/${slug}`,
      optionalMedia: offer.image?.url ? {url: offer.image.url, alt: clean(offer.image.alt) ?? ""} : undefined,
    }];
  });
}
