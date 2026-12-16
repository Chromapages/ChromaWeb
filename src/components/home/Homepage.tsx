import Link from "next/link";

import {PublicPageUnavailable} from "@/components/content/PagePrimitives";
import type {CaseStudyData} from "@/components/work/CaseStudyPage";
import {getProjectLabel} from "@/components/work/classification";
import type {SeoData} from "@/lib/seo";
import {HeroProject} from "./HeroProject";
import {HomeOffers} from "./HomeOffers";
import {getHomeProof, HomeProof} from "./HomeProof";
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

function HeroArrow({className}: {className: string}) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" className={`size-[19px] shrink-0 ${className}`}>
      <path d="M3 12H21M14 5L21 12L14 19" />
    </svg>
  );
}

function ContactLink({location, hero = false}: {location: string; hero?: boolean}) {
  return (
    <Link
      className={hero
        ? "group inline-flex min-h-12 items-center justify-center gap-2 rounded-[9px] bg-[#93f1e1] px-3 font-[660] text-[#101a2b] shadow-[0_3px_0_#429b95] transition-[background-color,translate,box-shadow] duration-150 hover:bg-[#bdfff3] focus-visible:outline-white! active:bg-[#78dacb] motion-safe:active:translate-y-0.5 motion-safe:active:shadow-[0_1px_0_#429b95] min-[960px]:min-h-[50px] min-[960px]:gap-3 min-[960px]:px-[21px]"
        : "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-teal px-2 text-[13px] font-semibold text-white transition-colors hover:bg-indigo focus-visible:outline-white! min-[360px]:px-3 min-[360px]:text-sm sm:px-6"}
      data-analytics-destination="/contact"
      data-analytics-event="cta_click"
      data-analytics-location={location}
      href="/contact?reason=project"
    >
      Discuss your project
      {hero ? (
        <HeroArrow className="max-[359px]:size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-[3px]" />
      ) : (
        <span aria-hidden="true" className="hidden min-[360px]:inline">→</span>
      )}
    </Link>
  );
}

export function Homepage({data, project}: {data: HomepageData | null; project?: CaseStudyData | null}) {
  if (!data) return <PublicPageUnavailable title="Chromapages is unavailable right now." />;

  const hasWork = data.caseStudies?.some((study) => study.slug);
  const secondaryHref = hasWork ? "/work" : "/process";
  const proof = getHomeProof(project);
  const capture = proof.images.find((image) => image.language === "English");
  const featured = capture && proof.study?.projectIdentity && (
    <HeroProject
      src={capture.url}
      name={proof.study.projectIdentity}
      href={`/work/${proof.study.slug}`}
      label={getProjectLabel(proof.study.classification)}
    />
  );
  const title = data.hero?.title?.trim();
  // Retire only the original opening line. Subsequent editorial titles take precedence.
  const useDefaultTitle = !title || title === "Your business has evolved. Your website should show it." || title === "Websites for service businesses.";

  return (
    <main id="main-content" className="[&_[id]]:scroll-mt-20 [&_a]:scroll-mt-20" tabIndex={-1}>
      <section id="desktop-mismatch-title" className="relative isolate overflow-hidden bg-ink text-[#fbfcff] [view-timeline-name:--home-hero]">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_53%_100%_at_95%_83%,#14577b,transparent),radial-gradient(ellipse_65%_160%_at_91%_-20%,#3444a2,transparent),linear-gradient(107deg,#0e1220,#101830_54%,#17264a)]" />
        {/* Echo the two open corners of the logo without moving the text. */}
        {!featured && ["top-0 left-0 text-indigo-300", "right-0 bottom-0 rotate-180 text-cyan-300"].map((corner) => (
          <svg key={corner} aria-hidden="true" viewBox="0 0 300 240" fill="none" stroke="currentColor"
            className={`pointer-events-none absolute -z-10 w-[19%] max-w-96 opacity-30 ${corner}`}>
            {[12, 26, 40, 54].map((inset) => (
              <path key={inset} transform={`translate(${inset} ${inset})`} d="M218 0H34Q0 0 0 34V164" />
            ))}
          </svg>
        ))}
        <div className={`mx-auto grid items-center gap-y-8 px-4 pt-9 pb-5 min-[360px]:px-5 sm:px-8 md:min-h-[400px] md:py-[42px] min-[960px]:min-h-[clamp(440px,36vw,566px)] min-[960px]:py-[54px] [@media(min-width:960px)_and_(max-height:820px)]:min-h-[430px]! [@media(min-width:960px)_and_(max-height:820px)]:py-10! ${featured ? "max-w-[1264px] md:grid-cols-[1.08fr_1fr] md:gap-x-[5.3%]" : "max-w-[54rem] text-center max-md:pb-10"}`}>
          <div className="min-w-0 wrap-anywhere">
            <h1 className="font-display text-[clamp(1.875rem,9.55vw,3.25rem)] leading-[1.1] font-bold tracking-[-0.035em] text-balance md:text-[clamp(2rem,4.62vw,3.9375rem)] md:leading-[1.065]">
              {useDefaultTitle ? <>Websites for <span className="block text-[#93f1e1]">service businesses.</span></> : title}
            </h1>
            <p className={`mt-4 max-w-[45ch] text-base leading-[1.55] text-pretty text-[#d8e2f2] min-[960px]:mt-6 min-[960px]:text-[clamp(1.0625rem,1.4vw,1.25rem)] ${featured ? "" : "mx-auto"}`}>
              We build and redesign websites, maintain sites and apps, and set up local AI on your team’s computers.
            </p>
            <div className={`mt-[21px] flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] min-[381px]:gap-x-4 min-[381px]:text-sm min-[960px]:mt-[31px] min-[960px]:gap-x-[26px] min-[960px]:text-[15px] ${featured ? "" : "justify-center"}`}>
              <ContactLink location="homepage_hero_primary" hero />
              <Link
                className="inline-flex min-h-12 items-center gap-2 rounded-sm font-[660] transition-colors hover:text-[#93f1e1] focus-visible:outline-white!"
                data-analytics-destination={secondaryHref}
                data-analytics-event="cta_click"
                data-analytics-location="homepage_hero_secondary"
                href={secondaryHref}
              >
                <span className="underline decoration-[#9aa9c2] underline-offset-[6px]">{hasWork ? "View our work" : "How we work"}</span>
                <HeroArrow className="hidden -rotate-45 min-[360px]:block" />
              </Link>
            </div>
          </div>
          {featured}
        </div>
      </section>

      <HomeOffers offers={data.offerCards} industries={data.industryCards} />
      <HomeProof proof={proof} hasWork={hasWork} />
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
