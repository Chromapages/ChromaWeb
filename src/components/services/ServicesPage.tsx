import Link from "next/link";

import {IndustryDirectory} from "@/components/content/IndustryDirectory";
import type {IndustryDirectoryRecord} from "@/components/content/industryVerticals";
import type {OfferPageData} from "@/components/offer/OfferPage";
import type {WorkCard} from "@/components/work/WorkIndex";
import {ServiceDecisionAid} from "./ServiceDecisionAid";
import {ServicesOutcomeRail} from "./ServicesOutcomeRail";
import {normalizeServicesOffers, type ServicesEngagement} from "./servicesData";

const linkStyle = "inline-flex min-h-11 items-center text-sm font-semibold text-teal underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal";
const contactStyle = "inline-flex min-h-11 items-center justify-center rounded-lg bg-teal px-6 text-sm font-semibold text-canvas transition-colors hover:bg-indigo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal";

function EngagementRegister({engagements}: {engagements: ServicesEngagement[]}) {
  return (
    <section aria-labelledby="compare-services" className="bg-paper py-12">
      <div className="mx-auto w-full max-w-content-wide px-5 sm:px-8 lg:px-12">
        <h2 className="scroll-mt-24 text-balance font-display text-3xl font-bold tracking-tight sm:text-4xl" id="compare-services">Compare services at a glance</h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {engagements.map(({slug, name, primaryGoal, timeline, bestFor, detailHref}) => (
            <li className="flex min-w-0 scroll-mt-24 flex-col rounded-xl border border-ink/15 bg-canvas/50 p-5" id={`offer-${slug}`} key={slug}>
              <h3 className="text-balance font-display text-xl font-bold text-ink">{name}</h3>
              <dl className="mt-4 flex-1 space-y-3 border-t border-ink/15 pt-3 text-sm text-ink/75">
                {primaryGoal ? <div><dt className="font-semibold text-ink">Goal</dt><dd>{primaryGoal}</dd></div> : null}
                {bestFor ? <div><dt className="font-semibold text-ink">Best for</dt><dd>{bestFor}</dd></div> : null}
                {timeline ? <div><dt className="font-semibold text-ink">Timeline</dt><dd>{timeline}</dd></div> : null}
              </dl>
              <Link className={`${linkStyle} mt-4`} href={detailHref}>Explore {name}<span aria-hidden="true" className="ml-1">→</span></Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function ServicesPage({offers, industries, caseStudies}: {
  offers: OfferPageData[] | null;
  industries: IndustryDirectoryRecord[] | null;
  caseStudies?: WorkCard[] | null;
}) {
  const engagements = normalizeServicesOffers(offers);

  return (
    <main className="w-full overflow-x-clip [&:has([data-quiz-open])>aside]:hidden" id="main-content" tabIndex={-1}>
      <header className="bg-ink text-canvas">
        <div className="mx-auto grid w-full max-w-content-wide gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(23rem,5fr)] lg:items-center lg:px-12 lg:py-16 2xl:px-20">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-teal-300 uppercase">Services</p>
            <h1 className="mt-5 max-w-4xl text-balance font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.05em] sm:text-5xl lg:text-6xl">Choose the path that fits what needs to change.</h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-canvas/75 sm:text-lg sm:leading-8">Set up a local AI assistant, build a business website, or get help maintaining the website or app you already use.</p>
          </div>
          <ServiceDecisionAid engagements={engagements} />
        </div>
      </header>

      {engagements.length ? (
        <>
          <ServicesOutcomeRail caseStudies={caseStudies} engagements={engagements} />
          <EngagementRegister engagements={engagements} />
        </>
      ) : (
        <section className="mx-auto max-w-content-wide px-5 py-12 sm:px-8">
          <h2 className="font-display text-2xl font-bold">Service details are temporarily unavailable.</h2>
          <Link className={`${linkStyle} mt-2`} href="/contact">Ask us about your project</Link>
        </section>
      )}

      <div className="scroll-mt-24" id="industries">
        <IndustryDirectory industries={industries} />
      </div>

      <section aria-labelledby="services-final-cta" className="bg-canvas pt-14 pb-28 lg:py-20">
        <div className="mx-auto grid w-full max-w-content-wide gap-6 border-l-2 border-teal px-5 sm:px-8 lg:grid-cols-[1.3fr_1fr_auto] lg:items-center lg:px-12">
          <h2 className="text-balance font-display text-3xl font-extrabold tracking-tight sm:text-4xl" id="services-final-cta">Tell us what you need help with.</h2>
          <p className="max-w-md text-sm leading-6 text-ink/75">Share what you’re working on and where you’re getting stuck. We’ll talk through what fits.</p>
          <Link className={contactStyle} href="/contact">Contact us</Link>
        </div>
      </section>

      {engagements.length ? (
        <aside aria-label="Quick mobile navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/15 bg-paper/95 px-4 py-3 shadow-lg backdrop-blur-md lg:hidden [padding-bottom:max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto flex max-w-md items-center gap-3">
            <a className={`${linkStyle} px-3`} href="#compare-services">Compare services</a>
            <Link className={`${contactStyle} flex-1`} href="/contact">Contact us</Link>
          </div>
        </aside>
      ) : null}
    </main>
  );
}
