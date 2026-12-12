import type {Metadata} from "next";
import {notFound} from "next/navigation";

import {IndustryPage, type IndustryPageData} from "@/components/content/IndustryPage";
import {PublicPageUnavailable} from "@/components/content/PagePrimitives";
import {buildMetadata} from "@/lib/seo";
import {getServiceHint, serviceOffers} from "@/lib/service-offers";
import {getIndustryPage, getIndustrySlugs} from "@/sanity/lib/contentPages";

export async function generateStaticParams() {
  const industries = await getIndustrySlugs();
  return industries.data?.flatMap(({slug}) => slug ? [{slug}] : []) ?? [];
}

export async function generateMetadata({params}: {params: Promise<{slug: string}>}): Promise<Metadata> {
  const {slug} = await params;
  const industry = await getIndustryPage(slug);
  const data = industry.data;

  return buildMetadata({title: data?.title ?? "Industry", description: data?.positioning, path: `/industries/${slug}`, seo: data?.seo});
}

export default async function IndustryRoute({params}: {params: Promise<{slug: string}>}) {
  const {slug} = await params;
  const industry = await getIndustryPage(slug);
  const data = industry.data;

  if (!data && industry.status === "empty") notFound();
  if (!data) return <PublicPageUnavailable />;
  const services = serviceOffers.flatMap<NonNullable<IndustryPageData["services"]>[number]>((offer) => {
    const exact = data.services?.find((service) => service?.slug === offer.slug);
    if (exact) return [exact];

    // Existing references to replaced offers keep a relevant link without advertising the retired offer.
    return data.services?.some((service) => getServiceHint(service?.slug ?? undefined) === offer.slug)
      ? [offer]
      : [];
  });

  return <IndustryPage data={{...data, services}} />;
}
