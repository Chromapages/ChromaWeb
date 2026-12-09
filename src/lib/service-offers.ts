export const serviceOffers = [
  {slug: "local-ai-setup-care", title: "Local AI Setup + Care"},
  {slug: "business-website-builds", title: "Business Website Builds"},
  {slug: "website-app-care", title: "Website & App Care"},
] as const;

export type ServiceSlug = (typeof serviceOffers)[number]["slug"];
export const serviceSlugs = serviceOffers.map(({slug}) => slug);

export const retiredOfferTargets = {
  "signature-website": "business-website-builds",
  "custom-website-design-and-development": "business-website-builds",
  "landing-page-sprint": "business-website-builds",
  "landing-page-design-and-build": "business-website-builds",
  "growth-partnership": "website-app-care",
  "ongoing-website-support-and-growth": "website-app-care",
  "website-growth-partnership": "website-app-care",
  "website-care-plan": "website-app-care",
  "digital-product-build": null,
  "web-apps-and-customer-portals": null,
  "web-app-and-portal-build": null,
  "digital-elevation-audit": null,
  "site-clarity-audit": null,
  "website-clarity-audit": null,
  "clarity-audit": null,
  "site-audit": null,
  "digital-audit": null,
  "website-audit": null,
  "website-audit-and-action-plan": null,
} as const satisfies Record<string, ServiceSlug | null>;

type RetiredOfferSlug = keyof typeof retiredOfferTargets;
export const retiredOfferSlugs = Object.keys(retiredOfferTargets) as RetiredOfferSlug[];

export function getServiceHint(slug: string | string[] | undefined) {
  const active = serviceSlugs.find((service) => service === slug);
  if (active) return active;
  const retired = retiredOfferSlugs.find((service) => service === slug);
  if (retired) return retiredOfferTargets[retired] ?? "unsure";
}
