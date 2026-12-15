import Link from "next/link";

import type {SeoData} from "@/lib/seo";
import {CaseStudyMediaGroup, ProjectMediaFrame} from "./CaseStudyMedia";

import {getProjectLabel} from "./classification";
import {getServiceHint} from "@/lib/service-offers";
import {isProofClassification} from "@/lib/proofClassification";
import {normalizeProofSignals, type ProofSignal} from "@/lib/proofHierarchy";
import {isPublicCaseStudyMedia, sortCaseStudyMedia, type CaseStudyMedia} from "@/lib/caseStudyMedia";

export type CaseStudyData = {
  title?: string | null;
  seo?: SeoData | null;
  slug?: string | null;
  classification?: string | null;
  projectIdentity?: string | null;
  role?: string | null;
  description?: string | null;
  scope?: string | null;
  challenge?: string | null;
  strategy?: string | null;
  build?: string | null;
  launch?: string | null;
  nextStage?: string | null;
  showcase?: {
    layout?: string | null;
    question?: string | null;
    action?: string | null;
    steps?: Array<{_key: string; title: string; detail: string}> | null;
  } | null;
  proofSignals?: ProofSignal[] | null;
  attributionLimitations?: string | null;
  images?: Array<CaseStudyMedia | null> | null;
  relatedServices?: Array<{title?: string | null; slug?: string | null} | null> | null;
};

const label = "text-xs font-bold uppercase tracking-[0.15em] text-teal";

function Delivery({study}: {study: CaseStudyData}) {
  const signals = normalizeProofSignals(study.proofSignals);
  if (!signals.length && !study.launch) return null;
  return (
    <section className="mx-auto grid max-w-main gap-5 border-t border-ink/20 py-10 lg:grid-cols-12 lg:gap-10 lg:py-14">
      <h2 className="font-display text-3xl tracking-tight lg:col-span-4">What we delivered</h2>
      <div className="max-w-editorial lg:col-span-8">
        {study.launch && <p className="text-lg leading-8">{study.launch}</p>}
        {signals.map((signal) => (
          <div key={signal.statement} className="mt-5">
            <p className="leading-7 text-ink/85">{signal.statement}</p>
            <details className="mt-3 border-y border-ink/20">
              <summary className="scroll-mt-24 min-h-11 cursor-pointer py-3 text-sm font-bold text-indigo">Supporting notes</summary>
              <dl className="grid gap-4 pb-5 text-sm leading-6 text-ink/80 sm:grid-cols-2">
                <div><dt className="font-bold">Source</dt><dd>{signal.sourceContext}</dd></div>
                <div><dt className="font-bold">Review period</dt><dd>{signal.timeframe}</dd></div>
                <div className="sm:col-span-2"><dt className="font-bold">How we checked</dt><dd>{signal.measurementContext}</dd></div>
                <div className="sm:col-span-2"><dt className="font-bold">What this covers</dt><dd>{signal.limitations}</dd></div>
              </dl>
            </details>
          </div>
        ))}
        {study.attributionLimitations && <p className="mt-4 text-sm leading-6 text-ink/75">{study.attributionLimitations}</p>}
      </div>
    </section>
  );
}

function Invitation({study, href}: {study: CaseStudyData; href: string}) {
  const services = study.relatedServices?.filter((item) => item?.title);
  return (
    <section className="bg-indigo text-canvas" aria-labelledby="next-stage-title">
      <div className="mx-auto grid max-w-main items-center gap-9 px-5 py-12 sm:px-10 lg:grid-cols-12 lg:py-16">
        <div className="lg:col-span-8">
          <h2 id="next-stage-title" className="max-w-[26ch] font-display text-3xl leading-tight tracking-[-0.04em] text-balance sm:text-4xl">
            {study.showcase?.question || "What should your website help people do?"}
          </h2>
          <Link className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-white px-5 py-3 text-sm font-bold text-indigo hover:underline focus-visible:outline-white!" href={href}>
            {study.showcase?.action || "Start a project"} →
          </Link>
        </div>
        {services?.length ? <div className="lg:col-span-4">
          <p className="text-xs font-semibold tracking-[0.15em] uppercase">Related services</p>
          {services.map((service) => service?.slug
            ? <Link key={service.slug} className="block border-b border-white/40 py-4 font-display text-xl font-semibold text-white underline-offset-4 hover:text-white hover:underline focus-visible:outline-white!" href={`/services/${service.slug}`}>{service.title} →</Link>
            : <p key={service?.title} className="mt-3">{service?.title}</p>)}
        </div> : null}
      </div>
    </section>
  );
}

