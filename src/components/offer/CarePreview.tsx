import {getProofClassificationLabel} from "@/lib/proofClassification";

// Editorial review only. Approved wording belongs in Sanity before public release.
export function CarePreview() {
  if (process.env.NODE_ENV !== "development" || process.env.CHROMA_TASK_PREVIEW !== "1") return null;
  return (
    <section aria-labelledby="care-review" className="bg-paper">
      <div className="mx-auto max-w-main px-6 py-14 lg:px-10">
        <p className="text-xs font-bold tracking-widest text-teal uppercase">Private draft · Terms pending review</p>
        <h2 id="care-review" className="mt-4 font-display text-3xl font-bold">What needs attention, and how often?</h2>
        <dl className="mt-8 grid gap-6 border-t border-ink/20 pt-6 leading-7 md:grid-cols-3">
          <div>
            <dt className="font-bold">Initial review</dt>
            <dd>Choose one customer task. Confirm the platform, permissions and safe access first. Review a prioritized list of risks, who owns each one and how to check the fix.</dd>
          </div>
          <div>
            <dt className="font-bold">Ongoing checks</dt>
            <dd>Agree which tasks need a repeat check and how often. Complexity, the number of tasks, frequency and coverage shape the quote. A one-time fix may be enough.</dd>
          </div>
          <div>
            <dt className="font-bold">Separate repairs</dt>
            <dd>Identify exclusions and who can approve extra work before it starts. Confirm review fees, support hours, urgent escalation, cancellation and access handoff in writing. Acknowledging a problem and resolving it are separate milestones.</dd>
          </div>
        </dl>
        <article className="mt-8 max-w-3xl border-l-4 border-teal pl-5 leading-7" data-proof-classification="internal-prototype">
          <p className="text-sm font-semibold text-teal">{getProofClassificationLabel("internal-prototype")} · Internal example, no client engagement</p>
          <h3 className="mt-2 font-display text-xl font-bold">Did the request reach the right inbox?</h3>
          <p className="mt-3">The December 2026 ChromaPages review found one staff record matching a fictional Care inquiry by label. The original reference was unavailable, so an exact match and a human reply remain unverified.</p>
          <p className="mt-3">The inbox owner’s next check is to match a permitted test receipt to one correctly categorized request and record the first human reply separately.</p>
        </article>
      </div>
    </section>
  );
}
