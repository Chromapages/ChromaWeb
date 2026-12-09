import Link from "next/link";

import {ChromaEdge} from "@/components/ui/ChromaEdge";

type HomeOffersProps = {
  section?: {eyebrow?: string | null; title?: string | null; body?: string | null} | null;
  offers?: Array<{title?: string | null; slug?: string | null; summary?: string | null}> | null;
};

export function HomeOffers({section, offers}: HomeOffersProps) {
  const cards = offers?.flatMap(({slug, title, summary}) => slug && title ? [{slug, title, summary}] : []) ?? [];

  return (
    <section aria-labelledby="home-offers-title" className="border-t border-ink/10 bg-canvas py-12 text-ink lg:py-16">
      <div className="mx-auto w-full max-w-content-wide px-6 lg:px-10">
        <p className="font-display text-xs font-semibold tracking-[0.2em] text-teal uppercase">05 / {section?.eyebrow ?? "Services"}</p>
        <h2 id="home-offers-title" className="mt-4 max-w-3xl text-balance font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
          {section?.title ?? "Choose the right starting point"}
        </h2>
        {section?.body ? <p className="mt-5 max-w-2xl leading-7 text-ink/75">{section.body}</p> : null}
        {cards.length ? (
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {cards.map(({slug, title, summary}, index) => (
              <li key={slug} className="relative flex min-w-0 flex-col rounded-xl border border-ink/15 bg-paper p-6 lg:p-8">
                <ChromaEdge />
                <span aria-hidden="true" className="text-xs font-semibold tracking-wider text-teal">{String(index + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 text-balance font-display text-2xl font-bold tracking-tight">{title}</h3>
                {summary ? <p className="mt-3 flex-1 text-sm leading-6 text-ink/75">{summary}</p> : null}
                <Link className="mt-5 inline-flex min-h-11 items-center text-sm font-semibold text-teal underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal" href={`/services/${slug}`}>
                  Explore {title} <span aria-hidden="true" className="ml-1">→</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        <Link className="mt-6 inline-flex min-h-11 items-center text-sm font-semibold text-teal underline underline-offset-4 hover:text-indigo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal" href="/services">
          Compare services
        </Link>
      </div>
    </section>
  );
}
