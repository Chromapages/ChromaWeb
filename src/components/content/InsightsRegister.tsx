import {PreviewImage} from "@/components/ui/PreviewImage";
import Link from "next/link";
import Form from "next/form";

import {formats, insightFormat} from "@/lib/insight-formats";
import {insightThumbnailUrl} from "./InsightCard";
import {InsightArt} from "./InsightArt";
import {formatInsightPublicationDate} from "./insights";
import type {InsightListItem} from "./InsightPages";

export type LibraryFilters = {format?: string; topic?: string; sort?: string};

function libraryUrl(filters: LibraryFilters) {
  const query = new URLSearchParams();
  if (filters.format) query.set("format", filters.format);
  if (filters.topic) query.set("topic", filters.topic);
  if (filters.sort) query.set("sort", filters.sort);
  return "/insights" + (query.size ? "?" + query : "") + "#insights-library";
}

export function InsightsRegister({items, featuredId, heading, filters = {}}: {
  items: InsightListItem[]; featuredId?: string | null; heading?: string | null; filters?: LibraryFilters;
}) {
  const available = formats.filter(({value}) => items.some((item) => insightFormat(item.format).value === value));
  const format = available.find((f) => f.value === filters.format)?.value;
  const collection = items.filter((item) => !format || insightFormat(item.format).value === format);
  const topics = [...new Set(collection.flatMap((item) => item.category ? [item.category] : []))];
  const topic = topics.find((t) => t === filters.topic);
  const sort = filters.sort === "oldest" ? "oldest" : undefined;
  const visible = collection.filter((item) => !filters.topic || item.category === filters.topic);
  if (sort) visible.sort((a, b) => (Date.parse(a.publishedAt ?? "") || 0) - (Date.parse(b.publishedAt ?? "") || 0));

  return (
    <section aria-labelledby="insights-library-title" className="mx-auto w-full max-w-main scroll-mt-24 px-5 pb-16 sm:px-8 lg:px-10" id="insights-library">
      <nav className="flex flex-wrap gap-x-5 gap-y-1 border-b border-indigo/25 py-3" aria-label="Browse by format">
        {[{title: "All insights", value: undefined}, ...available].map(({title, value}) => (
          <Link key={title} aria-current={format === value ? "page" : undefined}
            href={libraryUrl({format: value, sort})}
            className="inline-flex min-h-11 items-center text-sm font-semibold underline-offset-8 hover:text-teal hover:underline aria-[current=page]:text-indigo aria-[current=page]:underline aria-[current=page]:decoration-2">
            {value ? title + "s" : title}
          </Link>
        ))}
      </nav>
      <div className="flex flex-wrap items-center justify-between gap-2 py-3 sm:py-5">
        <div>
          <h2 id="insights-library-title" aria-live="polite" aria-atomic="true" className="font-display text-lg tracking-tight sm:text-2xl">
            {format === "workflow" ? "Workflow library" : format ? insightFormat(format).title : heading || "Latest insights"}
            <span className="ml-2 text-base font-medium text-teal">({visible.length})</span>
          </h2>
          <div id="library-status" className="min-h-6" />
        </div>
        {collection.length > 1 && <details key={JSON.stringify([format,topic,sort])} className="max-w-full">
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold text-indigo underline-offset-4 hover:underline">Filters{topic ? " · " + topic : ""}{sort && " · Oldest"}</summary>
          <Form action="/insights#insights-library" className="flex flex-wrap items-center gap-2 text-sm">
          {format && <input type="hidden" name="format" value={format} />}
          {topics.length > 1 && <select key={topic ?? "all"} name="topic" aria-label="Topic" defaultValue={topic ?? ""} className="min-h-11 max-w-full rounded-lg border border-ink/50 bg-white px-3">
            <option value="">All topics</option>
            {topics.map((t) => <option key={t}>{t}</option>)}
          </select>}
          <select key={sort ?? "latest"} name="sort" aria-label="Sort by date" defaultValue={sort ?? "latest"} className="min-h-11 rounded-lg border border-ink/50 bg-white px-3">
            <option value="latest">Latest</option><option value="oldest">Oldest</option>
          </select>
          <button type="submit" className="min-h-11 rounded-lg bg-indigo px-4 font-semibold text-white hover:bg-teal">Apply</button>
          </Form>
        </details>}
      </div>
      {!visible.length && (
        <p className="py-5">No matches. <Link className="inline-flex min-h-11 items-center font-semibold text-indigo underline" href={libraryUrl({})}>Clear filters</Link></p>
      )}
      <div className="grid gap-x-8 gap-y-10 md:grid-cols-2">
        {visible.map((item, index) => {
          const lead = index === 0 && visible.length % 2 === 1;
          const image = insightThumbnailUrl(item.featuredImage);
          const kind = insightFormat(item.format);
          const date = formatInsightPublicationDate(item.publishedAt);
          return (
            <article key={item.id ?? item.slug} className={lead ? "relative grid overflow-hidden rounded-2xl bg-white md:col-span-2 md:grid-cols-2 md:items-center" : "relative border-b border-indigo/20 pb-6"}>
              <div className={lead ? "relative order-last aspect-video self-stretch overflow-hidden md:order-first md:aspect-auto md:min-h-80" : "relative aspect-video overflow-hidden rounded-xl"}>
                {image ? <PreviewImage fill sizes="(min-width: 768px) 50vw, 100vw" alt={item.featuredImage?.alt ?? ""} className="object-cover" src={image} /> :
                  <div className="absolute inset-0"><InsightArt format={kind.value} /></div>}
              </div>
              <div className={lead ? "p-5 lg:p-10" : "pt-6"}>
                <p className="text-xs font-bold tracking-[.14em] text-teal uppercase">
                  {item.id && item.id === featuredId && <>Editor’s pick · </>}{kind.title}
                </p>
                <h3 className={`mt-3 font-display leading-[1.13] tracking-[-.04em] text-balance ${lead ? "text-[1.65rem] lg:text-4xl" : "text-2xl lg:text-3xl"}`}>
                  <Link href={`/insights/${item.slug}`} className="after:absolute after:inset-0 hover:text-indigo focus-visible:underline">{item.title}</Link>
                </h3>
                <p className="mt-3 max-w-xl leading-7 text-ink/80">{item.summary}</p>
                <div className="mt-6 flex flex-wrap items-center gap-3 text-sm font-medium text-indigo">
                  {item.category}{date && <time dateTime={item.publishedAt ?? undefined}>{date}</time>}
                  <span className="ml-auto text-2xl" aria-hidden="true">↗</span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
