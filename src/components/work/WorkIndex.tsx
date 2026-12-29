import {ProjectMediaFrame} from "./CaseStudyMedia";
import {WorkProjectLink} from "./WorkProjectLink";
import {getProjectLabel} from "./classification";
import type {CmsFetchResult} from "@/sanity/lib/fetchPage";
import {isPublicCaseStudyMedia, type CaseStudyMedia} from "@/lib/caseStudyMedia";
import type {ProofSignal} from "@/lib/proofHierarchy";
import {isProofClassification} from "@/lib/proofClassification";

export type WorkCard = {
  title?: string | null;
  slug?: string | null;
  classification?: string | null;
  workIndexFeatured?: boolean | null;
  workIndexRank?: number | null;
  projectIdentity?: string | null;
  role?: string | null;
  challenge?: string | null;
  strategy?: string | null;
  proofSignals?: ProofSignal[] | null;
  relatedServices?: Array<{title?: string | null; slug?: string | null} | null> | null;
  image?: CaseStudyMedia | null;
};

import {PageHero} from "@/components/content/PagePrimitives";

const evidenceStandards = [
  "Work classification and project context",
  "Evidence stated with its relevant limits",
  "Approved editorial imagery with meaningful alternatives",
];

type WorkIndexProps = Pick<CmsFetchResult<WorkCard[]>, "status"> & {
  caseStudies: WorkCard[] | null;
};

function WorkStatus({status}: Pick<WorkIndexProps, "status">) {
  const unavailable = status === "unconfigured" || status === "unavailable";

  return (
    <main id="main-content" tabIndex={-1}>
      <PageHero
        asideCard={{
          eyebrow: "Selected work",
          title: unavailable ? "Please check back soon" : "A considered selection",
          items: [
            {label: "Focus", value: "Digital transformation"},
            {label: "Approach", value: "Context-first"},
          ],
        }}
        body={unavailable
          ? "The evidence index is temporarily unavailable. Please check back soon, or start a conversation about your project."
          : "There are no case studies to share right now. If you are planning a digital upgrade, we would be glad to start a conversation."}
        cta={{label: "Start a project", href: "/contact"}}
        eyebrow="Evidence Index"
        title={unavailable ? "Evidence is temporarily unavailable." : "Evidence is being prepared carefully."}
      />
      {!unavailable ? <EvidenceStandards /> : null}
    </main>
  );
}

function EvidenceStandards() {
  return (
    <section className="bg-canvas" aria-labelledby="evidence-standards-title">
      <div className="mx-auto w-full max-w-main px-6 py-16 lg:px-10 lg:py-24">
        <div className="max-w-editorial">
          <p className="text-xs font-semibold tracking-[0.18em] text-teal uppercase">Evidence standards</p>
          <h2 id="evidence-standards-title" className="mt-4 font-display text-3xl tracking-[-0.035em] sm:text-4xl">What a published record makes clear.</h2>
        </div>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {evidenceStandards.map((standard) => (
            <li key={standard} className="border border-ink/15 bg-white p-6 sm:p-7">
              <span aria-hidden="true" className="block size-2 rounded-full bg-teal" />
              <p className="mt-8 text-base leading-7 text-ink/72">{standard}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function ProjectCard({study, layout}: {study: WorkCard & {slug: string}; layout: "lead" | "pair" | "closing"}) {
  const wide = layout !== "pair";
  const image = study.image && isPublicCaseStudyMedia(study.image) ? study.image : null;
  const identity = study.projectIdentity || study.title;
  return (
    <article className={wide ? "lg:col-span-2" : "h-full"}>
      <WorkProjectLink href={`/work/${study.slug}`}
        aria-label={`Project details for ${identity}${study.projectIdentity && study.title ? " · " + study.title : ""}`}
        data-analytics-case-study-slug={study.slug} data-analytics-event="case_study_open"
        data-proof-classification={study.classification ?? undefined}
        className={`group grid h-full min-w-0 scroll-mt-24 gap-5 border-t border-ink/20 pt-7 focus-visible:outline-offset-4 lg:gap-8 ${wide && image ? "lg:grid-cols-12 lg:items-center" : "grid-rows-[auto_1fr]"}`}>
        {image && <div className={wide ? (layout === "closing" ? "lg:order-last lg:col-span-7" : "lg:col-span-7") : ""}>
          <ProjectMediaFrame media={image} compact featured={layout === "lead"} />
        </div>}
        <div className={`flex h-full flex-col items-start justify-center ${wide && image ? "lg:col-span-5 lg:px-3" : ""}`}>
          <p className="text-xs font-bold tracking-[0.15em] text-teal uppercase">{getProjectLabel(study.classification)}</p>
          <h3 className={`mt-3 font-display leading-[1.12] tracking-[-0.035em] text-balance [overflow-wrap:anywhere] ${wide ? "text-3xl sm:text-4xl xl:text-5xl" : "text-3xl sm:text-4xl"}`}>{identity}</h3>
          {study.projectIdentity && study.title && <p className="mt-3 max-w-prose text-lg leading-7 text-ink/80">{study.title}</p>}
          {study.role && <p className="mt-3 text-sm leading-6 text-ink/75">{study.role}</p>}
          <span className={`inline-flex min-h-11 items-center gap-3 pt-3 text-sm font-bold text-indigo underline-offset-4 group-hover:underline group-focus-visible:underline ${wide ? "mt-3" : "mt-auto"}`}>
            Project details <span aria-hidden="true">→</span>
          </span>
        </div>
      </WorkProjectLink>
    </article>
  );
}

export function WorkIndex({caseStudies, status}: WorkIndexProps) {
  const projects = (caseStudies ?? []).filter((study): study is WorkCard & {slug: string} =>
    Boolean(study.slug && (study.title || study.projectIdentity) && isProofClassification(study.classification)));
  if (!projects.length) return <WorkStatus status={status} />;

  const lead = projects.find((study) => study.workIndexFeatured);
  const others = projects.filter((study) => study !== lead);
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto max-w-main px-5 pb-14 sm:px-10 lg:pb-24">
      <header className="flex flex-wrap items-center justify-between gap-4 pt-9 pb-7 sm:py-12">
        <h1 className="font-display text-5xl leading-[1.05] font-bold tracking-[-0.04em] text-balance sm:text-7xl">Selected work<span className="text-indigo">.</span></h1>
        <p className="flex items-center gap-3 text-xs font-bold tracking-[0.14em] text-teal uppercase">
          <span aria-hidden="true" className="h-px w-10 bg-teal" />{projects.length} {projects.length === 1 ? "project" : "projects"}
        </p>
      </header>
      <section aria-labelledby="work-projects" className="grid gap-10 lg:grid-cols-2 lg:gap-x-10 lg:gap-y-14">
        <h2 id="work-projects" className="sr-only">Case studies</h2>
        {lead && <ProjectCard study={lead} layout="lead" />}
        {others.map((study, i) => <ProjectCard key={study.slug} study={study}
          layout={others.length % 2 === 1 && i === others.length - 1 ? "closing" : "pair"} />)}
      </section>
    </main>
  );
}
