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

const serviceGoals: Readonly<Partial<Record<string, string>>> = {
  "marketing-websites": "Build or redesign your website.",
  "landing-pages": "Launch a campaign or promotion.",
  ecommerce: "Sell products online.",
  "web-apps": "Build a tool for a specific task.",
  "ongoing-support": "Update or fix your existing site.",
};

export default async function ServicesPage() {
  const published = new Map((await getServices()).map((service) => [service.slug, service]));
  const items = services.map(({ slug, label, summary }) => {
    const record = published.get(slug);
    published.delete(slug);
    return { slug, label, headline: serviceGoals[slug], summary: record?.summary?.trim() || summary };
  });
  published.forEach((record, slug) => {
    const label = record.label?.trim() || record.title?.trim();
    const summary = record.summary?.trim();
    if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && label && summary) {
      items.push({ slug, label, headline: undefined, summary });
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
