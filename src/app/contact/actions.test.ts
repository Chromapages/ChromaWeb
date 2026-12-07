import {beforeEach, describe, expect, it, vi} from "vitest";

const {fetchIntakeWorker, getContactPage, allowProjectFitSubmission} = vi.hoisted(() => ({
  fetchIntakeWorker: vi.fn(),
  getContactPage: vi.fn(),
  allowProjectFitSubmission: vi.fn(),
}));
vi.mock("next/headers", () => ({headers: async () => new Headers()}));
vi.mock("@/lib/project-fit-limit", () => ({allowProjectFitSubmission}));
vi.mock("@/lib/intake-worker", () => ({fetchIntakeWorker, intakeWorkerConfig: () => ({secret: "test-only"})}));
vi.mock("@/sanity/lib/contentPages", () => ({getContactPage}));

import {submitProjectFit} from "./actions";

const attemptKey = "8afd9c9f-2df1-46ee-9d2d-503ebcf8ce13";
const inquiryId = "40a4c6c7-18d9-44ef-ab5c-8029b474400a";

function projectFit() {
  const fields = new FormData();
  for (const [name, value] of Object.entries({
    attemptKey, requestType: "prospect", name: "Example Owner", email: "owner@example.test", company: "Example Studio",
    website: "https://example.test", industry: "professional-services",
    trigger: "The site is hard to use on mobile.", desiredAction: "Book a call.",
    serviceInterest: "signature-website", investmentRange: "18k-35k",
    timeline: "1-3-months", isDecisionMaker: "yes", notes: "Synthetic inquiry",
  })) fields.set(name, value);
  return fields;
}

function shortMessage(requestType: string) {
  const fields = new FormData();
  fields.set("attemptKey", attemptKey);
  fields.set("requestType", requestType);
  fields.set("name", "Example Person");
  fields.set("email", "reply@example.test");
  fields.set("message", "Synthetic message for the studio.");
  return fields;
}

describe("Project Fit submissions", () => {
  beforeEach(() => {
    fetchIntakeWorker.mockReset();
    getContactPage.mockReset().mockResolvedValue({data: {title: "Contact"}});
    allowProjectFitSubmission.mockReset().mockReturnValue("a".repeat(64));
  });

  it("forwards validated details under the original attempt key and shows the stored reference", async () => {
    fetchIntakeWorker.mockResolvedValue(Response.json({
      ok: true, id: inquiryId, reference: "REQ-9001", createdAt: "2026-12-06T10:00:00Z",
    }, {status: 201}));
    const result = await submitProjectFit({success: false}, projectFit());
    expect(result).toMatchObject({success: true, reference: "REQ-9001"});
    const [path, init] = fetchIntakeWorker.mock.calls[0];
    expect(path).toBe("/requests/idempotent");
    expect(init.headers["Idempotency-Key"]).toBe(attemptKey);
    expect(JSON.parse(init.body)).toMatchObject({
      requestType: "prospect", company: "Example Studio",
      projectType: "signature-website", budgetRange: "18k-35k",
      message: expect.stringContaining("Additional context: Synthetic inquiry"),
    });
  });

  it("rejects a honeypot and refuses to show success without a confirmed reference", async () => {
    const bot = projectFit();
    bot.set("hpField", "bot");
    expect((await submitProjectFit({success: false}, bot)).success).toBe(false);
    expect(fetchIntakeWorker).not.toHaveBeenCalled();
    fetchIntakeWorker.mockResolvedValue(Response.json({ok: true}, {status: 201}));
    expect(await submitProjectFit({success: false}, projectFit())).toMatchObject({success: false});
  });

  it.each(["client", "question"])("accepts a %s message without project details and reuses the attempt key", async (requestType) => {
    fetchIntakeWorker.mockImplementation(async () => Response.json({
      ok: true, id: inquiryId, reference: "REQ-9001", createdAt: "2026-12-06T10:00:00Z",
    }, {status: 201}));
    const fields = shortMessage(requestType);
    fields.set("company", "Ignored prospect field");
    const send = () => submitProjectFit({success: false}, fields);
    expect(await send()).toMatchObject({success: true, reference: "REQ-9001"});
    expect(await send()).toMatchObject({success: true, reference: "REQ-9001"});
    for (const [path, {headers, body}] of fetchIntakeWorker.mock.calls) {
      expect(path).toBe("/requests/idempotent");
      expect(headers["Idempotency-Key"]).toBe(attemptKey);
      expect(JSON.parse(body)).toEqual({
        requestType, name: "Example Person", email: "reply@example.test", message: "Synthetic message for the studio.",
      });
    }
  });

  it("rejects unknown reasons, and does not save when the form is paused or rate limited", async () => {
    expect(await submitProjectFit({success: false}, shortMessage("unknown"))).toMatchObject({
      success: false, errors: {requestType: expect.any(Array)},
    });
    getContactPage.mockResolvedValueOnce({data: {formNotice: "Paused"}});
    expect(await submitProjectFit({success: false}, shortMessage("client"))).toMatchObject({success: false});
    allowProjectFitSubmission.mockReturnValueOnce(false);
    expect(await submitProjectFit({success: false}, shortMessage("question"))).toMatchObject({success: false});
    expect(fetchIntakeWorker).not.toHaveBeenCalled();
  });

  it("does not show a receipt on a conflict or an unavailable Worker", async () => {
    fetchIntakeWorker.mockResolvedValueOnce(new Response(null, {status: 409}));
    fetchIntakeWorker.mockRejectedValueOnce(new Error("unavailable"));
    expect(await submitProjectFit({success: false}, shortMessage("client"))).not.toHaveProperty("reference");
    expect(await submitProjectFit({success: false}, shortMessage("question"))).not.toHaveProperty("reference");
  });
});
