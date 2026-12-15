import {describe, expect, it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";

import {WorkIndex} from "./WorkIndex";

describe("WorkIndex", () => {
  it("shows a named, accessible lead image and links the project to its story", () => {
    const markup = renderToStaticMarkup(<WorkIndex status="connected" caseStudies={[{
      slug: "studio", title: "The shoot", projectIdentity: "Studio", classification: "owned-brand",
      image: {url: "https://cdn.sanity.io/images/test/production/studio.webp", alt: "Studio homepage", mediaRole: "interface-crop", storytellingJob: "Compare photos.", narrativeAnchor: "scope"},
    }]} />);
    expect(markup).toContain('alt="Studio homepage"');
    expect(markup).toContain('href="/work/studio"');
    expect(markup).toContain("Studio");
  });

  it("renders a factual empty state without placeholders, CMS details, or faux project cards", () => {
    const markup = renderToStaticMarkup(<WorkIndex caseStudies={[]} status="connected" />);

    expect(markup).toContain("Evidence is being prepared carefully.");
    expect(markup).toContain("There are no case studies to share right now.");
    expect(markup).not.toContain("placeholder");
    expect(markup).not.toContain("Sanity");
    expect(markup).not.toContain("Case-study queue");
    expect(markup).not.toContain("Case study title");
  });

  it("does not expose an unavailable CMS state", () => {
    const markup = renderToStaticMarkup(<WorkIndex caseStudies={null} status="unavailable" />);

    expect(markup).toContain("Evidence is temporarily unavailable.");
    expect(markup).not.toContain("Sanity");
    expect(markup).not.toContain("unavailable CMS");
  });

  it("keeps classifications visible and provides one descriptive link per project", () => {
    const markup = renderToStaticMarkup(<WorkIndex status="connected" caseStudies={[
      {title: "A better search", slug: "library", projectIdentity: "Library", classification: "concept-study", role: "Research"},
      {title: "Unknown", slug: "hidden", classification: "invalid"},
    ]} />);
    expect(markup).toContain("Concept work");
    expect(markup).toContain("Research");
    expect(markup).not.toContain("/work/hidden");
    expect(markup.match(/href="\/work\/library"/g)).toHaveLength(1);
    expect(markup).toContain('aria-label="Project details for Library · A better search"');
    expect(markup).toContain('data-analytics-event="case_study_open"');
  });

  it.each([1, 2, 3, 4, 5])("balances the last row for %i supporting projects", (count) => {
    const studies = Array.from({length: count}, (_, i) => ({slug: "item-" + i, title: "Example " + i, classification: "owned-brand"}));
    const markup = renderToStaticMarkup(<WorkIndex caseStudies={[...studies,
      {slug: "first", title: "Lead", classification: "owned-brand", workIndexFeatured: true},
    ]} status="connected" />);
    expect(markup.indexOf("/work/first")).toBeLessThan(markup.indexOf("/work/item-0"));
    expect(markup.match(/<article class="lg:col-span-2"/g)).toHaveLength(1 + count % 2);
    expect(markup.match(/<article /g)).toHaveLength(count + 1);
  });
});
