import {renderToStaticMarkup} from "react-dom/server";
import {expect, it} from "vitest";
import {buildArticleSchema, buildServiceSchema, JsonLd} from "./JsonLd";
import {buildMetadata} from "@/lib/seo";

it("uses the published byline and date or leaves out Article markup", () => {
  const item = {title: "Checklist", url: "https://chromapages.com/insights/checklist", datePublished: "2026-12-12", authorName: "ChromaPages Studio"};
  expect(buildArticleSchema({...item, datePublished: undefined})).toBeNull();
  expect(buildArticleSchema({...item, authorName: " "})).toBeNull();
  expect(buildArticleSchema({...item, datePublished: "invalid"})).toBeNull();
  expect(buildArticleSchema(item)).toMatchObject({author: {"@type": "Organization"}, datePublished: item.datePublished});
  expect(buildArticleSchema({...item, authorName: "Example Author"})?.author["@type"]).toBe("Person");
});

it("renders public service text without allowing markup or pricing into the document", () => {
  const data = buildServiceSchema({name: "Care", description: "</script><p>example</p>", url: "https://chromapages.com/services/website-app-care"});
  const html = renderToStaticMarkup(<JsonLd data={data} />);
  expect(html).not.toContain("<p>");
  expect(data).not.toHaveProperty("offers");
  expect(JSON.parse(html.slice(html.indexOf(">") + 1, html.lastIndexOf("<")))).toEqual(data);
});

it("trims blank fields and ignores canonical overrides from another origin", () => {
  const meta = buildMetadata({path: "/services", title: "Services", seo: {metaTitle: " ", canonicalUrl: "https://chromapages.com:444/contact"}});
  expect(meta.title).toBe("Services");
  expect(meta.alternates?.canonical).toBe("https://chromapages.com/services");
});
