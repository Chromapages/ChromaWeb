import Link from "next/link";

export default function MissingGuide() {
  return (
    <main id="main-content" tabIndex={-1} className="bg-ink text-canvas">
      <div className="mx-auto max-w-main px-5 py-12 sm:px-10 sm:py-24">
        <p className="text-sm font-semibold text-teal-300">Insights / 404</p>
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-6xl">We couldn’t find this guide.</h1>
        <p className="mt-5 max-w-prose">The link may be out of date. Browse the library to find another guide.</p>
        <div className="mt-7 flex flex-wrap items-center gap-5">
          <Link href="/insights" className="inline-flex min-h-12 items-center rounded-lg bg-teal px-5 font-semibold text-white hover:bg-indigo focus-visible:outline-white!">Browse Insights</Link>
          <Link href="/" className="inline-flex min-h-12 items-center font-semibold underline underline-offset-4 focus-visible:outline-white!">Home</Link>
        </div>
      </div>
    </main>
  );
}
