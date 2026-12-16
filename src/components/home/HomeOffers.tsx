import Link from "next/link";

import type {ServiceSlug} from "@/lib/service-offers";
import type {HomepageData} from "./Homepage";
import {ServiceArtwork, serviceMotion} from "./ServiceArtwork";

const cards = [
  {slug: "business-website-builds", description: "Build or redesign a site that helps customers get in touch."},
  {slug: "website-app-care", description: "Fix issues and update your existing website or app."},
  {slug: "local-ai-setup-care", description: "Use AI on your computer to search approved files."},
] satisfies {slug: ServiceSlug; description: string}[];

const secondaryLink = "inline-flex min-h-11 items-center font-[650] text-teal underline underline-offset-[.24em] hover:text-indigo hover:decoration-2 active:text-ink";

function Arrow({className}: {className: string}) {
  return (
    <svg aria-hidden="true" className={`shrink-0 text-teal ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12H21M14 5L21 12L14 19" />
    </svg>
  );
}

export function HomeOffers({offers, industries}: {
  offers: HomepageData["offerCards"];
  industries: HomepageData["industryCards"];
}) {
  const services = cards.flatMap(({slug, description}) => {
    const title = offers?.find((item) => item.slug === slug)?.title;
    return title ? [{slug, title, description}] : [];
  });
  const sectors = industries?.filter(({slug, title}) => slug && title);

  return (
    <section id="services" aria-labelledby="home-offers-title" className="@container bg-canvas text-ink wrap-anywhere [&_a]:scroll-my-36! @max-[20rem]:[&_a]:[scroll-margin-block:4.25rem_10px]! [@media(max-height:479px)]:[&_a]:[scroll-margin-block:4.25rem_10px]!">
      <div className="mx-auto max-w-[1264px] px-[16px] pt-[30px] pb-[24px] @min-[22.5rem]:px-[20px] @min-[40rem]:px-[32px] @min-[40rem]:pt-10 @min-[40rem]:pb-[30px]
        @min-[60rem]:pt-[clamp(44px,4.5cqw,64px)] @min-[60rem]:pb-10 @min-[60rem]:[@media(max-height:800px)]:pt-[34px]!">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 @min-[40rem]:mb-[22px] @min-[40rem]:gap-x-4 @min-[60rem]:mb-7 @min-[60rem]:[@media(max-height:800px)]:mb-[18px]!">
          <h2 id="home-offers-title" className="font-display text-3xl leading-[1.2] tracking-[-.045em] @min-[40rem]:text-[clamp(2.25rem,4cqw,3rem)] @min-[40rem]:leading-[1.1]">
            Services
          </h2>
          <Link href="/services#compare-services" className={`${secondaryLink} gap-1.5 text-sm leading-normal @min-[40rem]:gap-[9px] @min-[40rem]:text-[.9375rem]`}>
            Compare services
            <Arrow className="hidden w-4 @min-[22.5rem]:block @min-[40rem]:w-[18px]" />
          </Link>
        </div>

        {services.length ? (
          <ul role="list" className="grid grid-cols-1 gap-2.5 @min-[40rem]:gap-3 @min-[60rem]:grid-cols-3 @min-[60rem]:gap-4 @min-[72.01rem]:gap-[22px]">
            {services.map(({slug, title, description}) => (
              <li key={slug}>
                <Link href={`/services/${slug}`} aria-labelledby={`home-${slug}-title`} aria-describedby={`home-${slug}-description`}
                  className="group/service grid h-full grid-cols-[1fr_auto] grid-rows-[auto_auto] items-center gap-y-[6px] rounded-[10px] border border-[#c4cfdb] bg-[linear-gradient(105deg,#fff_40%,#f1f7fc)] p-[14px]
                    @min-[22.5rem]:grid-cols-[minmax(0,1fr)_86px] @min-[22.5rem]:gap-x-1.5 @min-[22.5rem]:p-[16px]
                    @min-[40rem]:grid-cols-[146px_1fr_auto] @min-[40rem]:gap-x-[18px] @min-[40rem]:gap-y-1 @min-[40rem]:rounded-[14px] @min-[40rem]:bg-[linear-gradient(100deg,#f3f8fc,white_50%)] @min-[40rem]:p-[14px_20px_14px_12px]
                    @min-[60rem]:grid-cols-[1fr_auto] @min-[60rem]:grid-rows-[auto_1fr_auto] @min-[60rem]:items-start @min-[60rem]:gap-x-1.5 @min-[60rem]:gap-y-0 @min-[60rem]:bg-[linear-gradient(180deg,#fff_35%,#f3f8fc)] @min-[60rem]:p-[20px_16px_10px]
                    @min-[72.01rem]:gap-x-2.5 @min-[72.01rem]:p-[24px_24px_12px]
                    relative isolate before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-white before:opacity-0
                    motion-safe:transition-colors motion-safe:duration-200 motion-safe:before:transition-opacity motion-safe:before:duration-200
                    hover:border-teal hover:before:opacity-100 hover:text-indigo focus-visible:border-teal focus-visible:before:opacity-100 focus-visible:text-indigo active:before:bg-[#e8f1fa] active:before:opacity-100">
                  <h3 id={`home-${slug}-title`} className="mr-[26px] self-end font-display text-lg leading-tight font-[750]! tracking-[-.025em] underline decoration-transparent decoration-[1.5px] underline-offset-[.17em] [grid-area:1/1/2/3] motion-safe:transition-colors motion-safe:duration-200 group-hover/service:decoration-indigo group-focus-visible/service:decoration-indigo
                    @min-[40rem]:mr-0 @min-[40rem]:text-[clamp(1.25rem,1.78cqw,1.5rem)] @min-[40rem]:tracking-[-.035em] @min-[40rem]:[grid-area:1/2]
                    @min-[60rem]:self-start @min-[60rem]:text-[1.1875rem] @min-[60rem]:[grid-area:1/1] @min-[72.01rem]:text-[clamp(1.25rem,1.78cqw,1.5rem)]">
                    {title}
                  </h3>
                  <Arrow className={`w-[19px] justify-self-end [grid-area:1/2] @min-[40rem]:w-[22px] @min-[40rem]:[grid-area:1/3/3/4] @min-[60rem]:mt-[.26em] @min-[60rem]:w-[18px] @min-[60rem]:[grid-area:1/2] @min-[72.01rem]:w-[22px]
                    ${serviceMotion} motion-safe:pointer-fine:group-hover/service:translate-x-[3px]`} />
                  <p id={`home-${slug}-description`} className="self-start leading-normal text-pretty text-[#344252] [grid-area:2/1/3/-1] @min-[22.5rem]:[grid-area:2/1] @min-[40rem]:[grid-area:2/2] @min-[60rem]:mt-2.5 @min-[60rem]:max-w-[40ch] @min-[60rem]:[grid-area:2/1/3/-1]">
                    {description}
                  </p>
                  <ServiceArtwork slug={slug} />
                </Link>
              </li>
            ))}
          </ul>
        ) : <Link className={secondaryLink} href="/services">View services</Link>}

        {sectors?.length ? (
          <div id="industry-panel" className="mt-5 flex flex-wrap items-center gap-x-3 border-t border-[#bcc5cd] pt-4 @min-[22.5rem]:gap-x-4 @min-[40rem]:mt-[22px] @min-[40rem]:gap-x-[26px] @min-[40rem]:pt-2.5 @min-[60rem]:mt-7 @min-[60rem]:pt-3.5">
            <strong className="w-full text-xs leading-normal tracking-[.11em] text-[#344252] uppercase @min-[40rem]:w-auto">Industries</strong>
            {sectors.map(({slug, title}) => (
              <Link key={slug} id={slug === "accounting-advisory" ? "industry-tab-accounting" : slug === "restaurant-qsr" ? "industry-tab-hospitality" : undefined}
                href={`/industries/${slug}`} className={`${secondaryLink} text-sm leading-normal`}>
                {title}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
