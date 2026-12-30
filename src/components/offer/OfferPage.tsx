import Link from "next/link";
import {useId} from "react";

import {BuildResources, type BuildResourcesData} from "@/components/content/BuildResources";
import {ChromaEdge} from "@/components/ui/ChromaEdge";
import {PreviewImage} from "@/components/ui/PreviewImage";
import {isProofClassification} from "@/lib/proofClassification";
import type {SeoData} from "@/lib/seo";

import {CarePreview} from "./CarePreview";
import styles from "./OfferPage.module.css";

export type OfferPageData = {
  buildResources?: BuildResourcesData | null;
  title?: string | null;
  order?: number | null;
  image?: {url?: string | null; alt?: string | null} | null;
  seo?: SeoData | null;
  slug?: string | null;
  summary?: string | null;
  positioningStatement?: string | null;
  outcomePrompt?: string | null;
  shortTransformation?: string | null;
  primaryGoal?: string | null;
  bestFor?: string | null;
  fitReasons?: Array<string | null> | null;
  problem?: string | null;
  solution?: string | null;
  deliverables?: string[] | null;
  timeline?: string | null;
  deliverySteps?: Array<{title?: string | null; description?: string | null} | null> | null;
  cta?: {label?: string | null; href?: string | null} | null;
  relatedIndustries?: Array<{title?: string | null; slug?: string | null} | null> | null;
};

type OfferPageProps = {
  data: OfferPageData | null;
  fallbackTitle: string;
};

const detailCopy = {
  "business-website-builds": {
    accent: "Builds",
    inquiry: "Discuss your website build",
    process: "How we build your site",
    next: "What should your new site do?",
    prompt: "Tell us what you offer and what you want visitors to do next.",
  },
  "website-app-care": {
    accent: "Care",
    inquiry: "Discuss ongoing care",
    process: "How ongoing care works",
    next: "What needs attention?",
    prompt: "Tell us what’s broken or what you need to keep working.",
  },
  "local-ai-setup-care": {
    accent: "+ Care",
    inquiry: "Discuss your first AI workflow",
    process: "How setup works",
    next: "What do staff ask most often?",
    prompt: "Describe one repeated question and where the answer lives. Leave sensitive details out.",
  },
} as const;

const textLink = "inline-flex min-h-11 items-center gap-2 font-semibold text-teal underline underline-offset-4 hover:text-indigo focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo";

function OfferCta({cta, location, inverse = false}: {
  cta: OfferPageData["cta"];
  location: "offer_hero" | "offer_closing";
  inverse?: boolean;
}) {
  if (!cta?.label || !cta.href) return null;

  return (
    <Link
      className={`${styles.action} group ${inverse ? styles.inverse : ""}`}
      data-analytics-destination={cta.href.split("?")[0]}
      data-analytics-event="cta_click"
      data-analytics-location={location}
      href={cta.href}
    >
      {cta.label}
      <span aria-hidden="true" className="motion-safe:transition-transform motion-safe:duration-[160ms] motion-safe:group-hover:translate-x-[3px]">→</span>
    </Link>
  );
}

