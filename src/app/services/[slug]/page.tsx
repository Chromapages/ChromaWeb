import {notFound} from "next/navigation";
import type {Metadata} from "next";

import {PublicPageUnavailable} from "@/components/content/PagePrimitives";
import {OfferPage} from "@/components/offer/OfferPage";
import {buildServiceSchema, JsonLd} from "@/components/seo/JsonLd";
import {absoluteUrl, buildMetadata} from "@/lib/seo";
import {getServiceHint} from "@/lib/service-offers";
import {getOffer} from "@/sanity/lib/offer";

export function generateStaticParams() {
  // Generate published offers on request so new Sanity offers need no redeploy.
  return [];
}

export async function generateMetadata({params}: {params: Promise<{slug: string}>}): Promise<Metadata> {
  const {slug} = await params;
  const offer = await getOffer(slug);

  return buildMetadata({title: offer.data?.title ?? "Service", description: offer.data?.summary, path: `/services/${slug}`, seo: offer.data?.seo, robots: offer.status === "empty" ? {index: false, follow: true} : undefined});
}

export default async function ServicePage({params}: {params: Promise<{slug: string}>}) {
  const {slug} = await params;
  const offer = await getOffer(slug);

  if (offer.status === "empty") notFound();
  if (!offer.data) return <PublicPageUnavailable />;

  const serviceHint = getServiceHint(slug);
  const {cta} = offer.data;
  const data = serviceHint && cta?.href === "/contact"
    ? {...offer.data, cta: {...cta, href: `/contact?service=${serviceHint}`}}
    : offer.data;

  const service = data.title && data.summary ? buildServiceSchema({
    name: data.title,
    description: data.summary,
    url: absoluteUrl(`/services/${encodeURIComponent(slug)}`),
  }) : null;
  return <>{service && <JsonLd data={service} />}<OfferPage data={data} fallbackTitle="Service" /></>;
}
