import type {MetadataRoute} from "next";

import {absoluteUrl} from "@/lib/seo";
import {getSitemapContent, type SitemapContent} from "@/sanity/lib/siteSeo";

const fixedPaths = [
  "/",
  "/services",
  "/services/signature-website",
  "/services/landing-page-sprint",
  "/services/digital-product-build",
  "/services/growth-partnership",
  "/services/digital-elevation-audit",
  "/process",
  "/contact",
];

function dynamicEntries(items: SitemapContent[keyof SitemapContent], prefix: string): MetadataRoute.Sitemap {
  return items?.flatMap((item) => {
    if (!item.slug || item.slug === "placeholder") return [];
    return [{url: absoluteUrl(`${prefix}/${item.slug}`), lastModified: item._updatedAt || undefined}];
  }) ?? [];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const content = await getSitemapContent();
  const insights = dynamicEntries(content.data?.insights, "/insights");
  const work = dynamicEntries(content.data?.caseStudies, "/work");

  return [
    ...fixedPaths.map((path) => ({url: absoluteUrl(path)})),
    ...dynamicEntries(content.data?.industries, "/industries"),
    ...(insights.length ? [{url: absoluteUrl("/insights")}, ...insights] : []),
    ...(work.length ? [{url: absoluteUrl("/work")}, ...work] : []),
  ];
}
