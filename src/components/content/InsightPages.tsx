import {PreviewImage} from "@/components/ui/PreviewImage";
import Link from "next/link";
import type {ReactNode} from "react";

import type {SeoData} from "@/lib/seo";
import {GlobalCtaSection} from "./GlobalCtaSection";
import {insightFormat, toolText, type InsightTools} from "@/lib/insight-formats";
import {InsightActivity} from "./InsightActivity";
import {InsightArt} from "./InsightArt";
import {InsightsRegister, type LibraryFilters} from "./InsightsRegister";
import type {InsightThumbnail} from "./InsightCard";

import type {PageAction} from "./PagePrimitives";
import {
  insightPlainText,
  formatInsightPublicationDate,
  type InsightPortableText,
  type InsightPortableTextBlock,
  type InsightPortableTextSpan,
} from "./insights";

export type InsightListItem = Pick<InsightTools, "format"> & {
  id?: string | null;
  title?: string | null;
  slug?: string | null;
  category?: string | null;
  author?: string | null;
  summary?: string | null;
  publishedAt?: string | null;
  body?: string | null;
  featuredImage?: InsightThumbnail | null;
};

export type InsightsPageData = {
  title?: string | null;
  introduction?: string | null;
  heroImage?: {url?: string | null; alt?: string | null} | null;
  featuredHeading?: string | null;
  featuredInsightId?: string | null;
  latestHeading?: string | null;
  emptyStateHeading?: string | null;
  emptyStateBody?: string | null;
  ctaHeading?: string | null;
  cta?: PageAction;
  seo?: SeoData | null;
};

export type InsightDetailData = Omit<InsightListItem, "body" | "featuredImage"> & InsightTools & {
  content?: InsightPortableText | null;
  seo?: SeoData | null;
  featuredImage?: {url?: string | null; alt?: string | null; caption?: string | null} | null;
  relatedOffers?: Array<{title?: string | null; slug?: string | null} | null> | null;
};


export function InsightsIndex({insights, page, filters}: {filters?: LibraryFilters; insights: InsightListItem[] | null; page?: InsightsPageData | null}) {
  const items = insights?.filter((insight) => insight.slug && insight.title) ?? [];
  const featured = page?.featuredInsightId ? items.find((insight) => insight.id === page.featuredInsightId) : null;
  const orderedItems = featured ? [featured, ...items.filter((insight) => insight.id !== featured.id)] : items;
  const hasInsights = items.length > 0;
  const title = page?.title ?? "Ideas for stronger digital experiences.";
  const introduction = page?.introduction ?? "Practical perspectives on strategy, performance, and controlled website delivery.";

  return (
    <main id="main-content" tabIndex={-1}>
      <section className="relative isolate overflow-hidden bg-ink text-canvas" aria-labelledby="insights-hero-title">
        <PreviewImage background alt={page?.heroImage?.alt ?? ""} className="pointer-events-none absolute inset-0 -z-10 size-full object-cover object-center" fill priority sizes="100vw" src={page?.heroImage?.url ?? "/insights-editorial-hero.png"} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/95 via-ink/80 to-ink/60" aria-hidden="true" />
        <div className="mx-auto w-full max-w-main px-5 py-7 sm:px-8 lg:px-10 lg:py-10">
          <div className="max-w-3xl">
            <p className="flex items-center gap-3 text-xs font-bold tracking-[0.2em] text-[#92f1de] uppercase"><span aria-hidden="true" className="h-px w-5 bg-canvas/80" /> Insights</p>
            <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-[1.08] tracking-[-.045em] text-balance sm:text-5xl lg:text-6xl" id="insights-hero-title">{title}</h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-canvas/90 sm:text-lg">{introduction}</p>
          </div>
        </div>
      </section>
      {hasInsights ? (
        <InsightsRegister filters={filters} featuredId={featured?.id} heading={page?.latestHeading} items={orderedItems} />
      ) : (
        <section className="bg-canvas text-ink"><div className="mx-auto w-full max-w-main px-6 py-16 lg:px-10 lg:py-24"><div className="max-w-[65ch] border-l-2 border-indigo pl-6 sm:pl-8"><p className="text-xs font-semibold tracking-[0.18em] text-teal uppercase">Guide library</p><h2 className="mt-4 font-display text-3xl leading-tight tracking-[-0.035em] text-balance sm:text-4xl">{page?.emptyStateHeading ?? "Practical guides are in development."}</h2><p className="mt-6 text-base leading-8 text-ink/75 sm:text-lg">{page?.emptyStateBody ?? "We are preparing practical perspectives on the decisions behind a stronger digital presence. Until then, we can discuss the operating realities of your next project directly."}</p></div></div></section>
      )}
      <GlobalCtaSection
        analyticsLocation="insights_closing"
        primaryAction={page?.cta}
        title={page?.ctaHeading?.trim() ? page.ctaHeading : undefined}
      />
    </main>
  );
}

