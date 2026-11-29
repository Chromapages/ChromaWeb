import 'server-only'
import { createHash } from 'node:crypto'
import { siteOrigin } from '@/lib/site'

const WINDOW_MS = 10 * 60 * 1000
const MAX_REQUESTS = 20
const MAX_BUCKETS = 5_000

export type IntakeGuardResult =
  | { ok: true }
  | { ok: false; status: 400 | 403 | 429; message: string }

// Per-instance bucket. It stops casual abuse; a shared edge/WAF budget is still
// required before public traffic is treated as protected against distributed abuse.
const buckets = new Map<string, { count: number; resetAt: number }>()

const clientKey = (request: Request): string | null => {
  const forwarded = request.headers
    .get('x-forwarded-for')
    ?.split(',')[0]
    ?.trim()
  const real = request.headers.get('x-real-ip')?.trim()
  const ip = forwarded || real
  if (!ip) return null
  return createHash('sha256').update(`intake:${ip}`).digest('hex')
}

const trustedOrigin = (request: Request): boolean => {
  const origin = request.headers.get('origin')
  if (origin && origin !== siteOrigin && origin !== new URL(request.url).origin)
    return false
  return request.headers.get('sec-fetch-site') !== 'cross-site'
}

export function guardIntake(request: Request): IntakeGuardResult {
  const isJson =
    (request.headers.get('content-type') ?? '')
      .split(';')[0]
      .trim()
      .toLowerCase() === 'application/json'
  if (!trustedOrigin(request)) {
    return { ok: false, status: 403, message: 'Invalid form submission.' }
  }
  if (!isJson) {
    return { ok: false, status: 400, message: 'Invalid form submission.' }
  }

  const key = clientKey(request)
  if (!key) return { ok: true }

  const now = Date.now()
  if (buckets.size > MAX_BUCKETS) {
    for (const [entry, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(entry)
    }
    if (buckets.size > MAX_BUCKETS) buckets.clear()
  }

  const bucket = buckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS })
    return { ok: true }
  }
  if (bucket.count >= MAX_REQUESTS) {
    return {
      ok: false,
      status: 429,
      message: 'Too many requests. Please try again later.',
    }
  }
  bucket.count += 1
  return { ok: true }
}
