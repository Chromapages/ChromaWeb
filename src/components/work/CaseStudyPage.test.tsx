import {describe, expect, it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";

import {CaseStudyPage} from "./CaseStudyPage";

describe("CaseStudyPage", () => {
  it("shows a full-size link for narrative media once and skips unclassified images", () => {
    const image = {url: "https://cdn.sanity.io/images/test/production/detail.webp", alt: "Session options", mediaRole: "interface-crop", storytellingJob: "Choose a session."};
    const markup = renderToStaticMarkup(<CaseStudyPage caseStudy={{
      title: "A clear choice", projectIdentity: "Studio", classification: "owned-brand", scope: "A session chooser.",
      images: [{...image, narrativeAnchor: "scope"}, {...image, alt: "Unplaced image"}],
    }} />);
    expect(markup.match(/alt="Session options"/g)).toHaveLength(1);
    expect(markup).toContain('href="https://cdn.sanity.io/images/test/production/detail.webp"');
    expect(markup).not.toContain("Unplaced image");
    expect(markup).toContain("Owned-brand work");
  });

  it("renders ordered proof before imagery so craft cannot lead the case study", () => {
    const markup = renderToStaticMarkup(<CaseStudyPage caseStudy={{
      title: "Approved case study",
      classification: "owned-brand",
      projectIdentity: "Chromapages-owned project",
      description: "A public-safe project summary.",
      proofSignals: [{
        type: "technical-proof",
        statement: "The launch met the documented technical release criteria.",
        sourceContext: "Approved launch review.",
        timeframe: "Launch review window.",
        measurementContext: "Documented technical acceptance checks.",
        limitations: "No commercial outcome is claimed.",
      }],
      images: [{
        url: "https://example.com/approved-image.jpg",
        alt: "Approved project artifact",
        mediaRole: "interface-crop",
        storytellingJob: "Shows the approved interface structure delivered for the engagement.",
        proofSignalType: "technical-proof",
      }],
    }} />);

    expect(markup).toContain("What we delivered");
    expect(markup).toContain("Supporting notes");
    expect(markup).toContain("Review period");
    expect(markup).toContain("How we checked");
    expect(markup.indexOf("What we delivered")).toBeLessThan(markup.indexOf("approved-image.jpg"));
  });

  it("renders the approved editorial chapters in order and falls back safely for Next Stage", () => {
    const markup = renderToStaticMarkup(<CaseStudyPage caseStudy={{
      title: "Approved case study",
      classification: "owned-brand",
      projectIdentity: "Chromapages-owned project",
      role: "Strategy, design, and engineering partner.",
      description: "A public-safe project summary.",
      scope: "The approved project scope.",
      challenge: "The approved project challenge.",
      strategy: "The approved project strategy.",
      build: "The approved build account.",
      launch: "The approved launch account.",
      proofSignals: [{
        type: "process-proof",
        statement: "The release followed its documented QA protocol.",
        sourceContext: "Approved delivery record.",
        timeframe: "Launch period.",
        measurementContext: "Documented delivery checks.",
        limitations: "This does not establish a business outcome.",
      }],
    }} />);

    const chapters = ["The challenge", "Our approach", "What we built", "What we delivered", "What should your website help people do?"];
    chapters.forEach((chapter, index) => {
      expect(markup).toContain(chapter);
      if (index > 0) expect(markup.indexOf(chapters[index - 1])).toBeLessThan(markup.indexOf(chapter));
    });
    expect(markup).toContain("ChromaPages role");
    expect(markup).toContain('href="/contact"');
    expect(markup).toContain("<details");
    expect(markup).toContain("This does not establish a business outcome.");
  });

  it("uses an approved invitation and routes a single known service without a custom URL", () => {
    const markup = renderToStaticMarkup(<CaseStudyPage caseStudy={{
      title: "Example", classification: "real-public-client", relatedServices: [{slug: "business-website-builds", title: "Business Website Builds"}],
      showcase: {question: "Need a bilingual site?", action: "Discuss a bilingual site", layout: "comparison"},
    }} />);
    expect(markup).toContain("Need a bilingual site?");
    expect(markup).toContain("Discuss a bilingual site");
    expect(markup).toContain('href="/contact?service=business-website-builds"');
    expect(markup).not.toContain("hover:text-teal");
  });

  it("keeps all approved media once when pairing screens and preserves step text", () => {
    const images = ["scope", "build", "build", "strategy"].map((narrativeAnchor, index) => ({
      narrativeAnchor, mediaRole: "interface-crop", storytellingJob: "A project view.",
      url: "https://cdn.sanity.io/images/test/production/screen-" + index + ".webp", alt: "View " + index,
    }));
    const markup = renderToStaticMarkup(<CaseStudyPage caseStudy={{
      title: "Example", classification: "real-public-client", images,
      showcase: {layout: "comparison", steps: [{_key: "a", title: "Choose a page", detail: "Continue in Spanish."}]},
    }} />);
    expect(markup.match(/alt="View [0-3]"/g)).toHaveLength(4);
    expect(markup).toContain("Continue in Spanish.");
    expect(markup.indexOf('alt="View 1"')).toBeLessThan(markup.indexOf("The challenge"));
  });

  it("rejects an unclassified project", () => {
    expect(renderToStaticMarkup(<CaseStudyPage caseStudy={{title: "Private"}} />)).toBe("");
  });
});
