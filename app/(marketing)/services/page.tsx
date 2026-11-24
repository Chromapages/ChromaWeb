import type { Metadata } from "next";
import ServicesGrid from "@/components/sections/services-grid";
import CtaBlock from "@/components/sections/cta-block";
import { getServices } from "@/lib/sanity/fetch";

export const metadata: Metadata = {
  title: "Website services",
  description:
    "Explore Chromapages website builds, landing pages, ecommerce, web apps, and ongoing improvements. Send an inquiry about what needs to change.",
  alternates: { canonical: "/services" },
};

export default async function ServicesPage() {
  const services = await getServices();

  return (
    <>
      <header className="cp-container pt-8 pb-6 sm:pt-12 sm:pb-8 lg:pt-16">
        <h1 className="cp-heading-1 max-w-3xl max-sm:text-[2rem]">Find the right help for your website.</h1>
        <p className="cp-intro mt-4">
          For service-business owners who want their website to reflect their work and make the next step clear.
        </p>
      </header>
      <ServicesGrid items={services} />
      <CtaBlock
        title="Not sure which service fits?"
        description="Tell us what is not working on your website and what you want it to do better."
        primaryLabel="Send an inquiry"
        primaryHref="/contact"
      />
    </>
  );
}
