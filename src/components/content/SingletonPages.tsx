import {PageHero, EditorialSection, PageActionLink, type PageAction, SequenceStepGrid, type PageStep} from "./PagePrimitives";
import type {BuildResourcesData} from "./BuildResources";
import {AboutPrinciples} from "./AboutPrinciples";
import {AboutPerspective} from "./AboutPerspective";
import {ProcessSequenceCta, ProcessSequenceSectionView} from "./ProcessSequenceAnalytics";
import {normalizeProcessSteps, type ProcessStepSource} from "./processSteps";
import {DifferentiatorList} from "./DifferentiatorList";
import type {DifferentiatorItemSource} from "./differentiators";
import {parseProcessContext} from "./processContext";
import {ExistingClientGuidance, ProjectFitForm} from "@/components/contact/ProjectFitForm";
import type {SeoData} from "@/lib/seo";
import type {ProjectFitService} from "@/types/intake";

export type ProcessWorkingTogetherRole = {
  label?: string | null;
  detail?: string | null;
  icon?: {
    url?: string | null;
    alt?: string | null;
  } | null;
};

export type ProcessResponsibilityRow = {
  title?: string | null;
  detail?: string | null;
  studio?: boolean | null;
  team?: boolean | null;
  together?: boolean | null;
};

export type ProcessWorkingTogetherData = {
  eyebrow?: string | null;
  headline?: string | null;
  introduction?: string | null;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  sharedGoalLabel?: string | null;
  sharedGoalText?: string | null;
  roles?: ProcessWorkingTogetherRole[] | null;
  responsibilities?: ProcessResponsibilityRow[] | null;
  summaryTitle?: string | null;
  summaryText?: string | null;
  highlights?: Array<string | null> | null;
  summaryCtaLabel?: string | null;
  summaryCtaHref?: string | null;
};

export type ProcessWhyItMattersItem = {
  title?: string | null;
  description?: string | null;
  icon?: {
    url?: string | null;
    alt?: string | null;
  } | null;
};

export type ProcessWhyItMattersData = {
  eyebrow?: string | null;
  headline?: string | null;
  introduction?: string | null;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  items?: ProcessWhyItMattersItem[] | null;
};

export type ProcessPageData = {
  buildResources?: BuildResourcesData | null;
  title?: string | null;
  seo?: SeoData | null;
  introduction?: string | null;
  hero?: {
    eyebrow?: string | null;
    headline?: string | null;
    introduction?: string | null;
    secondaryCtaLabel?: string | null;
    secondaryCtaHref?: string | null;
    image?: {
      url?: string | null;
      alt?: string | null;
      caption?: string | null;
    } | null;
  } | null;
  steps?: ProcessStepSource[] | null;
  detail?: string | null;
  operatingPrinciplesIntro?: string | null;
  operatingPrinciples?: DifferentiatorItemSource[] | null;
  whyItMatters?: ProcessWhyItMattersData | null;
  workingTogether?: ProcessWorkingTogetherData | null;
  launchConfidence?: {
    eyebrow?: string | null;
    headline?: string | null;
    introduction?: string | null;
    checklistLabel?: string | null;
    ctaLabel?: string | null;
    areas?: Array<{
      _key?: string | null;
      id?: string | null;
      title?: string | null;
      description?: string | null;
      checks?: Array<string | null> | null;
    } | null> | null;
  } | null;
  afterLaunch?: {
    eyebrow?: string | null;
    headline?: string | null;
    introduction?: string | null;
    repeatLabel?: string | null;
    steps?: Array<{
      _key?: string | null;
      id?: string | null;
      title?: string | null;
      description?: string | null;
      output?: string | null;
    } | null> | null;
  } | null;
  cta?: PageAction;
};

export type AboutPageData = {
  title?: string | null;
  seo?: SeoData | null;
  introduction?: string | null;
  principles?: PageStep[] | null;
  detail?: string | null;
  cta?: PageAction;
};

export type ContactPageData = {
  title?: string | null;
  seo?: SeoData | null;
  introduction?: string | null;
  formNotice?: string | null;
  cta?: PageAction;
};

