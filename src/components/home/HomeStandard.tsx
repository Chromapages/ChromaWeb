import Image from "next/image";

type HomeStandardData = {
  eyebrow?: string | null;
  body?: string | null;
};

const standards = [
  {
    title: "Look Premium",
    note: "The concept gives the project image room and uses one clear headline, so visitors can see where to start.",
  },
  {
    title: "Convert Clearly",
    note: "The preview points to the portfolio. We check that visitors can find the inquiry form from there and know what happens after they submit.",
  },
  {
    title: "Load Fast",
    note: "We size project images for mobile and check the page on a slower connection so visitors can get to the work quickly.",
  },
  {
    title: "Launch Clean",
    note: "We test links, keyboard navigation, and the inquiry form before sign-off so visitors can use the site from day one.",
  },
  {
    title: "Keep Improving",
    note: "After launch, we review which project pages lead to inquiries to decide what to improve next.",
  },
];

export function HomeStandard({section}: {section?: HomeStandardData | null}) {
  return (
    <section aria-labelledby="home-standards-heading" className="border-t border-ink/10 bg-canvas py-14 text-ink sm:py-20 lg:py-24">
      <div className="mx-auto w-full max-w-main px-5 sm:px-6 lg:px-10">
        <header className="max-w-4xl">
          <p className="flex items-center gap-3 text-xs font-semibold tracking-widest text-indigo uppercase">
            <span aria-hidden="true" className="h-px w-6 shrink-0 bg-indigo/70" />
            {section?.eyebrow?.trim() || "Our standards"}
          </p>
          <h2 id="home-standards-heading" className="mt-3 font-display text-3xl leading-tight tracking-tight text-balance sm:text-4xl lg:text-5xl">
            One project, five standards.
          </h2>
          <p className="mt-4 max-w-[75ch] text-base leading-relaxed text-ink/75 text-pretty sm:text-lg">
            {section?.body?.trim() || "Follow an illustrative architecture studio project from homepage concept to post-launch review."}
          </p>
        </header>

        <div className="mt-8 grid items-start gap-9 sm:mt-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-8 xl:gap-10">
          <article aria-labelledby="home-standards-project" className="min-w-0 rounded-xl border border-ink/15 bg-white/65 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold tracking-widest text-indigo uppercase">The project</p>
              <p className="rounded-sm bg-indigo/10 px-2 py-1 text-xs font-semibold text-indigo">Illustrative project</p>
            </div>
            <h3 id="home-standards-project" className="mt-2 font-display text-2xl leading-tight tracking-tight text-balance sm:text-3xl">
              Form / Field Studio
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink/75 sm:text-base">
              Portfolio and inquiry website concept for a residential architecture practice.
            </p>

            <figure className="mt-5 border-t border-ink/10 pt-5">
              <Image
                alt="Homepage mockup with the headline “Spaces made for living,” an illustration of a desert home, and a “View projects” button."
                className="h-auto w-full rounded-lg border border-ink/10"
                height={183}
                loading="lazy"
                src="/images/form-field-homepage.webp"
                unoptimized
                width={361}
              />
              <figcaption className="mt-3 text-sm leading-relaxed text-ink/75">
                Homepage concept: a clear headline and one prominent route into the portfolio.
              </figcaption>
            </figure>

            <div className="mt-5 border-t border-ink/10 pt-4">
              <p className="text-xs font-semibold tracking-widest text-indigo uppercase">Project goal</p>
              <p className="mt-2 text-sm leading-relaxed text-ink sm:text-base">
                Help visitors explore the portfolio and find a clear route to an inquiry.
              </p>
            </div>
          </article>

          <div className="min-w-0 lg:pt-2">
            <h3 className="text-xs font-semibold tracking-widest text-indigo uppercase">The five standards</h3>
            <ol role="list" className="mt-5">
              {standards.map(({title, note}, index) => (
                <li
                  key={title}
                  className="group relative pb-4 pl-10 not-last:before:absolute not-last:before:top-7 not-last:before:bottom-0 not-last:before:left-3.5 not-last:before:w-px not-last:before:bg-indigo/20 last:pb-0 sm:pl-12"
                >
                  <span aria-hidden="true" className="absolute top-0 left-0 flex size-7 items-center justify-center rounded-full bg-indigo/10 text-xs font-semibold text-indigo tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="border-b border-ink/10 pb-4 group-last:border-0 group-last:pb-0">
                    <h4 className="font-display text-lg font-bold leading-snug tracking-tight">{title}</h4>
                    <p className="mt-1.5 max-w-[58ch] text-sm leading-relaxed text-ink/75 sm:text-base">{note}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