function CareBookingExample() {
  const id = useId();
  const beforeOption = `${id}-before`;
  const afterOption = `${id}-after`;
  const beforeResult = `${id}-before-result`;
  const afterResult = `${id}-after-result`;

  return (
    <div className={styles.sample}>
      <p className={styles.sampleLabel}>Fictional example</p>
      <h2 className={styles.sampleTitle}>Mobile booking link</h2>
      <fieldset className={styles.bookingComparison}>
        <legend className="sr-only">Compare the booking link before and after the fix</legend>
        <input className={`sr-only ${styles.bookingBefore}`} type="radio" name={id} id={beforeOption} aria-describedby={beforeResult} />
        <label className={styles.bookingChoice} htmlFor={beforeOption}><span>Before</span></label>
        <input className={`sr-only ${styles.bookingAfter}`} type="radio" name={id} id={afterOption} aria-describedby={afterResult} defaultChecked />
        <label className={styles.bookingChoice} htmlFor={afterOption}><span>After</span></label>
        <div className={styles.bookingOutput}>
          <p className={styles.bookingBar}>
            <svg aria-hidden="true" width="14" height="20" viewBox="0 0 16 22" fill="none" stroke="currentColor" strokeWidth="1.7">
              <rect x="2" y="1" width="12" height="20" rx="2.5" />
              <path d="M6 17.5h4" />
            </svg>
            “Book now” on mobile
          </p>
          <div className={styles.bookingViews}>
            <div className={`${styles.bookingView} ${styles.bookingProblem}`}>
              <svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                <circle cx="32" cy="32" r="31" fill="#fae6dc" stroke="none" />
                <path d="M36 17l2-2a8 8 0 0 1 12 12l-7 7a8 8 0 0 1-10 1M28 47l-2 2a8 8 0 0 1-12-12l7-7a8 8 0 0 1 10-1M17 19l5 4m3-12 1 7m-16 5 7 1m24 17 5 4m-8 1 1 7m8-13 7 1" />
              </svg>
              <div id={beforeResult}>
                <p className={styles.bookingStatus}>Page not found</p>
                <p className={styles.bookingDetail}>The old link no longer works.</p>
              </div>
            </div>
            <div className={`${styles.bookingView} ${styles.bookingFixed}`}>
              <svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="32" cy="32" r="31" fill="#d5f2eb" stroke="none" />
                <rect x="15" y="17" width="34" height="32" rx="5" />
                <path d="M15 26h34M24 13v8m16-8v8M25 37l5 5 10-11" />
              </svg>
              <div id={afterResult}>
                <p className={styles.bookingStatus}>Available times</p>
                <p className={styles.bookingDetail}>Tuesday · 10&nbsp;am or 3&nbsp;pm</p>
              </div>
            </div>
          </div>
        </div>
      </fieldset>
      <dl className={styles.careNotes}>
        <div><dt>Phone check</dt><dd>Tapping “Book now” on a phone showed Tuesday’s open times.</dd></div>
        <div><dt>Fix</dt><dd>The button now opens the new calendar.</dd></div>
      </dl>
    </div>
  );
}

function OfferExample({slug, example}: {slug?: string | null; example?: BuildResourcesData["example"]}) {
  let artwork;
  let caption;

  if (slug === "business-website-builds" && example?.slug && example.title && isProofClassification(example.classification)) {
    const image = example.image;
    artwork = (
      <div className="overflow-hidden rounded-lg bg-white">
        <div aria-hidden="true" className="bg-indigo/10 px-3 py-1 text-sm leading-4 tracking-wider text-ink/65">•••</div>
        {image?.url ? (
          <div className="relative aspect-[8/5]">
            <PreviewImage
              alt={image.alt ?? ""}
              className="object-cover object-top"
              fill
              sizes="(max-width: 850px) calc(100vw - 88px), (max-width: 1300px) 40vw, 490px"
              src={image.url}
            />
          </div>
        ) : (
          <p className="grid aspect-[8/5] place-items-center p-5 text-center font-semibold">{example.title}</p>
        )}
      </div>
    );
    caption = (
      <>
        <span>{example.title}</span>
        <Link className={textLink} href={`/work/${encodeURIComponent(example.slug)}`}>View project <span aria-hidden="true">↗</span></Link>
      </>
    );
  } else if (slug === "website-app-care") {
    artwork = <CareBookingExample />;
    caption = "Next, share the new link with the owner.";
  } else if (slug === "local-ai-setup-care") {
    artwork = (
      <div className={styles.sample}>
        <p className={styles.sampleLabel}>Example staff question</p>
        <p className={styles.sampleTitle}>What goes in a shift handoff?</p>
        <p className="mt-4 rounded-lg border border-indigo/15 bg-indigo/5 p-4">List open tasks and who will take each one.</p>
        <p className="mt-4 text-sm font-semibold text-indigo">Source · Shift guide, “Handoff”</p>
      </div>
    );
    caption = "Illustrative answer and source. Staff check the original before acting.";
  } else {
    return null;
  }

  return (
    <figure className="min-w-0">
      <div className={`${styles.stage} ${slug === "website-app-care" ? styles.careStage : ""}`}>
        <div className={styles.artwork}>
          <ChromaEdge className={styles.corner} dark />
          {artwork}
        </div>
      </div>
      <figcaption className="mt-2 flex min-h-11 flex-wrap items-center justify-between gap-x-4 text-sm text-ink/80">{caption}</figcaption>
    </figure>
  );
}