function safeArticleHref(value?: string) {
  if (!value) return null;
  if (value.startsWith("/") || value.startsWith("#")) return value;
  try {
    const url = new URL(value);
    return ["http:", "https:", "mailto:", "tel:"].includes(url.protocol) ? value : null;
  } catch {
    return null;
  }
}

function renderSpan(span: InsightPortableTextSpan, block: InsightPortableTextBlock, key: string) {
  let node: ReactNode = span.text ?? "";
  if (span.marks?.includes("strong")) node = <strong key={`${key}-strong`}>{node}</strong>;
  if (span.marks?.includes("em")) node = <em key={`${key}-em`}>{node}</em>;
  const link = span.marks?.map((mark) => block.markDefs?.find((definition) => definition._key === mark)).find((definition) => definition?._type === "link");
  const href = safeArticleHref(link?.href);
  if (href) {
    const external = href.startsWith("http");
    node = <a key={`${key}-link`} className="font-medium text-indigo underline decoration-teal underline-offset-4 hover:text-teal focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo" href={href} rel={external ? "noreferrer" : undefined} target={external ? "_blank" : undefined}>{node}</a>;
  }
  return <>{node}</>;
}

function renderBlockText(block: InsightPortableTextBlock) {
  return block.children?.map((span, index) => <span key={span._key ?? index}>{renderSpan(span, block, `${block._key ?? "block"}-${index}`)}</span>) ?? null;
}

function RichText({content}: {content: InsightPortableText}) {
  if (!content?.length) return null;
  const nodes: ReactNode[] = [];
  let listItems: InsightPortableTextBlock[] = [];
  let listType: "bullet" | "number" | null = null;
  const flushList = () => {
    if (!listItems.length || !listType) return;
    const List = listType === "number" ? "ol" : "ul";
    nodes.push(<List key={`list-${nodes.length}`} className={listType === "number" ? "my-6 list-decimal space-y-3 pl-6 text-base leading-8 text-ink/80 sm:text-lg" : "my-6 list-disc space-y-3 pl-6 text-base leading-8 text-ink/80 sm:text-lg"}>{listItems.map((block, index) => <li key={block._key ?? index}>{renderBlockText(block)}</li>)}</List>);
    listItems = [];
    listType = null;
  };
  for (const [position, block] of content.entries()) {
    if (block._type !== "block") continue;
    if (block.listItem) {
      if (listType && listType !== block.listItem) flushList();
      listType = block.listItem;
      listItems.push(block);
      continue;
    }
    flushList();
    const key = block._key ?? `block-${nodes.length}`;
    if (block.style === "h2") nodes.push(<h2 id={`section-${position}`} key={key} className="scroll-mt-28 mt-12 font-display text-3xl leading-tight tracking-[-0.03em] text-balance sm:text-4xl">{renderBlockText(block)}</h2>);
    else if (block.style === "h3") nodes.push(<h3 key={key} className="mt-8 font-display text-2xl leading-snug tracking-[-0.025em] text-pretty sm:text-3xl">{renderBlockText(block)}</h3>);
    else nodes.push(<p key={key} className="mt-6 text-base leading-8 text-ink/80 sm:text-lg">{renderBlockText(block)}</p>);
  }
  flushList();
  return <div className="max-w-[65ch]">{nodes}</div>;
}

