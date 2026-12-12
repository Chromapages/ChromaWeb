import {z} from "zod";

import {absoluteUrl} from "@/lib/seo";
import {retiredOfferTargets} from "@/lib/service-offers";
import {getSitemapContent} from "@/sanity/lib/siteSeo";

const section = z.array(z.object({slug: z.string().nullable(), _updatedAt: z.iso.datetime().nullish()}));
const inventory = z.object({offers: section, industries: section, insights: section, caseStudies: section});

function entry(path: string, updatedAt?: string | null) {
  const modified = updatedAt ? `<lastmod>${updatedAt}</lastmod>` : "";
  return `<url><loc>${absoluteUrl(path)}</loc>${modified}</url>`;
}

function entries(items: z.infer<typeof section>, prefix: string) {
  const seen = new Set<string>();
  return items.flatMap(({slug, _updatedAt}) => {
    if (!slug?.trim() || seen.has(slug) || slug === "placeholder" || slug === "." || slug === "..") return [];
    seen.add(slug);
    if (prefix === "/services" && Object.hasOwn(retiredOfferTargets, slug)) return [];
    return [entry(`${prefix}/${encodeURIComponent(slug)}`, _updatedAt)];
  });
}

export async function GET() {
  const content = await getSitemapContent();
  const result = inventory.safeParse(content.data);
  if (content.status !== "connected" || !result.success) {
    return new Response("Sitemap temporarily unavailable.", {status: 503, headers: {"Cache-Control": "no-store", "Retry-After": "60"}});
  }

  const {offers, industries, insights, caseStudies} = result.data;
  const articles = entries(insights, "/insights");
  const work = entries(caseStudies, "/work");
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...["/", "/services", "/process", "/contact"].map((path) => entry(path)),
    ...entries(offers, "/services"),
    ...entries(industries, "/industries"),
    ...(articles.length ? [entry("/insights"), ...articles] : []),
    ...(work.length ? [entry("/work"), ...work] : []),
    "</urlset>",
  ].join("\n");
  return new Response(xml, {
    headers: {"Content-Type": "application/xml", "Cache-Control": "public, max-age=0, must-revalidate"},
  });
}
