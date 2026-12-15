import "server-only";

import {createHmac, timingSafeEqual} from "node:crypto";
import {after} from "next/server";
import {z} from "zod";
import {followUp} from "@/app/portal-admin/follow-up";
import {intakeRequestTypes, intakeStatuses} from "@/types/intake";
import {inquiryHandoff, type TriageEnvironment} from "./intake-store";

type Config = {
  environment: TriageEnvironment;
  url: string;
  secret: string;
  readKey: string;
  dispatchKey: string;
};

export function triageConfig(): Config | null {
  const environment = process.env.OPENBOT_TRIAGE_ENVIRONMENT;
  if (!environment) return null;
  const url = process.env.OPENBOT_WEBHOOK_URL ?? "";
  const secret = process.env.OPENBOT_WEBHOOK_SECRET?.trim() ?? "";
  const readKey = process.env.OPENBOT_TRIAGE_READ_KEY ?? "";
  const dispatchKey = process.env.OPENBOT_TRIAGE_DISPATCH_KEY ?? "";
  const key = /^[A-Za-z0-9_-]{32,256}$/;
  if ((environment !== "preview" && environment !== "production") ||
      !/^https:\/\/signal\.openbot\.run\/v1\/webhooks\/[0-9a-f-]{36}$/.test(url) ||
      !secret || !key.test(readKey) || !key.test(dispatchKey) ||
      new Set([secret, readKey, dispatchKey]).size !== 3) {
    console.error("Invalid inquiry handoff configuration. Check the staff inbox.");
    return null;
  }
  return {environment, url, secret, readKey, dispatchKey};
}

export function authorizeTriage(request: Request, scope: "readKey" | "dispatchKey") {
  const config = triageConfig();
  if (!config) return null;
  const supplied = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + config[scope]);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected) ? config : null;
}

const eventRow = z.object({id: z.uuid(), createdAt: z.iso.datetime()});

async function deliver(config: Config, row: z.infer<typeof eventRow>) {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const deliveryId = "chromaweb." + config.environment + "." + row.id;
  const body = JSON.stringify({
    type: "chromapages.inquiry.created",
    occurredAt: row.createdAt,
    data: {environment: config.environment, inquiryId: row.id},
  });
  const signature = createHmac("sha256", config.secret)
    .update(timestamp + "." + deliveryId + "." + body).digest("hex");
  const response = await fetch(config.url, {
    method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(5000),
    headers: {
      "Content-Type": "application/json",
      "x-openbot-timestamp": timestamp,
      "x-openbot-delivery-id": deliveryId,
      "x-openbot-signature": "sha256=" + signature,
    },
    body,
  });
  void response.body?.cancel().catch(() => {});
  // A retry after an uncertain network result reuses the same OpenBot delivery ID.
  if (response.status !== 202 && response.status !== 200) return false;
  return z.boolean().parse(await inquiryHandoff("accepted", config.environment, row.id));
}

export async function dispatchTriage(config: Config, id: string | null) {
  const rows = z.array(eventRow).max(10).parse(await inquiryHandoff("pending", config.environment, id));
  if (id && rows.some(row => row.id !== id)) throw new Error("Unexpected handoff record");
  const results = await Promise.allSettled(rows.map(row => deliver(config, row)));
  const accepted = results.filter(result => result.status === "fulfilled" && result.value).length;
  return {attempted: rows.length, accepted, unconfirmed: rows.length - accepted};
}

export function scheduleTriage(config: Config, id: string) {
  const warn = () => console.error("Inquiry handoff unconfirmed. Check the staff inbox.");
  try {
    after(async () => {
      try {
        if ((await dispatchTriage(config, id)).unconfirmed) warn();
      } catch {
        warn();
      }
    });
  } catch {
    warn();
  }
}

const details = z.object({
  inquiryId: z.uuid(), requestType: z.enum(intakeRequestTypes), status: z.enum(intakeStatuses),
  assignment: z.string().nullable(), possibleOutage: z.boolean(), possibleBlocker: z.boolean(),
});

export async function triageSummary(config: Config, id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const row = details.nullable().parse(await inquiryHandoff("read", config.environment, id));
  if (!row || row.inquiryId !== id || row.status === "done") return null;
  const assignment = followUp(row.assignment ?? "", Date.now());
  return {
    environment: config.environment, inquiryId: id, requestType: row.requestType, status: row.status,
    owner: assignment?.owner === "Eric" ? "Eric" : null,
    dueAt: assignment?.due ?? null, overdue: assignment?.overdue ?? null,
    possibleOutage: row.possibleOutage, possibleBlocker: row.possibleBlocker,
  };
}

export const triageHeaders = {"Cache-Control": "private, no-store", "X-Robots-Tag": "noindex"};
