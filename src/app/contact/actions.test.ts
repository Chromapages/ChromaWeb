import {createHash, createHmac} from "node:crypto";
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";

const {getContactPage} = vi.hoisted(() => ({getContactPage: vi.fn()}));
const {schedule, sendMail} = vi.hoisted(() => ({schedule: vi.fn(), sendMail: vi.fn()}));
vi.mock("next/server", () => ({after: schedule}));
vi.mock("nodemailer", () => ({default: {createTransport: () => ({sendMail, close: vi.fn()})}}));
vi.mock("server-only", () => ({}));
vi.mock("@/sanity/lib/contentPages", () => ({getContactPage}));

import {submitProjectFit} from "./actions";
import {POST as retry} from "@/app/triage/dispatch/route";
import {GET as read} from "@/app/triage/inquiries/[id]/route";
import {serviceOffers, getServiceHint} from "@/lib/service-offers";

const attemptKey = "8afd9c9f-2df1-46ee-9d2d-503ebcf8ce13";
const inquiryId = "40a4c6c7-18d9-44ef-ab5c-8029b474400a";
const keyHash = createHash("sha256").update(attemptKey).digest("hex");
const fetchDatabase = vi.fn();
const readKey = "r".repeat(32);
const dispatchKey = "d".repeat(32);
const hookUrl = "https://signal.openbot.run/v1/webhooks/" + inquiryId;
function enableTriage() {
  vi.stubEnv("OPENBOT_TRIAGE_ENVIRONMENT", "preview");
  vi.stubEnv("OPENBOT_WEBHOOK_URL", hookUrl);
  vi.stubEnv("OPENBOT_WEBHOOK_SECRET", "fixture-signing-key");
  vi.stubEnv("OPENBOT_TRIAGE_READ_KEY", readKey);
  vi.stubEnv("OPENBOT_TRIAGE_DISPATCH_KEY", dispatchKey);
}

function authorized(key: string) {
  return new Request("https://example.test/triage", {headers: {authorization: "Bearer " + key}});
}

