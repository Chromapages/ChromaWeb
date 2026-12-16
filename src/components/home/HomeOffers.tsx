import Link from "next/link";

import type {ServiceSlug} from "@/lib/service-offers";
import type {HomepageData} from "./Homepage";

const descriptions = {
  "business-website-builds": "Build a new site or redesign one that no longer fits your business.",
  "website-app-care": "Get help with updates, fixes and ongoing support.",
  "local-ai-setup-care": "Help your team find answers in approved material on your own equipment.",
} satisfies Record<ServiceSlug, string>;

export function HomeOffers({offers, industries}: {
  offers: HomepageData["offerCards"];
  industries: HomepageData["industryCards"];
}) {
  const services = Object.entries(descriptions).flatMap(([slug, description]) => {
    const title = offers?.find((item) => item.slug === slug)?.title;
    return title ? [{slug, title, description}] : [];
  });
  const sectors = industries?.filter(({slug, title}) => slug && title);

  return (
    <section id="services" aria-labelledby="home-offers-title" className="bg-canvas text-ink">
      <div className="mx-auto max-w-main px-5 py-10 sm:px-6 sm:py-14 lg:px-10 lg:py-20 [@media(min-width:1024px)_and_(max-height:820px)]:pt-8!">
        <h2 id="home-offers-title" className="font-display text-3xl tracking-tight sm:text-4xl lg:text-5xl">Services</h2>
        {services.length ? (
          <ul className="mt-5 grid md:mt-9 [@media(min-width:1024px)_and_(max-height:820px)]:mt-4! md:grid-cols-3 md:gap-7 lg:gap-10">
            {services.map(({slug, title, description}) => (
              <li key={slug} className="border-t border-ink/20 py-3 md:border-t-2 md:border-teal md:py-5">
                <h3 className="font-display text-lg leading-tight tracking-tight text-balance lg:text-2xl">
                  <Link href={`/services/${slug}`} className="group flex min-h-11 items-center justify-between gap-2 hover:text-teal hover:underline hover:underline-offset-4">
                    {title}
                    <span aria-hidden="true" className="text-xl text-teal motion-safe:transition-transform motion-safe:group-hover:translate-x-1">→</span>
                  </Link>
                </h3>
                <p className="mt-1 max-w-[38ch] pb-2 leading-6 text-pretty text-ink/80 md:mt-3">{description}</p>
              </li>
            ))}
          </ul>
        ) : (
          <Link className="inline-flex min-h-11 items-center text-teal underline hover:text-indigo" href="/services">View services</Link>
        )}
        {sectors?.length ? (
          <div id="industry-panel" className="mt-3 flex flex-wrap items-center gap-x-6 border-t border-ink/15 pt-4 text-sm font-semibold">
            <span className="w-full text-xs tracking-[0.14em] uppercase sm:w-auto">Industries</span>
            {sectors.map(({slug, title}) => (
              <Link key={slug} id={slug === "accounting-advisory" ? "industry-tab-accounting" : slug === "restaurant-qsr" ? "industry-tab-hospitality" : undefined}
                href={`/industries/${slug}`} className="inline-flex min-h-11 items-center text-teal underline underline-offset-4 hover:text-indigo">
                {title}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
