import "server-only";

const limit = 20;
const windowMs = 10 * 60 * 1000;
const buckets = new Map<string, {count: number; expiresAt: number}>();

// A shared hosting-edge limit is still needed for traffic across app instances.
export function allowProjectFitSubmission(headers: Pick<Headers, "get">) {
  const address = headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || headers.get("x-real-ip")?.trim();
  if (!address && process.env.NODE_ENV === "production") return false;

  const key = address || "local";
  const now = Date.now();
  const bucket = buckets.get(key);
  if (bucket && now < bucket.expiresAt) {
    if (bucket.count >= limit) return false;
    bucket.count++;
    return true;
  }

  if (buckets.size >= 5000) {
    for (const [entry, existing] of buckets) {
      if (now >= existing.expiresAt) buckets.delete(entry);
    }
    if (buckets.size >= 5000 && !buckets.has(key)) return false;
  }
  buckets.set(key, {count: 1, expiresAt: now + windowMs});
  return true;
}
