import Link from "next/link";
import {getOffers} from "@/sanity/lib/offer";
import {serviceOffers, type ServiceSlug} from "@/lib/service-offers";

const tasks: Record<ServiceSlug, string> = {
  "website-app-care": "Maintain my website or app",
  "business-website-builds": "Build or replace my website",
  "local-ai-setup-care": "Help staff find approved procedures",
};

export async function TaskRoutes() {
  if (process.env.NODE_ENV !== "development" || process.env.CHROMA_TASK_PREVIEW !== "1") return null;
  const {data} = await getOffers();
  const choices = serviceOffers.flatMap(({slug, title}) => {
    const first = data?.find((offer) => offer.slug === slug)?.deliverables?.[0]?.trim();
    return first ? [{slug, title, first}] : [];
  });
  if (choices.length !== serviceOffers.length) return null;

  return (
    <nav aria-label="Choose a task" className="mt-6 max-w-xl">
      <ul className="divide-y divide-canvas/25 border-y border-canvas/25">
        {choices.map(({slug, title, first}) => (
          <li key={slug}>
            <Link href={`/services/${slug}`} className="group block py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300">
              <span className="block font-display font-bold text-canvas group-hover:underline">{tasks[slug]} <span aria-hidden="true">→</span></span>
              <span className="block text-sm leading-6 text-canvas/85">{title} · {first}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/services#compare-services" className="inline-flex min-h-11 items-center text-sm font-semibold text-canvas underline underline-offset-4 focus-visible:outline-2">Compare services</Link>
    </nav>
  );
}
