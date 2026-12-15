import Link from "next/link";
import {TaskRoutes} from "@/components/content/TaskRoutes";

import type {SeoData} from "@/lib/seo";
import {PageStack} from "@/components/ui/PageStack";
import {ChromaEdge} from "@/components/ui/ChromaEdge";
import {PublicPageUnavailable} from "@/components/content/PagePrimitives";

import {HeroGradientBackground} from "./HeroGradientBackground";
import {HomeIndustries} from "./HomeIndustries";
import {HomeOffers} from "./HomeOffers";
import {HomeMismatch} from "./HomeMismatch";
import {HomeSolution} from "./HomeSolution";
import {HomeStandard} from "./HomeStandard";
import {HomeProof} from "./HomeProof";
import {HomeProcess} from "./HomeProcess";

export type HomepageData = {
  title?: string | null;
  seo?: SeoData | null;
  hero?: HomepageSectionData | null;
  heroCta?: HomepageAction | null;
  problem?: HomepageSectionData | null;
  solution?: HomepageSectionData | null;
  standard?: HomepageSectionData | null;
  standardSteps?: HomepageStep[] | null;
  proof?: HomepageSectionData | null;
  offers?: HomepageSectionData | null;
  process?: HomepageSectionData | null;
  processSteps?: HomepageStep[] | null;
  industries?: HomepageSectionData | null;
  closingCta?: HomepageSectionData | null;
  closingCtaAction?: HomepageAction | null;
  offerCards?: Array<{title?: string | null; slug?: string | null; summary?: string | null}> | null;
  caseStudies?: Array<{title?: string | null; slug?: string | null; classification?: string | null}> | null;
  industryCards?: Array<{title?: string | null; slug?: string | null}> | null;
};

type HomepageSectionData = {
  eyebrow?: string | null;
  title?: string | null;
  body?: string | null;
};

type HomepageStep = {title?: string | null; description?: string | null} | null;
type HomepageAction = {label?: string | null; href?: string | null};

function HomeAction({action, analyticsLocation, inverse = false}: {action?: HomepageAction | null; analyticsLocation: string; inverse?: boolean}) {
  if (!action?.label || !action.href) {
    return null;
  }

  return (
    <Link
      className={inverse ? "inline-flex rounded-lg border border-canvas px-5 py-3 text-sm font-semibold text-canvas transition-colors hover:border-teal hover:bg-teal focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white!" : "inline-flex rounded-lg bg-teal px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white!"}
      data-analytics-destination={action.href.split("?")[0]}
      data-analytics-event="cta_click"
      data-analytics-location={analyticsLocation}
      href={action.href}
    >
      {action.label}
    </Link>
  );
}

