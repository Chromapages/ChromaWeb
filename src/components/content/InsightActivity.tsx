import type {InsightTools} from "@/lib/insight-formats";
import {InsightChecklist} from "./InsightChecklist";

export function InsightActivity({data}: {data: InsightTools}) {
  const {format, toolHeading, choices, steps, checks} = data;
  const workflow = format === "workflow";
  const headingStyle = "mt-10 mb-5 font-display text-3xl tracking-[-.04em]";
  if (format === "comparison" && choices?.length) return (
    <section>
      <h2 className={headingStyle}>{toolHeading || "Compare your options"}</h2>
      <div className="divide-y divide-indigo/20 rounded-xl bg-white px-5">
        {choices.map((choice) => (
          <section key={choice._key} className="py-5">
            <h3 className="font-display text-xl text-indigo">{choice.title}</h3>
            <dl className="mt-3 grid gap-4 leading-7 sm:grid-cols-2">
              <div><dt className="font-semibold">When it fits</dt><dd>{choice.fit}</dd></div>
              <div><dt className="font-semibold">What to check</dt><dd>{choice.tradeoff}</dd></div>
            </dl>
          </section>
        ))}
      </div>
    </section>
  );
  if (format === "checklist" && checks?.length) return <InsightChecklist items={checks} heading={toolHeading || "Checklist"} />;
  if (!(workflow || format === "guide") || !steps?.length) return null;
  return (
    <section>
      <h2 className={headingStyle}>{toolHeading || (workflow ? "How it works" : "Step by step")}</h2>
      {workflow && <nav aria-label="Workflow steps" className="mb-8 rounded-xl bg-ink p-5 text-white">
        <p className="mb-3 text-sm font-semibold">Example workflow · Jump to a step</p>
        <ol className="grid gap-3 sm:grid-cols-2">
          {steps.map((step, i) => (
            <li key={step._key} className="flex min-w-0 items-center gap-2">
              <span aria-hidden="true" className="w-4 shrink-0">{i > 0 ? "↳" : "●"}</span>
              <a href={`#step-${i+1}`} className="inline-flex min-h-11 flex-1 items-center rounded-lg bg-white px-3 text-sm font-semibold text-indigo underline-offset-4 hover:underline focus-visible:outline-white!">
                {i+1}. {step.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>}
      <ol className="ml-5 border-l border-indigo/40">
        {steps.map((step, i) => (
          <li id={`step-${i+1}`} tabIndex={-1} className="relative scroll-mt-28 pb-7 pl-8" key={step._key}>
            <span aria-hidden="true" className="absolute -left-5 grid size-10 place-items-center rounded-full bg-indigo font-bold text-white">{i+1}</span>
            {workflow && step.owner && <p className="text-sm font-semibold text-teal">{step.owner}</p>}
            <h3 className="font-display text-xl tracking-tight">{step.title}</h3>
            <p className="mt-2 leading-7">{step.detail}</p>
            {workflow && step.exception && <p className="mt-3 border-l-2 border-teal bg-white p-4 leading-7"><strong>If this fails</strong> · {step.exception}</p>}
          </li>
        ))}
      </ol>
      {workflow && !!checks?.length && <InsightChecklist items={checks} heading="Verify the handoff" />}
    </section>
  );
}