export function InsightPage({data}: {data: InsightDetailData}) {
  const publishedAt = formatInsightPublicationDate(data.publishedAt);
  const kind = insightFormat(data.format);
  const content = data.content ?? [];
  const words = (insightPlainText(content) + " " + toolText(data)).trim().split(/\s+/).filter(Boolean);
  const readingTime = Math.max(1, Math.ceil(words.length / 200));
  const firstHeading = content.findIndex((block) => block.style === "h2");
  const introEnd = firstHeading < 0 ? content.length : firstHeading;
  const sections = content.slice(introEnd);
  const headings = sections.flatMap((block, i) => block.style === "h2" && insightPlainText([block])
    ? [{id: `section-${i}`, label: insightPlainText([block])}] : []);
  const offers = data.relatedOffers?.filter((offer) => offer?.slug && offer.title);
  const isWorkflow = kind.value === "workflow";

  return (
    <main id="main-content" tabIndex={-1} className="[overflow-wrap:anywhere]">
      <article>
        <header className="mx-auto grid max-w-main items-center gap-8 px-5 pt-6 pb-10 sm:px-8 lg:grid-cols-[1.4fr_1fr] lg:px-10 lg:py-12">
          <div>
            <Link className="inline-flex min-h-11 items-center font-semibold text-indigo underline-offset-4 hover:underline" href="/insights">← All insights</Link>
            <p className="mt-5 text-xs font-bold tracking-[.15em] text-teal uppercase">{kind.title}{data.category && <> · {data.category}</>}</p>
            <h1 className="mt-3 font-display text-4xl leading-[1.06] font-extrabold tracking-[-.05em] text-balance sm:text-5xl lg:text-6xl">{data.title}</h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-ink/80">{data.summary}</p>
            <div className="mt-5 flex flex-wrap gap-4 text-sm text-ink/75">
              <span>{readingTime} min read</span>
              {publishedAt && <time dateTime={data.publishedAt ?? undefined}>{publishedAt}</time>}
              {data.author && <span>By {data.author}</span>}
            </div>
          </div>
          {data.featuredImage?.url ? (
            <figure className="rounded-xl">
              <PreviewImage alt={data.featuredImage.alt ?? ""} className="w-full rounded-xl object-cover" height={1080} sizes="(min-width:1024px) 45vw, 100vw" src={data.featuredImage.url} width={1920} />
              {data.featuredImage.caption && <figcaption className="mt-3 text-sm text-ink/75">{data.featuredImage.caption}</figcaption>}
            </figure>
          ) : <div className="aspect-video overflow-hidden rounded-xl"><InsightArt format={kind.value} /></div>}
        </header>
        <div className="mx-auto grid max-w-main items-start gap-7 border-t border-indigo/20 px-5 py-8 sm:px-8 lg:grid-cols-[16rem_minmax(0,46rem)] lg:gap-20 lg:px-10 lg:py-12">
          <aside className="lg:sticky lg:top-28 lg:max-h-[calc(100dvh-9rem)] lg:overflow-auto lg:px-2">
            {headings.length > 0 && <nav aria-label="On this page">
              <p className="mb-3 text-xs font-bold tracking-[.14em] text-teal uppercase">On this page</p>
              {kind.value !== "article" && <a href="#activity" className="block border-t border-indigo/20 py-3 text-sm font-semibold text-indigo hover:underline">{data.toolHeading || kind.title}</a>}
              {headings.map(({id, label}) => <a key={id} href={`#${id}`} className="block border-t border-indigo/20 py-3 text-sm font-medium hover:underline">{label}</a>)}
            </nav>}
            {isWorkflow && <Link href="/insights?format=workflow#insights-library" className="mt-3 inline-flex min-h-11 items-center font-semibold text-indigo hover:underline">Workflow library ↗</Link>}
          </aside>
          <div className="min-w-0">
            {data.takeaway && <div className="border-l-4 border-teal bg-white p-5">
              <p className="text-xs font-bold tracking-[.14em] text-teal uppercase">Key takeaway</p>
              <p className="mt-2 text-lg leading-7 font-medium">{data.takeaway}</p>
            </div>}
            <RichText content={content.slice(0, introEnd)} />
            <div id="activity" className="scroll-mt-28"><InsightActivity key={data.slug} data={data} /></div>
            <RichText content={sections} />
            {!!offers?.length && <section className="mt-12 border-t border-indigo/30 pt-6">
              <h2 className="font-display text-2xl tracking-tight">Related services</h2>
              {offers.map((offer) => offer && <Link key={offer.slug} href={`/services/${offer.slug}`} className="mt-3 flex min-h-12 items-center justify-between gap-3 rounded-lg bg-indigo px-5 py-3 font-semibold text-white hover:bg-teal">Explore {offer.title} <span aria-hidden="true">→</span></Link>)}
            </section>}
            <Link href="/insights" className="mt-8 inline-flex min-h-11 items-center font-semibold text-indigo hover:underline">← All insights</Link>
          </div>
        </div>
      </article>
    </main>
  );
}