export function Homepage({data}: {data: HomepageData | null}) {
  if (!data) {
    return <PublicPageUnavailable title="Chromapages is unavailable right now." />;
  }

  const heroTitle = data?.hero?.title ?? "Your business has evolved. Your website should show it.";
  const heroSubtitle = data?.hero?.body ?? "Chromapages brings your digital presence up to the level of your business—so customers can understand what makes you valuable, trust what they see, and find a clear next step.";
  const hasSelectedWork = data.caseStudies?.some((study) => study.slug);
  const secondaryHref = hasSelectedWork ? "/work" : "/process";

  return (
    <main id="main-content" tabIndex={-1}>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-ink text-canvas">
        {/* Animated background with contrast overlays for hero content. */}
        <HeroGradientBackground />
        <div className="absolute inset-0 select-none pointer-events-none">
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/60" />
        </div>

        <div className="relative z-10 mx-auto grid min-h-[min(780px,calc(100svh-80px))] w-full max-w-content-wide items-center gap-12 px-6 pt-10 pb-20 sm:pt-20 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:px-10 lg:py-28">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-[0.2em] text-teal-400 uppercase">
              {data.hero?.eyebrow ?? "Premium Web Design + Development"}
            </p>
            <h1 className="mt-4 font-display text-4xl min-[360px]:text-5xl sm:mt-6 font-bold leading-[1.02] tracking-[-0.045em] sm:text-6xl lg:text-7xl text-balance">
              {heroTitle}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-canvas/85 sm:mt-8 sm:text-lg sm:leading-8">
              {heroSubtitle}
            </p>
            <p className="mt-4 text-xs font-medium text-canvas/80">
              Website design and development for service businesses, from planning through launch.
            </p>
            <TaskRoutes />
            <div className="mt-6 flex flex-wrap items-center gap-4 sm:mt-10">
              <Link
                className="inline-flex rounded-lg bg-teal px-6 py-3.5 text-sm font-semibold text-canvas transition-colors hover:bg-indigo focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white!"
                data-analytics-destination="/contact"
                data-analytics-event="cta_click"
                data-analytics-location="homepage_hero_primary"
                href="/contact"
              >
                Plan Your Digital Upgrade →
              </Link>
              <Link
                className="inline-flex rounded-lg border border-canvas/30 px-6 py-3.5 text-sm font-semibold text-canvas transition-colors hover:border-canvas hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white!"
                data-analytics-destination={secondaryHref}
                data-analytics-event="cta_click"
                data-analytics-location="homepage_hero_secondary"
                href={secondaryHref}
              >
                {hasSelectedWork ? "View Selected Work" : "See How We Work"}
              </Link>
            </div>
          </div>

          <div className="lg:justify-self-end w-full max-w-md">
            <PageStack
              ariaLabel="Chromapages core engineering standards"
              autoPlayInterval={5000}
              dark
              items={[
                <div key="card-architecture" className="relative p-8">
                  <ChromaEdge dark />
                  <span className="font-display text-xs font-semibold tracking-[0.2em] text-teal-300 uppercase">
                    01 / Digital Architecture
                  </span>
                  <p className="mt-4 font-display text-2xl font-semibold text-canvas">
                    Bespoke Design.<br />
                    Mobile-First Layouts.<br />
                    Editable Content.<br />
                    Planned Launches.
                  </p>
                  <div className="mt-6 border-t border-white/10 pt-4 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-3 text-xs text-canvas/80">
                      <span className="text-canvas/60">Performance</span>
                      <span className="text-right font-semibold text-teal-300">Mobile checks</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 text-xs text-canvas/80">
                      <span className="text-canvas/60">Accessibility</span>
                      <span className="text-right font-semibold text-teal-300">Keyboard and contrast checks</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 text-xs text-canvas/80">
                      <span className="text-canvas/60">Content System</span>
                      <span className="text-right font-semibold text-teal-300">Autonomous</span>
                    </div>
                  </div>
                </div>,
                <div key="card-performance" className="relative p-8">
                  <ChromaEdge dark />
                  <span className="font-display text-xs font-semibold tracking-[0.2em] text-teal-300 uppercase">
                    02 / Performance Engineering
                  </span>
                  <p className="mt-4 font-display text-2xl font-semibold text-canvas">
                    Test key pages.<br />
                    Check layout shifts.<br />
                    Review loading and interaction.
                  </p>
                  <div className="mt-6 border-t border-white/10 pt-4 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-3 text-xs text-canvas/80">
                      <span className="text-canvas/60">Page loading</span>
                      <span className="text-right font-semibold text-teal-300">Measure key pages</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 text-xs text-canvas/80">
                      <span className="text-canvas/60">Layout stability</span>
                      <span className="text-right font-semibold text-teal-300">Check shifting content</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 text-xs text-canvas/80">
                      <span className="text-canvas/60">Interactions</span>
                      <span className="text-right font-semibold text-teal-300">Test important actions</span>
                    </div>
                  </div>
                </div>,
                <div key="card-autonomy" className="relative p-8">
                  <ChromaEdge dark />
                  <span className="font-display text-xs font-semibold tracking-[0.2em] text-teal-300 uppercase">
                    03 / Editorial Autonomy
                  </span>
                  <p className="mt-4 font-display text-2xl font-semibold text-canvas">
                    Structured Schemas.<br />
                    Preview Before Publishing.<br />
                    Content Handoff.
                  </p>
                  <div className="mt-6 border-t border-white/10 pt-4 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-3 text-xs text-canvas/80">
                      <span className="text-canvas/60">Marketing Team Speed</span>
                      <span className="text-right font-semibold text-teal-300">Instant Edits</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 text-xs text-canvas/80">
                      <span className="text-canvas/60">Schema Validation</span>
                      <span className="text-right font-semibold text-teal-300">Structured validation</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 text-xs text-canvas/80">
                      <span className="text-canvas/60">Architecture Modernity</span>
                      <span className="text-right font-semibold text-teal-300">App Router</span>
                    </div>
                  </div>
                </div>,
              ]}
            />
          </div>
        </div>
      </section>

      {/* 01 / Customer Problem — Digital Mismatch */}
      <HomeMismatch section={data.problem} />

      {/* 02 / Dependable Solution — Chromapages vs. Traditional Agency */}
      <HomeSolution section={data.solution} />

      {/* 03 / The Standard & Evidence — 5 Operating Principles */}
      <HomeStandard section={data.standard} />

      {/* 04 / Selected Work & Proof — Evidence Before Adjectives */}
      <HomeProof section={data.proof} caseStudies={data.caseStudies} />

      {/* 05 / Defined Engagements — Fixed-Scope Offers */}
      <HomeOffers section={data.offers} offers={data.offerCards} />

      {/* 06 / Delivery Process — Assembly Line */}
      <HomeProcess section={data.process} steps={data.processSteps} />

      {/* 07 / Industry Relevance — Sector-Specific Architectures */}
      <HomeIndustries section={data.industries} industries={data.industryCards} />

      {/* 08 / Project Fit Review — Closing CTA */}
      <section className="relative overflow-hidden bg-ink text-canvas border-t border-white/10">
        <ChromaEdge dark />
        
        {/* Subtle Ambient Radial Lighting */}
        <div className="pointer-events-none absolute -top-24 right-1/4 h-80 w-80 rounded-full bg-indigo/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 h-80 w-80 rounded-full bg-teal/15 blur-3xl" />

        <div className="relative z-10 mx-auto grid w-full max-w-content-wide items-center gap-8 lg:gap-12 px-6 py-12 lg:py-16 lg:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)] lg:px-10">
          {/* Left Column: Strategic Narrative & Actions */}
          <div className="max-w-2xl">
            <div className="flex items-center gap-2.5">
              <span className="font-display text-[11px] font-semibold tracking-[0.2em] text-teal-400 uppercase">
                08 / Project Fit Review
              </span>
              <span className="h-px w-6 bg-teal-400/40" />
            </div>

            <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-[-0.035em] sm:text-4xl lg:text-5xl text-balance">
              {data.closingCta?.title ?? "Ready to bring your digital presence up to the level of your business?"}
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-canvas/75 sm:text-base sm:leading-7">
              {data.closingCta?.body ??
                "Schedule a structured 30-minute Project Fit consultation. We review your current digital presence, identify conversion friction, and outline a clear, launch-safe upgrade path."}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              {data.closingCtaAction ? (
                <HomeAction action={data.closingCtaAction} analyticsLocation="homepage_closing" inverse />
              ) : (
                <>
                  <Link
                    className="inline-flex items-center justify-center rounded-lg bg-teal px-5 py-3 text-sm font-semibold text-canvas transition-colors hover:bg-indigo focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white!"
                    data-analytics-destination="/contact"
                    data-analytics-event="cta_click"
                    data-analytics-location="homepage_closing_primary"
                    href="/contact"
                  >
                    Plan Your Digital Upgrade →
                  </Link>
                  <Link
                    className="inline-flex items-center justify-center rounded-lg border border-canvas/30 px-5 py-3 text-sm font-semibold text-canvas transition-colors hover:border-canvas hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white!"
                    data-analytics-destination="/services"
                    data-analytics-event="cta_click"
                    data-analytics-location="homepage_closing_secondary"
                    href="/services"
                  >
                    Explore Engagements
                  </Link>
                </>
              )}
            </div>

          </div>

          {/* Right Column: Engagement Parameters Card */}
          <aside
            aria-label="What to share about your project"
            className="w-full max-w-md lg:justify-self-end"
          >
            <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/[0.04] p-5 sm:p-6 lg:p-7 backdrop-blur-xs shadow-xl">
              <ChromaEdge dark />

              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="font-display text-[11px] font-semibold tracking-[0.2em] text-teal-400 uppercase">
                  What to share
                </span>
              </div>

              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                  <span className="text-canvas/60">Context</span>
                  <span className="font-semibold text-canvas">What changed</span>
                </div>
                <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                  <span className="text-canvas/60">Goal</span>
                  <span className="font-semibold text-canvas">What customers should do next</span>
                </div>
                <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                  <span className="text-canvas/60">Timing</span>
                  <span className="font-semibold text-canvas">When you need it</span>
                </div>
              </div>

              <div className="mt-4 rounded-lg bg-white/[0.03] p-3 border-l-2 border-teal-400">
                <p className="text-[11px] text-canvas/70 leading-relaxed">
                  Include a link to your current site if you have one.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