function storedReceipt(_url: string, {body}: {body: string}, overrides = {}) {
  const {input} = JSON.parse(body);
  return Response.json({result: "saved", request: {
    ...input, id: inquiryId, reference: "REQ-9001", status: "new", notes: "",
    createdAt: "2026-12-06T10:00:00Z", updatedAt: "2026-12-06T10:00:00Z", ...overrides,
  }});
}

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
    schedule.mockReset();
    sendMail.mockReset().mockResolvedValue({accepted: ["staff@example.test"], rejected: []});
    vi.stubEnv("STAFF_INQUIRY_ALERT_TO", "");
    vi.stubEnv("OPENBOT_TRIAGE_ENVIRONMENT", "");
    vi.stubEnv("STAFF_SIGNIN_MAIL_FROM", "studio@example.test");
    vi.stubEnv("STAFF_SIGNIN_SMTP_HOST", "127.0.0.1");
    vi.stubEnv("STAFF_SIGNIN_SMTP_PORT", "55425");
    fetchDatabase.mockReset().mockImplementation(storedReceipt);
    vi.stubGlobal("fetch", fetchDatabase);
    vi.stubEnv("SUPABASE_URL", "https://abcdefghijklmnopqrst.supabase.co");
    vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_fixture");
    getContactPage.mockReset().mockResolvedValue({data: {title: "Contact"}});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it.each([
    ["business-website-builds", "prospect"], ["website-app-care", "prospect"],
    ["local-ai-setup-care", "prospect"], ["unsure", "prospect"],
    ["client", "client"], ["question", "question"],
  ])("routes %s with three answers and no invented details", async (need, requestType) => {
    const fields = new FormData();
    fields.set("attemptKey", attemptKey);
    fields.set("need", need);
    fields.set("email", "reply@example.test");
    fields.set("message", "A fictional inquiry.");
    if (requestType !== "prospect") fields.set("company", "Ignore this field");
    expect(await submitProjectFit({success: false}, fields)).toMatchObject({success: true, requestType});
    expect(JSON.parse(fetchDatabase.mock.calls[0][1].body).input).toMatchObject({
      requestType, keyHash, projectType: requestType === "prospect" ? need : "",
      name: "", company: "", budgetRange: "", message: "A fictional inquiry.",
    });
  });

  it.each(["prospect", "client", "question"])("recovers one %s event with a stable signature input", async reason => {
    enableTriage();
    const fields = reason === "prospect" ? projectFit() : shortMessage(reason);
    fields.set("triageEnvironment", "production");
    const result = await submitProjectFit({success: false}, fields);
    expect(result).toMatchObject({success: true, reference: "REQ-9001"});
    expect(result).not.toHaveProperty("id");
    expect(JSON.parse(fetchDatabase.mock.calls[0][1].body).input.triageEnvironment).toBe("preview");
    expect(fetchDatabase).toHaveBeenCalledTimes(1);
    const row = {id: inquiryId, createdAt: "2026-12-06T10:00:00Z"};
    fetchDatabase.mockResolvedValueOnce(Response.json([row])).mockRejectedValueOnce(new Error("interrupted"))
      .mockResolvedValueOnce(Response.json([row])).mockResolvedValueOnce(new Response(null, {status: 200}))
      .mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json([]));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      await schedule.mock.calls[0][0]();
      expect(log).toHaveBeenCalledWith("Inquiry handoff unconfirmed. Check the staff inbox.");
      expect(await (await retry(authorized(dispatchKey))).json()).toEqual({attempted: 1, accepted: 1, unconfirmed: 0});
      expect(await (await retry(authorized(dispatchKey))).json()).toMatchObject({attempted: 0});
    } finally { log.mockRestore(); }
    const sends = fetchDatabase.mock.calls.filter(([url]) => url === hookUrl);
    expect(sends).toHaveLength(2);
    for (const [, {headers, body, redirect}] of sends) {
      const delivery = "chromaweb.preview." + inquiryId;
      expect(headers["x-openbot-delivery-id"]).toBe(delivery);
      expect(redirect).toBe("error");
      expect(JSON.parse(body)).toEqual({type: "chromapages.inquiry.created", occurredAt: row.createdAt,
        data: {environment: "preview", inquiryId}});
      expect(headers["x-openbot-signature"]).toBe("sha256=" + createHmac("sha256", "fixture-signing-key")
        .update(headers["x-openbot-timestamp"] + "." + delivery + "." + body).digest("hex"));
    }
  });

  it("keeps the two API permissions separate and returns only scoped hints", async () => {
    const context = {params: Promise.resolve({id: inquiryId})};
    expect((await read(authorized(readKey), context)).status).toBe(401);
    enableTriage();
    expect((await retry(authorized(readKey))).status).toBe(401);
    expect((await read(authorized(dispatchKey), context)).status).toBe(401);
    expect(fetchDatabase).not.toHaveBeenCalled();
    const row = {inquiryId, requestType: "client", status: "new", possibleOutage: true, possibleBlocker: false,
      assignment: "Owner: Eric\nDue: 2020-01-01T00:00:00.000Z", message: "Private", email: "hidden@example.test"};
    fetchDatabase.mockResolvedValueOnce(Response.json(row)).mockResolvedValueOnce(Response.json({...row, status: "done"}))
      .mockResolvedValueOnce(Response.json({...row, inquiryId: attemptKey}));
    const response = await read(authorized(readKey), context);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.json()).toEqual({environment: "preview", inquiryId, owner: "Eric", dueAt: "2020-01-01T00:00:00.000Z",
      overdue: true, status: "new", requestType: "client", possibleOutage: true, possibleBlocker: false});
    expect((await read(authorized(readKey), context)).status).toBe(404);
    expect((await read(authorized(readKey), context)).status).toBe(404);
  });

  it("rejects untrusted endpoints and never queues rejected or disabled requests", async () => {
    enableTriage();
    fetchDatabase.mockResolvedValueOnce(Response.json({result: "limited"}));
    expect((await submitProjectFit({success: false}, shortMessage("client"))).success).toBe(false);
    vi.stubEnv("OPENBOT_WEBHOOK_URL", hookUrl + "?redirect");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect((await submitProjectFit({success: false}, shortMessage("question"))).success).toBe(true);
      expect(JSON.parse(fetchDatabase.mock.calls[1][1].body).input).not.toHaveProperty("triageEnvironment");
      expect(schedule).not.toHaveBeenCalled();
    } finally { log.mockRestore(); }
  });

  it.each(["prospect", "client", "question"])("alerts staff once after a confirmed %s receipt without sending form data", async (reason) => {
    vi.stubEnv("STAFF_INQUIRY_ALERT_TO", "staff@example.test");
    const fields = reason === "prospect" ? projectFit() : shortMessage(reason);
    await submitProjectFit({success: false}, fields);
    await submitProjectFit({success: false}, fields);
    expect(schedule).toHaveBeenCalledTimes(2);
    expect(sendMail).not.toHaveBeenCalled();
    fetchDatabase.mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json(true))
      .mockResolvedValueOnce(Response.json(false));
    for (const [run] of schedule.mock.calls) await run();
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail.mock.calls[0][0].to[0].address).toBe("staff@example.test");
    expect(sendMail.mock.calls[0][0].text).toContain("https://chromapages.com/portal-admin");
    expect(JSON.stringify(sendMail.mock.calls)).not.toMatch(/REQ-|Example Person|reply@|Synthetic|8afd9c9f/);
    expect(fetchDatabase.mock.calls.slice(2).map(([, init]) => JSON.parse(init.body).action))
      .toEqual(["claim", "accepted", "claim"]);
  });

  it("keeps a receipt when mail fails and does not schedule on a rejected save", async () => {
    vi.stubEnv("STAFF_INQUIRY_ALERT_TO", "staff@example.test");
    fetchDatabase.mockResolvedValueOnce(Response.json({result: "limited"}));
    await submitProjectFit({success: false}, shortMessage("client"));
    expect(schedule).not.toHaveBeenCalled();
    const receipt = await submitProjectFit({success: false}, shortMessage("client"));
    fetchDatabase.mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json(true));
    sendMail.mockRejectedValueOnce(new Error("private address"));
    const warning = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      await schedule.mock.calls[0][0]();
      expect(receipt).toMatchObject({success: true, reference: "REQ-9001"});
      expect(JSON.parse(fetchDatabase.mock.calls.at(-1)![1].body).action).toBe("failed");
      expect(warning).toHaveBeenCalledExactlyOnceWith("Inquiry alert unconfirmed. Check the staff inbox.");
    } finally {
      warning.mockRestore();
    }
  });

  it("forwards validated details under the original attempt key and shows the stored reference", async () => {
    const result = await submitProjectFit({success: false}, projectFit());
    expect(result).toMatchObject({success: true, reference: "REQ-9001", requestType: "prospect"});
    const [url, init] = fetchDatabase.mock.calls[0];
    expect(schedule).not.toHaveBeenCalled();
    expect(url).toBe("https://abcdefghijklmnopqrst.supabase.co/rest/v1/rpc/chroma_contact_hostinger");
    expect(JSON.parse(init.body).input).toMatchObject({
      keyHash,
      requestType: "prospect", company: "Example Studio",
      projectType: "signature-website", budgetRange: "18k-35k",
      message: expect.stringContaining("Additional context: Synthetic inquiry"),
    });
  });

  it.each(serviceOffers)("accepts and stores $title without changing the attempt key", async ({slug}) => {
    const fields = projectFit();
    fields.set("serviceInterest", slug);
    fields.set("investmentRange", "flexible");
    expect(await submitProjectFit({success: false}, fields)).toMatchObject({success: true, reference: "REQ-9001"});
    expect(JSON.parse(fetchDatabase.mock.calls[0][1].body).input).toMatchObject({keyHash, projectType: slug, budgetRange: "flexible"});
  });

  it("resolves supported service hints without mislabeling retired audit links", () => {
    expect(getServiceHint("signature-website")).toBe("business-website-builds");
    expect(getServiceHint("website-care-plan")).toBe("website-app-care");
    expect(getServiceHint("digital-elevation-audit")).toBe("unsure");
    expect(getServiceHint("toString")).toBeUndefined();
    expect(getServiceHint(["local-ai-setup-care"])).toBeUndefined();
  });

  it("rejects a honeypot and refuses to show success without a confirmed reference", async () => {
    const bot = projectFit();
    bot.set("hpField", "bot");
    expect((await submitProjectFit({success: false}, bot)).success).toBe(false);
    expect(fetchDatabase).not.toHaveBeenCalled();
    fetchDatabase.mockImplementationOnce((url, init) => storedReceipt(url, init, {reference: "invalid"}));
    expect(await submitProjectFit({success: false}, projectFit())).toMatchObject({success: false});
  });

  it("limits shorter inquiries to isolated Care research and preserves unknown fields", async () => {
    const fields = shortMessage("prospect");
    fields.delete("message");
    fields.set("company", "Example Studio");
    fields.set("serviceInterest", "website-app-care");
    fields.set("careTask", "Check our request form.");
    const send = () => submitProjectFit({success: false}, fields);
    vi.stubEnv("NODE_ENV", "development");
    expect((await send()).success).toBe(false);
    vi.stubEnv("SUPABASE_URL", "http://127.0.0.1:55421");
    fields.set("serviceInterest", "business-website-builds");
    expect((await send()).success).toBe(false);
    expect(fetchDatabase).not.toHaveBeenCalled();
    fields.set("serviceInterest", "website-app-care");
    expect(await send()).toMatchObject({success: true, reference: "REQ-9001", requestType: "prospect"});
    expect(JSON.parse(fetchDatabase.mock.calls[0][1].body).input).toMatchObject({
      keyHash, projectType: "website-app-care", budgetRange: "", message: expect.stringContaining("Check our request form."),
    });
    vi.stubEnv("NODE_ENV", "production");
    expect((await send()).success).toBe(false);
  });

  it.each(["client", "question"])("accepts a %s message without project details and reuses the attempt key", async (requestType) => {
    const fields = shortMessage(requestType);
    fields.set("company", "Ignored prospect field");
    const send = () => submitProjectFit({success: false}, fields);
    expect(await send()).toMatchObject({success: true, reference: "REQ-9001", requestType});
    expect(await send()).toMatchObject({success: true, reference: "REQ-9001", requestType});
    for (const [, {body}] of fetchDatabase.mock.calls) {
      expect(JSON.parse(body).input).toEqual({
        keyHash, company: "", projectType: "", budgetRange: "",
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
    expect(fetchDatabase).not.toHaveBeenCalled();
    fetchDatabase.mockResolvedValueOnce(Response.json({result: "limited"}));
    expect(await submitProjectFit({success: false}, shortMessage("question"))).toMatchObject({success: false});
  });

  it.each([
    ["prospect", "project inquiry"],
    ["client", "support request"],
    ["question", "question"],
  ])("gives %s follow-up guidance only after a confirmed retry", async (reason, guidance) => {
    const fields = reason === "prospect" ? projectFit() : shortMessage(reason);
    fetchDatabase.mockRejectedValueOnce(new Error("Lost response"));
    const uncertain = await submitProjectFit({success: false}, fields);
    expect(uncertain.success).toBe(false);
    expect(uncertain.reference).toBeUndefined();
    const confirmed = await submitProjectFit(uncertain, fields);
    expect(confirmed).toMatchObject({success: true, reference: "REQ-9001", message: expect.stringContaining(guidance)});
    expect(fetchDatabase.mock.calls[0][1].body).toBe(fetchDatabase.mock.calls[1][1].body);
  });

  it("does not show a receipt on a conflict or when storage is unavailable", async () => {
    fetchDatabase.mockImplementationOnce((url, init) => storedReceipt(url, init, {message: "Different submission"}));
    fetchDatabase.mockRejectedValueOnce(new Error("unavailable"));
    expect(await submitProjectFit({success: false}, shortMessage("client"))).not.toHaveProperty("reference");
    expect(await submitProjectFit({success: false}, shortMessage("question"))).not.toHaveProperty("reference");
  });
});