export function CaseStudyPage({caseStudy: study}: {caseStudy: CaseStudyData}) {
  if (!isProofClassification(study.classification)) return null;
  const images = sortCaseStudyMedia((study.images ?? []).filter((image): image is CaseStudyMedia => !!image).filter(isPublicCaseStudyMedia));
  const anchored = (anchor: string) => images.filter((image) => !image.proofSignalType && image.narrativeAnchor === anchor);
  const [cover, ...extra] = anchored("scope");
  const build = anchored("build");
  const layout = study.showcase?.layout;
  const compare = layout === "comparison" && Boolean(cover) && build.length > 0;
  const gallery = layout === "gallery" && Boolean(cover);
  const spread = compare || gallery;
  const ordered = layout === "journey";
  const List = ordered ? "ol" : "ul";
  const steps = study.showcase?.steps?.filter((step) => step?.title && step.detail);
  const hint = study.relatedServices?.length === 1 ? getServiceHint(study.relatedServices[0]?.slug ?? undefined) : undefined;
  const href = hint && hint !== "unsure" ? `/contact?service=${hint}` : "/contact";
  const strategy = anchored("strategy");
  const showSupplement = Boolean(gallery || ordered);
  const mainMedia = compare ? [...strategy, ...build.slice(1)] : [...build, ...(showSupplement ? [] : strategy)];

  return (
    <main id="main-content" tabIndex={-1} className="scroll-mt-24">
      <div className="mx-auto max-w-main px-5 pt-5 sm:px-10 lg:pt-9">
        <Link href="/work" className="scroll-mt-24 inline-flex min-h-11 items-center text-sm font-semibold text-indigo hover:underline">← Selected work</Link>
        <header className="grid items-center gap-5 pt-4 pb-9 lg:grid-cols-12 lg:gap-x-10 lg:pt-7 lg:pb-14">
          <div className={spread ? "lg:col-span-7" : cover ? "lg:col-span-5 lg:self-end" : "lg:col-span-12"}>
            <p className={label}>{getProjectLabel(study.classification)}</p>
            <h1 className="mt-3 font-display text-4xl leading-[1.08] font-bold tracking-[-0.035em] text-balance [overflow-wrap:anywhere] sm:text-5xl xl:text-6xl">{study.projectIdentity || study.title}</h1>
            {study.projectIdentity && <p className="mt-3 font-display text-xl leading-snug font-semibold tracking-tight text-indigo sm:text-2xl">{study.title}</p>}
          </div>
          {cover && !spread && <div className="min-w-0 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1">
            <ProjectMediaFrame media={cover} featured />
          </div>}
          <div className={cover ? "lg:col-span-5 lg:self-start" : "max-w-editorial lg:col-span-12"}>
            <p className="text-base leading-7 text-ink/85 sm:text-lg">{study.description}</p>
            {study.role && <p className="mt-4 border-t border-ink/20 pt-4 text-sm leading-6"><span className="mr-2 font-bold">ChromaPages role</span> {study.role}</p>}
            <Link href={href} className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-indigo underline underline-offset-4">{study.showcase?.action || "Start a project"} →</Link>
          </div>
          {cover && spread && <div className={compare ? "grid gap-7 sm:grid-cols-2 lg:col-span-12" : "lg:col-span-12"}>
            <ProjectMediaFrame media={cover} featured wide={!!gallery} />
            {compare && <ProjectMediaFrame media={build[0]} featured />}
          </div>}
        </header>
      </div>
      <CaseStudyMediaGroup media={[...extra, ...anchored("challenge")]} title="Project context" />
      <section className="bg-ink text-canvas">
        <div className="mx-auto grid max-w-main gap-7 px-5 py-10 sm:px-10 lg:grid-cols-2 lg:gap-16 lg:py-14">
          <div>
            <h2 className="text-xs tracking-[0.16em] text-cyan-200 uppercase">The challenge</h2>
            <p className="mt-4 text-lg leading-8">{study.challenge}</p>
          </div>
          <div>
            <h2 className="text-xs tracking-[0.16em] text-cyan-200 uppercase">Our approach</h2>
            <p className="mt-4 font-display text-xl leading-snug font-semibold tracking-tight sm:text-2xl">{study.strategy}</p>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-main px-5 sm:px-10">
        <section className="py-10 lg:py-14">
          <div className="grid gap-4 lg:grid-cols-12 lg:gap-10">
            <h2 className="font-display text-3xl tracking-tight lg:col-span-4">What we built</h2>
            <p className="max-w-editorial text-lg leading-8 lg:col-span-8">{study.build}</p>
          </div>
          {steps?.length ? <List className={`mt-8 grid gap-5 ${steps.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
            {steps.map((step, i) => (
              <li key={step._key} className="border-t-2 border-teal pt-4">
                <h3 className="font-display text-xl leading-tight tracking-tight text-indigo">
                  {ordered && <span className="mr-3 font-body text-sm text-teal">0{i + 1}</span>}{step.title}
                </h3>
                <p className="mt-2 leading-7 text-ink/85">{step.detail}</p>
              </li>
            ))}
          </List> : null}
          {mainMedia.length > 0 && <div className={`mt-8 grid items-start gap-8 ${mainMedia.length > 1 ? "md:grid-cols-2" : "mx-auto max-w-4xl"}`}>
            {mainMedia.map((media) => <ProjectMediaFrame key={media.url} media={media} wide={mainMedia.length === 1} />)}
          </div>}
          {(study.scope || study.nextStage || (showSupplement && strategy.length > 0)) && <details className="mt-5">
            <summary className="scroll-mt-24 min-h-11 cursor-pointer py-3 text-sm font-bold text-indigo">More about the project</summary>
            <div className="grid max-w-editorial gap-4 leading-7 text-ink/85">
              {study.scope && <p>{study.scope}</p>}
              {study.nextStage && <p>{study.nextStage}</p>}
              {showSupplement && strategy.map((media) => <ProjectMediaFrame key={media.url} media={media} />)}
            </div>
          </details>}
        </section>
        <Delivery study={study} />
      </div>
      <CaseStudyMediaGroup media={[...anchored("launch"), ...images.filter((image) => image.proofSignalType)]} title="Delivery examples" />
      <Invitation study={study} href={href} />
    </main>
  );
}
