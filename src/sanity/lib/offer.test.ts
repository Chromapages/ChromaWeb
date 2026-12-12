import {describe, expect, it} from "vitest";

import {homePageQuery, offerDirectoryQuery, offerPageQuery, processPageQuery, insightDetailQuery} from "./queries";

describe("offerDirectoryQuery", () => {
  it.each([offerPageQuery, processPageQuery])("limits build resources to approved records related to Builds", query => {
    expect(query).toContain('"business-website-builds" in relatedServices[]->slug.current');
    expect(query).toContain('"business-website-builds" in relatedOffers[]->slug.current');
    expect(query).toContain('publicArtifactApproved == true');
    expect(query).toContain('publishingStatus == "publishedReady"');
  });

  it("keeps unapproved lead images out of detail metadata", () => {
    expect(insightDetailQuery).toContain('featuredImage.approvalStatus == "approved" && featuredImage.rightsConfirmed == true');
  });

  it("sorts Services offers by the editor-controlled order with a title fallback", () => {
    expect(offerDirectoryQuery).toContain("order(coalesce(order, 9999) asc, title asc)");
    expect(offerDirectoryQuery).toContain("order,");
    expect(offerDirectoryQuery).toContain("outcomePrompt,");
    expect(offerDirectoryQuery).toContain("shortTransformation,");
    expect(offerDirectoryQuery).toContain("fitReasons,");
    expect(offerDirectoryQuery).toContain("primaryGoal,");
    expect(offerDirectoryQuery).toContain("bestFor,");
  });

  it.each([homePageQuery, offerDirectoryQuery, offerPageQuery])("does not request private offer pricing", (query) => {
    expect(query).not.toMatch(/investmentRange|investmentTiers/);
  });
});
