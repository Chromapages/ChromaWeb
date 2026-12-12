import type {Metadata} from "next";
import {PublicPageUnavailable} from "@/components/content/PagePrimitives";

import {WorkIndex} from "@/components/work/WorkIndex";
import {buildMetadata} from "@/lib/seo";
import {getWorkIndex} from "@/sanity/lib/caseStudy";
import {getSiteSeo} from "@/sanity/lib/siteSeo";

export async function generateMetadata(): Promise<Metadata> {
  const [site, work] = await Promise.all([getSiteSeo(), getWorkIndex()]);

  return buildMetadata({
    title: site.data?.pageTitles?.work ?? "Evidence Index | Chromapages",
    description: "Classified case studies with project context and evidence limitations.",
    path: "/work",
    robots: work.status === "empty" || work.data?.length === 0 ? {index: false, follow: true} : undefined,
  });
}

export default async function WorkPage() {
  const work = await getWorkIndex();

  if (work.status === "unavailable" || work.status === "unconfigured") return <PublicPageUnavailable />;
  return <WorkIndex caseStudies={work.data} status={work.status} />;
}
