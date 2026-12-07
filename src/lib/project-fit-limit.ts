import "server-only";

import {createHmac} from "node:crypto";
import {isIP} from "node:net";

const limit = 20;
const windowMs = 10 * 60 * 1000;
const buckets = new Map<string, {count: number; expiresAt: number}>();

export function allowProjectFitSubmission(
  headers: Pick<Headers, "get">,
  secret: string,
) {
  // Use Hostinger's overwritten client address, never an address earlier in the forwarded chain.
  const address = headers.get("x-real-ip")?.trim();
  if (process.env.NODE_ENV === "production" && (!address || !isIP(address))) return null;

  const key = createHmac("sha256", secret).update(`contact:${address ?? "local"}`).digest("hex");
  const now = Date.now();
  const bucket = buckets.get(key);
  if (bucket && now < bucket.expiresAt) {
    if (bucket.count >= limit) return null;
    bucket.count++;
    return key;
  }

  if (buckets.size >= 5000) {
    for (const [entry, existing] of buckets) {
      if (now >= existing.expiresAt) buckets.delete(entry);
    }
    if (buckets.size >= 5000 && !buckets.has(key)) return null;
  }
  buckets.set(key, {count: 1, expiresAt: now + windowMs});
  return key;
}
