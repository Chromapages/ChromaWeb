import Link from "next/link";

import type {SeoData} from "@/lib/seo";
import {CaseStudyMediaGroup, ProjectMediaFrame} from "./CaseStudyMedia";

import {getClassificationLabel} from "./classification";
import {getProofSignalType, normalizeProofSignals, type ProofSignal} from "@/lib/proofHierarchy";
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
  proofSignals?: ProofSignal[] | null;
  attributionLimitations?: string | null;
  images?: Array<CaseStudyMedia | null> | null;
  relatedServices?: Array<{title?: string | null; slug?: string | null} | null> | null;
};

function CaseStudyEvidence({signals, attributionLimitations}: {signals?: ProofSignal[] | null; attributionLimitations?: string | null}) {
  const orderedSignals = normalizeProofSignals(signals);

  if (!orderedSignals.length) return null;

  return (
    <section className="bg-ink text-canvas" aria-labelledby="case-study-evidence-title">
      <div className="mx-auto w-full max-w-main px-6 py-16 lg:px-10 lg:py-24">
        <div className="max-w-editorial">
          <p className="text-xs font-semibold tracking-[0.18em] text-canvas/80 uppercase">06 / Evidence</p>
          <h2 id="case-study-evidence-title" className="scroll-mt-28 mt-4 font-display text-3xl tracking-[-0.035em] sm:text-4xl">What the record supports.</h2>
        </div>
        <ol className="mt-10 max-w-editorial border-y border-canvas/20">
          {orderedSignals.map((signal) => {
            const type = getProofSignalType(signal.type);
            return (
              <li key={`${signal.type}-${signal.statement}`} className="border-b border-canvas/20 py-8 last:border-b-0">
                <p className="text-xs font-semibold tracking-[0.14em] text-canvas/80 uppercase">{type?.label}</p>
                <p className="mt-5 text-base font-medium leading-7 text-canvas">{signal.statement}</p>
                <dl className="mt-5 grid gap-x-8 gap-y-3 text-sm leading-6 text-canvas/72 sm:grid-cols-2">
                  <div><dt className="inline font-semibold text-canvas">Source:</dt> <dd className="inline">{signal.sourceContext}</dd></div>
                  <div><dt className="inline font-semibold text-canvas">Timeframe:</dt> <dd className="inline">{signal.timeframe}</dd></div>
                  <div className="sm:col-span-2"><dt className="inline font-semibold text-canvas">Measurement context:</dt> <dd className="inline">{signal.measurementContext}</dd></div>
                  <div className="sm:col-span-2"><dt className="inline font-semibold text-canvas">Attribution limits:</dt> <dd className="inline">{signal.limitations}</dd></div>
                </dl>
              </li>
            );
          })}
        </ol>
        {attributionLimitations ? <p className="mt-8 max-w-editorial text-sm leading-6 text-canvas/65"><span className="font-semibold text-canvas">Project-level limits:</span> {attributionLimitations}</p> : null}
      </div>
    </section>
  );
}

function NextStage({body}: {body?: string | null}) {
  return (
    <section className="bg-indigo text-canvas" aria-labelledby="next-stage-title">
      <div className="mx-auto w-full max-w-main px-6 py-16 lg:px-10 lg:py-24">
        <p className="text-xs font-semibold tracking-[0.18em] text-canvas/80 uppercase">07 / Next Stage</p>
        <h2 id="next-stage-title" className="mt-4 max-w-editorial font-display text-3xl tracking-[-0.035em] sm:text-4xl">Continue the conversation.</h2>
        {body ? <p className="mt-6 max-w-editorial text-base leading-7 text-canvas/80">{body}</p> : null}
        <Link className="mt-8 inline-flex min-h-11 items-center rounded-lg bg-white px-6 py-3 text-sm font-semibold text-indigo transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-canvas" href="/contact">Plan Your Digital Upgrade →</Link>
      </div>
    </section>
  );
}

