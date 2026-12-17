import Link from "next/link";

import {PublicPageUnavailable} from "@/components/content/PagePrimitives";
import type {CaseStudyData} from "@/components/work/CaseStudyPage";
import {getProjectLabel} from "@/components/work/classification";
import type {SeoData} from "@/lib/seo";
import {HeroProject} from "./HeroProject";
import styles from "./HeroProject.module.css";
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
        ? "group inline-flex min-h-12 items-center justify-center gap-2 rounded-[9px] bg-[#97f5e5] px-3 font-[660] text-[#0a1230] shadow-[0_3px_0_#429b95] transition-[background-color,translate,box-shadow] duration-150 hover:bg-[#bdfff3] focus-visible:outline-white! active:bg-[#78dacb] motion-safe:active:translate-y-0.5 motion-safe:active:shadow-[0_1px_0_#429b95] min-[960px]:min-h-[50px] min-[960px]:gap-3 min-[960px]:px-[21px]"
        : "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-teal px-2 text-[13px] font-semibold text-white transition-colors hover:bg-indigo focus-visible:outline-white! min-[360px]:px-3 min-[360px]:text-sm sm:px-6"}
      data-analytics-destination="/contact"
      data-analytics-event="cta_click"
      data-analytics-location={location}
      href="/contact?reason=project"
    >
      Discuss your project
      {hero ? (
        <HeroArrow className="max-[371px]:hidden motion-safe:transition-transform motion-safe:group-hover:translate-x-[3px]" />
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
  const title = data.hero?.title?.trim();
  // Retire only the original opening line. Subsequent editorial titles take precedence.
  const useDefaultTitle = !title || title === "Your business has evolved. Your website should show it." || title === "Websites for service businesses.";

  return (
    <main id="main-content" className="[&_[id]]:scroll-mt-20 [&_a]:scroll-mt-20" tabIndex={-1}>
      <HeroProject
        featured={proof.study && (
          <Link href={`/work/${proof.study.slug}`} className={styles.project}>
            <span className={styles.label}>Featured work</span>
            <span className="sr-only">{getProjectLabel(proof.study.classification)} case study for </span>
            <span className="underline underline-offset-4">{proof.study.projectIdentity}</span>
            <HeroArrow className="-rotate-45" />
          </Link>
        )}
      >
        <h1 id="hero-title" className={`font-display ${styles.title}`}>
          {useDefaultTitle || title === "Websites in full color." ? <>Websites in <i>full color.</i></> : title}
        </h1>
        <p className={styles.description}>
          We build websites for service businesses, maintain sites and apps, and set up local AI for your team.
        </p>
        <div className={styles.actions}>
          <ContactLink location="homepage_hero_primary" hero />
          <Link
            className="inline-flex min-h-12 items-center rounded-sm font-[660] underline underline-offset-[5px] hover:decoration-2"
            data-analytics-destination={secondaryHref}
            data-analytics-event="cta_click"
            data-analytics-location="homepage_hero_secondary"
            href={secondaryHref}
          >
            {hasWork ? "View our work" : "How we work"}
          </Link>
        </div>
      </HeroProject>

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
