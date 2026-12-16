import type {Metadata} from "next";

import {Homepage} from "@/components/home/Homepage";
import {buildMetadata} from "@/lib/seo";
import {getCaseStudy} from "@/sanity/lib/caseStudy";
import {getHomepage} from "@/sanity/lib/homePage";

export async function generateMetadata(): Promise<Metadata> {
  const {data, status} = await getHomepage();

  return buildMetadata({title: data?.title ?? "Chromapages", description: data?.hero?.body, path: "/", seo: data?.seo, robots: status === "empty" ? {index: false, follow: true} : undefined});
}

export default async function HomePage() {
  const [{data}, project] = await Promise.all([getHomepage(), getCaseStudy("union-national-tax")]);

  return <Homepage data={data} project={project.data} />;
}
