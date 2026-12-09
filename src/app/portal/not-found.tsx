import Link from "next/link";

export default function PortalNotFound() {
  return (
    <section className="grid gap-3">
      <h1 className="font-display text-2xl font-semibold">This page isn’t available</h1>
      <p>The link may be out of date, or your email may not have access.</p>
      <Link className="min-h-11 content-center justify-self-start font-semibold underline underline-offset-4" href="/portal">Go to your projects</Link>
    </section>
  );
}
