import Link from "next/link";

import {PublicPageUnavailable} from "@/components/content/PagePrimitives";
import type {CaseStudyData} from "@/components/work/CaseStudyPage";
import type {SeoData} from "@/lib/seo";
import {HomeOffers} from "./HomeOffers";
import {HomeProof} from "./HomeProof";
import {HomeProcess} from "./HomeProcess";

type Card = {title?: string | null; slug?: string | null};

export type HomepageData = {
  title?: string | null;
  seo?: SeoData | null;
  hero?: {title?: string | null; body?: string | null} | null;
  closingCtaAction?: {href?: string | null} | null;
  offerCards?: Card[] | null;
  caseStudies?: Card[] | null;
  industryCards?: Card[] | null;
};

function ContactLink({location}: {location: string}) {
  return (
    <Link
      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-teal px-2 text-[13px] font-semibold text-white transition-colors hover:bg-indigo focus-visible:outline-white! min-[360px]:px-3 min-[360px]:text-sm sm:px-6"
      data-analytics-destination="/contact"
      data-analytics-event="cta_click"
      data-analytics-location={location}
      href="/contact?reason=project"
    >
      Discuss your project <span aria-hidden="true" className="hidden min-[360px]:inline">→</span>
    </Link>
  );
}

export function Homepage({data, project}: {data: HomepageData | null; project?: CaseStudyData | null}) {
  if (!data) return <PublicPageUnavailable title="Chromapages is unavailable right now." />;

  const hasWork = data.caseStudies?.some((study) => study.slug);
  const secondaryHref = hasWork ? "/work" : "/process";

  return (
    <main id="main-content" className="[&_[id]]:scroll-mt-20 [&_a]:scroll-mt-20" tabIndex={-1}>
      <section id="desktop-mismatch-title" className="relative isolate overflow-hidden bg-ink text-center text-canvas">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_0%_0%,#293577,transparent_56%),radial-gradient(ellipse_at_100%_100%,#134765,transparent_57%)]" />
        {/* Echo the two open corners of the logo without moving the text. */}
        {["top-0 left-0 text-indigo-300", "right-0 bottom-0 rotate-180 text-cyan-300"].map((corner) => (
          <svg key={corner} aria-hidden="true" viewBox="0 0 300 240" fill="none" stroke="currentColor"
            className={`pointer-events-none absolute -z-10 w-[19%] max-w-96 opacity-30 ${corner}`}>
            {[12, 26, 40, 54].map((inset) => (
              <path key={inset} transform={`translate(${inset} ${inset})`} d="M218 0H34Q0 0 0 34V164" />
            ))}
          </svg>
        ))}
        <div className="mx-auto max-w-content-wide px-4 py-12 min-[360px]:py-16 sm:px-8 sm:py-24 lg:py-28 xl:py-32 [@media(min-width:1024px)_and_(max-height:820px)]:py-12! max-[359px]:py-5">
          <h1 className="mx-auto max-w-[24ch] font-display text-[1.875rem] leading-[1.08] font-bold tracking-[-0.035em] text-balance min-[360px]:text-[2.5rem] sm:text-[clamp(3rem,5.55vw,5.5rem)]">
            {data.hero?.title ?? "Your business has evolved. Your website should show it."}
          </h1>
          <p className="mx-auto mt-5 max-w-[52ch] text-base leading-relaxed text-balance text-canvas/90 max-[359px]:mt-3 max-[359px]:text-sm sm:mt-7 sm:text-lg lg:text-xl">
            We build websites for service businesses, maintain websites and apps, and set up local AI for your team.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2 max-[359px]:mt-4 sm:mt-9 sm:gap-4">
            <ContactLink location="homepage_hero_primary" />
            <Link
              className="inline-flex min-h-12 items-center rounded-lg border border-canvas/60 px-2 text-[13px] font-semibold transition-colors hover:border-white hover:bg-white/10 focus-visible:outline-white! min-[360px]:px-3 min-[360px]:text-sm sm:px-6"
              data-analytics-destination={secondaryHref}
              data-analytics-event="cta_click"
              data-analytics-location="homepage_hero_secondary"
              href={secondaryHref}
            >
              {hasWork ? "View our work" : "How we work"}
            </Link>
          </div>
        </div>
      </section>

      <HomeOffers offers={data.offerCards} industries={data.industryCards} />
      <HomeProof project={project} hasWork={hasWork} />
      <HomeProcess />

      <section className="bg-ink bg-linear-to-br from-indigo/45 via-ink to-teal/30 text-canvas">
        <div className="mx-auto flex max-w-main flex-col items-start gap-6 px-5 py-12 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-10 lg:py-20">
          <h2 className="font-display text-3xl leading-tight tracking-tight text-balance sm:text-4xl lg:text-5xl">
            What would you like to improve?
          </h2>
          <ContactLink location={data.closingCtaAction?.href ? "homepage_closing" : "homepage_closing_primary"} />
        </div>
      </section>
    </main>
  );
}