export function ProcessPage({data}: {data: ProcessPageData}) {
  const steps = normalizeProcessSteps(data.steps);
  const context = parseProcessContext({
    detail: data.detail,
    intro: data.operatingPrinciplesIntro,
    standards: data.operatingPrinciples,
  });
  const contextFallback = data.detail;

  return (
    <main id="main-content" tabIndex={-1}>
      <PageHero
        analyticsLocation="process_hero"
        asideCard={{
          eyebrow: "Delivery Architecture",
          title: "4-Stage Delivery System",
          items: [
            {label: "Stage 01", value: "Discovery & Scope Blueprint"},
            {label: "Stage 02", value: "Bespoke Design System"},
            {label: "Stage 03", value: "Full-Stack Web Engineering"},
            {label: "Stage 04", value: "Launch & Governance"},
          ],
        }}
        body={data.introduction}
        eyebrow="Delivery Standard"
        title={data.title}
      />
      <EditorialSection body="A four-stage delivery framework, adapted to the scope and operating reality of each engagement." number="Sequence" title="A controlled path to launch" dark>
        <ProcessSequenceSectionView stepCount={steps.length} />
        <SequenceStepGrid steps={steps} />
        <div className="mt-12">
          <ProcessSequenceCta action={data.cta} stepCount={steps.length} />
        </div>
      </EditorialSection>
      <EditorialSection body={context.standards.length ? context.intro : contextFallback} number="Operating Principles" readableMeasure title="What keeps the work moving">
        {context.standards.length ? (
          <>
            <DifferentiatorList items={context.standards} />
            <div className="mt-12">
              <PageActionLink action={{label: "Plan Your Digital Upgrade →", href: "/contact"}} analyticsLocation="process_operating_principles" />
            </div>
          </>
        ) : null}
      </EditorialSection>
      {data.cta ? <section className="bg-indigo text-canvas">
        <div className="mx-auto flex w-full max-w-main flex-col items-start justify-between gap-8 px-6 py-16 lg:flex-row lg:items-end lg:px-10 lg:py-24">
          <h2 className="max-w-3xl font-display text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">Ready to plan a controlled path to launch?</h2>
          <PageActionLink action={data.cta} analyticsLocation="process_closing" inverse />
        </div>
      </section> : null}
    </main>
  );
}

export function AboutPage({data}: {data: AboutPageData}) {
  return (
    <main id="main-content" tabIndex={-1}>
      <PageHero
        analyticsLocation="about_hero"
        layout="editorial"
        body={data.introduction}
        eyebrow="About Chromapages"
        title={data.title}
        cta={data.cta?.label && data.cta.href ? data.cta : {label: "Plan Your Digital Upgrade →", href: "/contact"}}
        navigation={{label: "Explore the studio", links: [
          ...(data.principles?.some((item) => item?.title?.trim()) ? [{label: "How we approach the work", href: "#about-principles"}] : []),
          {label: "Our delivery process", href: "/process"},
        ]}}
      />
      <AboutPrinciples principles={data.principles} />
      <AboutPerspective detail={data.detail} />
      {data.cta ? <section className="bg-indigo text-canvas">
        <div className="mx-auto flex w-full max-w-main flex-col items-start justify-between gap-8 px-6 py-16 lg:flex-row lg:items-end lg:px-10 lg:py-24">
          <h2 className="max-w-3xl font-display text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">Ready to discuss the next stage of your digital presence?</h2>
          <PageActionLink action={data.cta} analyticsLocation="about_closing" inverse />
        </div>
      </section> : null}
    </main>
  );
}

export function ContactPage(props: {checking: true} | {
  checking?: false;
  data: Partial<ContactPageData>;
  intakeAvailable: boolean;
  attemptKey: string;
  serviceHint?: ProjectFitService;
  existingClient: boolean;
  portalEnabled: boolean;
}) {
  const data = props.checking ? null : props.data;
  const formNotice = data?.formNotice?.trim();
  const formAvailable = !props.checking && props.intakeAvailable && !formNotice;
  const email = data?.cta?.href?.match(/^mailto:([^?]+)/)?.[1] ?? "support@chromapages.com";

  return (
      <section className="bg-canvas py-6 sm:py-10 lg:py-16 lg:[@media(max-height:800px)]:pt-8">
        <div className="mx-auto grid w-full max-w-main gap-3 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-12 lg:px-10">
          <div className="lg:pt-6">
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl lg:text-5xl">
              How can we help?
            </h1>
            <p className="mt-2 text-base leading-6 text-ink/80">
              {formAvailable ? "Send a message or email us directly." : "Email us directly for help."}
            </p>
            <a
              className="inline-flex min-h-11 max-w-full scroll-mt-24 items-center text-base font-semibold wrap-anywhere text-indigo underline underline-offset-4 hover:text-teal"
              href={`mailto:${email}`}
              data-analytics-event="cta_click"
              data-analytics-location="contact_alternative"
              data-analytics-destination="support_email"
            >
              {email}
            </a>
          </div>

          <div id="contact-form" tabIndex={-1} className="min-w-0 scroll-mt-24">
            {props.checking ? (
              <div className="availability-hint min-h-[26rem] rounded-xl border border-ink/15 bg-white p-4 sm:p-8">
                <p role="status" className="text-sm font-medium text-teal">Checking availability…</p>
              </div>
            ) : formAvailable ? (
              <ProjectFitForm key={props.attemptKey} attemptKey={props.attemptKey} email={email}
                serviceHint={props.serviceHint} existingClient={props.existingClient} portalEnabled={props.portalEnabled} />
            ) : (
              <>
                {props.existingClient && props.portalEnabled && <ExistingClientGuidance portalEnabled={props.portalEnabled} formAvailable={false} />}
                <p role="status" className="rounded-xl border border-ink/15 bg-white p-6 text-base leading-6 text-ink/80 not-first:mt-4">
                  {formNotice || "The form is temporarily unavailable. You can still email the studio."}
                  {!formNotice && <a href="" className="mt-2 flex min-h-11 items-center font-semibold text-indigo underline">Check again</a>}
                </p>
              </>
            )}
          </div>
        </div>
      </section>
  );
}
