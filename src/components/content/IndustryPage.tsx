import Link from "next/link";

import {getClassificationLabel} from "@/components/work/classification";
import type {SeoData} from "@/lib/seo";
import {retiredOfferSlugs} from "@/lib/service-offers";

import {PageHero, EditorialSection, PageActionLink, type PageAction} from "./PagePrimitives";

export type IndustryPageData = {
  title?: string | null;
  seo?: SeoData | null;
  slug?: string | null;
  buyerProblems?: string | null;
  positioning?: string | null;
  content?: string | null;
  cta?: PageAction;
  services?: Array<{title?: string | null; slug?: string | null; summary?: string | null} | null> | null;
  relatedCaseStudies?: Array<{title?: string | null; slug?: string | null; classification?: string | null; projectIdentity?: string | null; description?: string | null} | null> | null;
};

function industryAction({slug, cta}: IndustryPageData) {
  if (!cta?.href) return cta;
  const path = cta.href.trim()
    .replace(/^https?:\/\/(?:www\.)?chromapages\.com\//i, "/")
    .split(/[?#]/)[0].replace(/\/$/, "");
  if (slug === "accounting-advisory" && path === "/services/digital-elevation-audit") {
    return {label: "Explore Business Website Builds", href: "/services/business-website-builds"};
  }
  if (retiredOfferSlugs.some((offer) => path === `/services/${offer}`)) {
    return {label: "Compare services", href: "/services#compare-services"};
  }
  if (slug === "restaurant-qsr" && cta.href === "/contact" && cta.label === "Discuss your restaurant website") {
    return {...cta, href: "/contact?service=business-website-builds"};
  }
  return cta;
}

export function IndustryPage({data}: {data: IndustryPageData}) {
  const action = industryAction(data);
  // shortcut: remove only the known legacy sentence until the corrected Sanity copy is approved.
  const content = data.slug === "accounting-advisory"
    ? data.content?.replace("Consider an audit first if you already have a website and want to identify the biggest gaps.", "").trim()
    : data.content;
  const metadataItems = [
    ...(data.services?.length ? [{label: "Available Engagements", value: `${data.services.length} Calibrated Models`}] : []),
    ...(data.relatedCaseStudies?.length ? [{label: "Evidence Case Studies", value: `${data.relatedCaseStudies.length} Published`}] : []),
    {label: "Target Alignment", value: "High-Intent Growth"},
  ];

  return (
    <main id="main-content" tabIndex={-1}>
      <PageHero
        analyticsLocation="industry_hero"
        asideCard={{
          eyebrow: "Sector Architecture",
          title: "Tailored Growth Model",
          items: metadataItems,
        }}
        backLink={{
          href: "/services#industries",
          label: "Back to Industry Solutions",
        }}
        body={data.positioning}
        cta={action}
        eyebrow="Industry Relevance"
        title={data.title}
      />
      {data.buyerProblems ? <EditorialSection number="01 / Buyer context" title="What the digital experience needs to solve" body={data.buyerProblems} /> : null}
      {data.services?.length ? <EditorialSection number="02 / Services" title="Relevant engagements" dark>
        {data.services?.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {data.services.map((service) => (
              <li key={service?.slug ?? service?.title}>
                {service?.slug ? <Link className="block border-b border-canvas/25 py-4 font-display text-xl font-semibold hover:text-canvas/75 focus-visible:outline-canvas" href={`/services/${service.slug}`}>{service.title}</Link> : <span className="block border-b border-canvas/25 py-4 font-display text-xl font-semibold">{service?.title}</span>}
                {service?.summary ? <p className="mt-2 text-sm leading-6 text-canvas/70">{service.summary}</p> : null}
              </li>
            ))}
          </ul>
        ) : null}
      </EditorialSection> : null}
      {data.relatedCaseStudies?.length ? <EditorialSection number="03 / Work" title="Related, classified work">
        {data.relatedCaseStudies?.length ? (
          <ul className="grid gap-4 md:grid-cols-2">
            {data.relatedCaseStudies.map((caseStudy) => (
              <li key={caseStudy?.slug ?? caseStudy?.title} className="border border-ink/15 p-6">
                <p className="text-xs font-semibold tracking-[0.16em] text-teal uppercase">{getClassificationLabel(caseStudy?.classification)}</p>
                <p className="mt-4 text-sm text-ink/60">{caseStudy?.projectIdentity}</p>
                <h3 className="mt-2 font-display text-2xl font-semibold">{caseStudy?.title}</h3>
                {caseStudy?.description ? <p className="mt-4 text-sm leading-6 text-ink/70">{caseStudy.description}</p> : null}
                {caseStudy?.slug ? <Link className="mt-5 inline-flex text-sm font-semibold text-indigo underline decoration-teal underline-offset-4 hover:text-teal focus-visible:outline-indigo" href={`/work/${caseStudy.slug}`}>View case study</Link> : null}
              </li>
            ))}
          </ul>
        ) : null}
      </EditorialSection> : null}
      {content ? <EditorialSection number="04 / Detail" title="Supporting perspective" body={content} dark /> : null}
      {action && (
        <section className="bg-indigo text-canvas">
          <div className="mx-auto w-full max-w-main px-6 py-16 lg:px-10 lg:py-20">
            <PageActionLink action={action} analyticsLocation="industry_closing" inverse />
            {data.slug === "accounting-advisory" && !action.href?.startsWith("/contact") && (
              <Link className="mt-4 flex min-h-11 w-fit items-center font-semibold underline underline-offset-4 focus-visible:outline-white!" href="/contact?service=business-website-builds">
                Discuss your accounting website
              </Link>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
