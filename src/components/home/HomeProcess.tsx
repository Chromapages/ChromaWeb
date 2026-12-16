import Link from "next/link";

const steps = ["Define the goal", "Review the design", "Check the site", "Launch and hand over"];

export function HomeProcess() {
  return (
    <section id="home-standards-heading" className="bg-canvas text-ink">
      <div className="mx-auto max-w-main px-5 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
        <h2 className="font-display text-3xl tracking-tight sm:text-4xl lg:text-5xl">How we work</h2>
        <p className="mt-4 text-pretty text-ink/80 sm:text-lg">One team takes your project from the first conversation through launch.</p>
        <ol className="mt-7 grid md:grid-cols-4 md:gap-5 lg:mt-10">
          {steps.map((step, index) => (
            <li key={step} className="flex items-baseline gap-4 border-t border-ink/20 py-4 font-display text-lg leading-tight font-bold tracking-tight md:block lg:text-xl">
              <span aria-hidden="true" className="block text-sm font-bold tracking-wide text-teal tabular-nums md:mb-4">0{index + 1}</span>
              {step}
            </li>
          ))}
        </ol>
        <Link href="/process" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-teal underline-offset-4 hover:text-indigo hover:underline md:mt-6">
          See the full process <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
