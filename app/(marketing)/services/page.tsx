import type { Metadata } from "next";
import StickyServicesStack from "@/components/ui/sticky-services-stack";
import CtaBlock from "@/components/sections/cta-block";
import { getServices } from "@/lib/sanity/fetch";
import { services } from "@/lib/site";

export const metadata: Metadata = {
  title: "Website services",
  description:
    "Explore Chromapages website builds, landing pages, ecommerce, web apps, and ongoing improvements. Send an inquiry about what needs to change.",
  alternates: { canonical: "/services" },
};

const serviceGuidance: Readonly<Partial<Record<string, { headline: string; fit: string }>>> = {
  "marketing-websites": {
    headline: "Build or redesign your website.",
    fit: "You need a first site or your current site no longer explains what you offer.",
  },
  "landing-pages": {
    headline: "Launch a campaign or promotion.",
    fit: "You’re sending one audience to a page built around one clear action.",
  },
  ecommerce: {
    headline: "Sell products online.",
    fit: "You’re launching a store or want to make it easier for shoppers to go from browsing to checkout.",
  },
  "web-apps": {
    headline: "Build a tool for a specific task.",
    fit: "Your team or customers repeat a task that’s hard to manage with spreadsheets or email.",
  },
  "ongoing-support": {
    headline: "Update or fix your existing site.",
    fit: "Your site still works, but key pages are outdated or hard to use.",
  },
};

export default async function ServicesPage() {
  const published = new Map((await getServices()).map((service) => [service.slug, service]));
  const items = services.map(({ slug, label, summary }) => {
    const record = published.get(slug);
    published.delete(slug);
    return { slug, label, ...serviceGuidance[slug], summary: record?.summary?.trim() || summary };
  });
  published.forEach((record, slug) => {
    const label = record.label?.trim() || record.title?.trim();
    const summary = record.summary?.trim();
    if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && label && summary) {
      items.push({ slug, label, summary });
    }
  });

  return (
    <>
      <StickyServicesStack items={items} />
      <CtaBlock
        title="Not sure which service fits?"
        description="Tell us what is not working on your website and what you want it to do better."
        primaryLabel="Send an inquiry"
        primaryHref="/contact"
      />
    </>
  );
}
