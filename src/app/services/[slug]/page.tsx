import {notFound} from "next/navigation";
import type {Metadata} from "next";

import {OfferPage} from "@/components/offer/OfferPage";
import {buildMetadata} from "@/lib/seo";
import {getServiceHint} from "@/lib/service-offers";
import {getOffer} from "@/sanity/lib/offer";

export function generateStaticParams() {
  // Generate published offers on request so new Sanity offers need no redeploy.
  return [];
}

export async function generateMetadata({params}: {params: Promise<{slug: string}>}): Promise<Metadata> {
  const {slug} = await params;
  const offer = await getOffer(slug);

  return buildMetadata({title: offer.data?.title ?? "Service", description: offer.data?.summary, path: `/services/${slug}`, seo: offer.data?.seo, robots: offer.data ? undefined : {index: false, follow: true}});
}

export default async function ServicePage({params}: {params: Promise<{slug: string}>}) {
  const {slug} = await params;
  const offer = await getOffer(slug);

  if (!offer.data) notFound();

  const serviceHint = getServiceHint(slug);
  const {cta} = offer.data;
  const data = serviceHint && cta?.href === "/contact"
    ? {...offer.data, cta: {...cta, href: `/contact?service=${serviceHint}`}}
    : offer.data;

  return <OfferPage data={data} fallbackTitle="Service" />;
}