export function CaseStudyPage({caseStudy}: {caseStudy: CaseStudyData}) {
  const images = sortCaseStudyMedia(caseStudy.images?.filter((image): image is CaseStudyMedia => Boolean(image)).filter(isPublicCaseStudyMedia) ?? []);
  const proofMedia = images.filter((image) => Boolean(image.proofSignalType));
  const mediaForAnchor = (anchor: string) => images.filter((image) => !image.proofSignalType && image.narrativeAnchor === anchor);

  const classificationLabel = getClassificationLabel(caseStudy.classification);

  const [cover, ...extra] = mediaForAnchor("scope");
  const chapters = [
    {anchor: "challenge", label: "02 / Challenge", text: caseStudy.challenge},
    {anchor: "strategy", label: "03 / Strategy", text: caseStudy.strategy},
    {anchor: "build", label: "04 / Build", text: caseStudy.build},
    {anchor: "launch", label: "05 / Launch", text: caseStudy.launch},
  ];
  const summary = normalizeProofSignals(caseStudy.proofSignals)[0];

  return (
    <main id="main-content" tabIndex={-1}>
      <div className="mx-auto max-w-main px-5 pt-6 sm:px-10">
        <Link href="/work" className="inline-flex min-h-11 items-center text-sm font-semibold text-indigo hover:underline focus-visible:outline-2">← Selected work</Link>
        <header className="grid items-center gap-6 pt-5 pb-12 lg:grid-cols-12 lg:gap-x-12 lg:pt-10 lg:pb-20">
          <div className={cover ? "min-w-0 lg:col-span-5 lg:self-end" : "max-w-editorial lg:col-span-10"}>
            <p className="text-xs font-bold tracking-[0.16em] text-teal uppercase">{classificationLabel}</p>
            <h1 className="mt-4 font-display text-4xl leading-[1.07] font-semibold tracking-[-0.05em] text-balance [overflow-wrap:anywhere] sm:text-5xl xl:text-6xl">{caseStudy.projectIdentity || caseStudy.title}</h1>
            {caseStudy.projectIdentity && <p className="mt-5 font-display text-xl tracking-tight text-indigo sm:text-2xl">{caseStudy.title}</p>}
          </div>
          {cover && <div className="min-w-0 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1"><ProjectMediaFrame media={cover} featured /></div>}
          <div className={cover ? "min-w-0 lg:col-span-5 lg:self-start" : "max-w-editorial lg:col-span-10"}>
            <p className="text-base leading-7 text-ink/80 sm:text-lg">{caseStudy.description}</p>
            {caseStudy.role && <dl className="mt-6 border-t border-ink/20 pt-4">
              <dt className="text-xs font-semibold tracking-widest text-teal uppercase">Chromapages role</dt>
              <dd className="mt-2 text-sm font-medium">{caseStudy.role}</dd>
            </dl>}
          </div>
        </header>
      </div>
      <section className="bg-ink text-canvas">
        <div className="mx-auto grid max-w-main gap-7 px-5 py-12 sm:px-10 lg:grid-cols-12 lg:gap-12 lg:py-16">
          <div className="lg:col-span-5">
            <h2 className="text-xs font-semibold tracking-[0.16em] text-canvas/75 uppercase">01 / Context</h2>
            <p className="mt-4 max-w-prose text-base leading-7">{caseStudy.scope}</p>
          </div>
          {summary && <div className="lg:col-span-7">
            <p className="font-display text-2xl leading-snug tracking-tight sm:text-3xl">{summary.statement}</p>
            <a href="#case-study-evidence-title" className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4 focus-visible:outline-2">How we verified it ↓</a>
          </div>}
        </div>
      </section>
      <CaseStudyMediaGroup media={extra} title="More project views" />
      <div className="mx-auto max-w-main divide-y divide-ink/15 px-5 sm:px-10">
        {chapters.map(({anchor, label, text}) => {
          const assets = mediaForAnchor(anchor);
          if (!text && !assets.length) return null;
          return (
            <section key={anchor} className="grid items-center gap-7 py-10 lg:grid-cols-12 lg:gap-12 lg:py-16">
              {assets.length ? (
                <div className={anchor === "strategy" ? "lg:order-last lg:col-span-5" : "lg:col-span-5"}>
                  <h2 className="text-xs font-bold tracking-[0.14em] text-teal uppercase">{label}</h2>
                  <p className="mt-5 text-lg leading-8">{text}</p>
                </div>
              ) : (
                <>
                  <h2 className="text-xs font-bold tracking-[0.14em] text-teal uppercase lg:col-span-3">{label}</h2>
                  <p className="max-w-3xl font-display text-xl leading-relaxed tracking-tight sm:text-2xl lg:col-span-9">{text}</p>
                </>
              )}
              {assets.length > 0 && <div className="grid gap-8 lg:col-span-7">
                {assets.map((media) => <ProjectMediaFrame key={media.url} media={media} />)}
              </div>}
            </section>
          );
        })}
      </div>
      <CaseStudyEvidence attributionLimitations={caseStudy.attributionLimitations} signals={caseStudy.proofSignals} />
      <CaseStudyMediaGroup media={proofMedia} title="Evidence-supporting project media" />
      <NextStage body={caseStudy.nextStage} />

      {caseStudy.relatedServices?.length ? (
        <section className="bg-indigo text-canvas">
          <div className="mx-auto w-full max-w-main px-6 pb-12 lg:px-10 lg:pb-16">
            <p className="text-xs font-semibold tracking-[0.18em] text-canvas/85 uppercase">Related services</p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {caseStudy.relatedServices.map((service) => (
                <li key={service?.slug ?? service?.title}>
                  {service?.slug ? <Link className="block border-b border-canvas/25 py-4 font-display text-xl font-semibold hover:text-teal focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal" href={`/services/${service.slug}`}>{service.title}</Link> : <span className="block border-b border-canvas/25 py-4 font-display text-xl font-semibold">{service?.title}</span>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </main>
  );
}