export function OfferPage({data, fallbackTitle}: OfferPageProps) {
  const title = data?.title ?? fallbackTitle;
  const slug = data?.slug;
  const isCare = slug === "website-app-care";
  const detail = slug && Object.hasOwn(detailCopy, slug) ? detailCopy[slug as keyof typeof detailCopy] : undefined;
  const accent = detail && title.endsWith(` ${detail.accent}`) ? detail.accent : "";
  const cta = data?.cta;
  const inquiry = detail && cta?.label && cta.href?.split("?")[0] === "/contact" ? {...cta, label: detail.inquiry} : cta;
  const example = data?.buildResources?.example;
  const steps = data?.deliverySteps?.filter((step) => step?.title || step?.description);
  const industries = data?.relatedIndustries?.flatMap((industry) =>
    industry?.title && industry.slug ? [{title: industry.title, slug: industry.slug}] : [],
  );
  const hasExample = isCare || slug === "local-ai-setup-care" ||
    (slug === "business-website-builds" && example?.slug && example.title && isProofClassification(example.classification));

  return (
    <main className={styles.page} id="main-content" tabIndex={-1}>
      <div className={isCare ? `${styles.wrap} ${styles.careIntro}` : styles.wrap}>
        <Link className={`${textLink} ${styles.back}`} href="/services">
          <span aria-hidden="true">←</span> All services
        </Link>
        <header className={hasExample ? styles.hero : styles.plainHero}>
          <div className="min-w-0">
            <h1 className={styles.title}>
              {accent ? <>{title.slice(0, -(accent.length + 1))} <span>{accent}</span></> : title}
            </h1>
            {data?.summary && <p className={styles.lede}>{data.summary}</p>}
            <OfferCta cta={inquiry} location="offer_hero" />
          </div>
          <OfferExample example={example} slug={slug} />
        </header>
      </div>

      {data?.deliverables?.length ? (
        <section aria-labelledby="offer-scope" className="bg-paper">
          <div className={`${styles.wrap} ${styles.section}`}>
            <div>
              <h2 id="offer-scope">What’s included</h2>
              {data.solution && <p className={styles.body}>{data.solution}</p>}
            </div>
            <ul className={styles.inclusions}>
              {data.deliverables.map((deliverable) => (
                <li key={deliverable}><span aria-hidden="true">✓</span><span>{deliverable}</span></li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {isCare && <CarePreview />}
      {slug === "business-website-builds" && <BuildResources data={data?.buildResources} showExampleLink={!hasExample} />}

      {(steps?.length || data?.timeline || industries?.length) ? (
        <section aria-labelledby="offer-process" className={`${styles.wrap} ${styles.section}`}>
          <div>
            <h2 id="offer-process">{detail?.process ?? "How the engagement works"}</h2>
            {data?.timeline && <p className={styles.body}><strong className="mb-1 block text-ink">Timing</strong>{data.timeline}</p>}
            {industries?.length ? (
              <ul aria-label="Related industries" className="mt-4 flex flex-wrap gap-x-5">
                {industries.map((industry) => (
                  <li key={industry.slug}>
                    <Link className={textLink} href={`/industries/${encodeURIComponent(industry.slug)}`}>
                      {industry.title} <span aria-hidden="true">↗</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          {steps?.length ? (
            <ol className={styles.steps}>
              {steps.map((step, index) => (
                <li key={`${step?.title}-${index}`}>
                  <span aria-hidden="true" className={styles.stepNumber}>{index + 1}</span>
                  {step?.title && <h3>{step.title}</h3>}
                  {step?.description && <p>{step.description}</p>}
                </li>
              ))}
            </ol>
          ) : null}
        </section>
      ) : null}

      {inquiry?.href && inquiry.label && (
        <section aria-labelledby="offer-next" className={styles.closing}>
          <div className={styles.wrap}>
            <div>
              <h2 id="offer-next">{detail?.next ?? "Discuss your project"}</h2>
              {detail && <p>{detail.prompt}</p>}
            </div>
            <OfferCta cta={inquiry} inverse location="offer_closing" />
          </div>
        </section>
      )}
    </main>
  );
}
