import type {Metadata} from "next";
import {PublicPageUnavailable} from "@/components/content/PagePrimitives";

import {InsightsIndex} from "@/components/content/InsightPages";
import {buildMetadata} from "@/lib/seo";
import {getInsights, getInsightsPage} from "@/sanity/lib/contentPages";

export async function generateMetadata(): Promise<Metadata> {
  const [page, insights] = await Promise.all([getInsightsPage(), getInsights()]);
  return buildMetadata({
    title: page.data?.title ?? "Insights",
    description: page.data?.introduction,
    path: "/insights",
    seo: page.data?.seo,
    robots: insights.status === "empty" || insights.data?.length === 0 ? {index: false, follow: true} : undefined,
  });
}

export default async function InsightsRoute({searchParams}: {searchParams: Promise<{format?: string; topic?: string; sort?: string}>}) {
  const [page, insights] = await Promise.all([getInsightsPage(), getInsights()]);
  if (insights.status === "unavailable" || insights.status === "unconfigured") return <PublicPageUnavailable />;
  return <InsightsIndex filters={await searchParams} insights={insights.data} page={page.data} />;
}
