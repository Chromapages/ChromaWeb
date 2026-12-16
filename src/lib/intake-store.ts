import "server-only";

import {createHash} from "node:crypto";
import {z} from "zod";
import {intakeRequestTypes, intakeStatuses, type IntakeRequest} from "@/types/intake";

const configurationError = new Error("Invalid Supabase intake configuration");

async function callIntake(
  endpoint: "chroma_contact" | "chroma_contact_hostinger" | "chroma_staff_patch" | "chroma_staff_find_receipt" | "chroma_inquiry_alert" | "chroma_inquiry_handoff",
  parameters: Record<string, unknown>,
): Promise<unknown> {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SECRET_KEY;
  const hosted = url && /^https:\/\/[a-z]{20}\.supabase\.co$/.test(url);
  const local = url === "http://127.0.0.1:55421";
  if (!(hosted || local) || !key || !/^sb_secret_[\w-]+$/.test(key)) {
    throw configurationError;
  }

  const response = await fetch(`${url}/rest/v1/rpc/${endpoint}`, {
    method: "POST",
    headers: {apikey: key, "Content-Type": "application/json"},
    body: JSON.stringify(parameters),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(7_000),
  });
  if (!response.ok) {
    void response.body?.cancel().catch(() => {});
    throw new Error(`Contact storage failed (${response.status})`);
  }
  return response.json();
}

export async function recordInquiryAlert(reference: string, action: "claim" | "accepted" | "failed") {
  return z.boolean().parse(await callIntake("chroma_inquiry_alert", {receipt: reference, action}));
}

export async function isIntakeReady() {
  try {
    const result = z.object({result: z.literal("ready")});
    return result.safeParse(await callIntake("chroma_contact_hostinger", {input: null})).success;
  } catch {
    return false;
  }
}

export function intakeErrorStatus(error: unknown): 502 | 503 | 504 {
  if (error === configurationError) return 503;
  if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) return 504;
  return 502;
}

const intakeRequestSchema = z.object({
  id: z.uuid(),
  reference: z.string().regex(/^REQ-\d+$/),
  status: z.enum(intakeStatuses),
  requestType: z.enum(intakeRequestTypes),
  alertState: z.enum(["claimed", "accepted", "failed"]).nullish(),
  name: z.string(),
  email: z.string(),
  company: z.string(),
  projectType: z.string(),
  budgetRange: z.string(),
  message: z.string(),
  notes: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
}) satisfies z.ZodType<IntakeRequest>;

type IntakeSubmission = Pick<IntakeRequest, "requestType" | "name" | "email" | "company" | "projectType" | "budgetRange" | "message">;
const saveResult = z.discriminatedUnion("result", [
  z.object({result: z.literal("saved"), request: intakeRequestSchema}),
  z.object({result: z.literal("limited")}),
]);

export type TriageEnvironment = "preview" | "production";

export function inquiryHandoff(operation: "pending" | "accepted" | "read", target: TriageEnvironment, inquiry: string | null) {
  return callIntake("chroma_inquiry_handoff", {operation, target, inquiry});
}

export async function saveIntake(attemptKey: string, submission: IntakeSubmission, triageEnvironment?: TriageEnvironment) {
  const keyHash = createHash("sha256").update(attemptKey).digest("hex");
  const saved = saveResult.parse(await callIntake("chroma_contact_hostinger", {input: {...submission, keyHash, triageEnvironment}}));
  if (saved.result === "limited") return saved;
  if (Object.entries(submission).some(([field, value]) => saved.request[field as keyof IntakeSubmission] !== value)) {
    return {result: "conflict"} as const;
  }
  return {result: "saved", reference: saved.request.reference, id: saved.request.id} as const;
}

const cursorPattern = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)~([1-9]\d{0,18})$/;
export function parseIntakeCursor(cursor: string) {
  const match = cursorPattern.exec(cursor);
  if (!match || !z.iso.datetime().safeParse(match[1]).success || BigInt(match[2]) > BigInt("9223372036854775807")) return null;
  return {createdAt: match[1], seq: match[2]};
}

const rowsSchema = z.array(intakeRequestSchema.extend({pageSequence: z.string().regex(/^\d+$/)})
  .transform(({pageSequence, ...request}) => ({pageSequence, request})));
export async function listIntake(cursor: ReturnType<typeof parseIntakeCursor>) {
  const pageSize = 50;
  const rows = rowsSchema.parse(await callIntake("chroma_contact", {
    operation: "list", input: {limit: pageSize + 1, ...cursor},
  }));
  const page = rows.slice(0, pageSize);
  const last = page.at(-1);
  const nextCursor = rows.length > pageSize && last ? `${last.request.createdAt}~${last.pageSequence}` : null;
  return {requests: page.map(({request}) => withNotesVersion(request)), nextCursor};
}

function withNotesVersion(request: IntakeRequest) {
  return {...request, notesVersion: createHash("sha256").update(request.notes).digest("hex")};
}

export async function findIntakeByReceipt(reference: string) {
  const request = intakeRequestSchema.nullable().parse(await callIntake("chroma_staff_find_receipt", {
    input_reference: reference,
  }));
  if (request && request.reference !== reference) throw new Error("Unexpected Contact receipt");
  return request ? withNotesVersion(request) : null;
}

const patchResult = z.discriminatedUnion("kind", [
  z.object({kind: z.literal("missing")}),
  z.object({kind: z.literal("conflict")}),
  z.object({kind: z.literal("saved"), request: intakeRequestSchema}),
]);

export async function updateIntake(id: string, update: Partial<Pick<IntakeRequest, "status" | "notes">> & {notesVersion?: string}) {
  const result = patchResult.parse(await callIntake("chroma_staff_patch", {
    input: {...update, id, updatedAt: new Date().toISOString()},
  }));
  return result.kind === "saved" ? {...result, request: withNotesVersion(result.request)} : result;
}
