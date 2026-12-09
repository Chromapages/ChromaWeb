"use client";

export default function PortalError({reset}: {reset: () => void}) {
  return (
    <section className="grid gap-3">
      <h1 className="font-display text-2xl font-semibold">We couldn’t load your workspace</h1>
      <p>Try again in a moment. If this keeps happening, <a className="underline" href="mailto:support@chromapages.com">email support</a>.</p>
      <button className="min-h-11 justify-self-start rounded-lg bg-teal px-4 py-2 font-semibold text-white hover:bg-indigo" onClick={reset} type="button">Try again</button>
    </section>
  );
}
