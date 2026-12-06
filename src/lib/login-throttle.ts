import 'server-only'
import { createHmac } from 'node:crypto'
import { createClient } from 'next-sanity'
import { apiVersion, dataset, projectId } from '@/sanity/lib/env'

const WINDOW_MS = 15 * 60 * 1000
const MAX_FAILURES = 10
const PREFIX = 'adminLoginThrottle.'

type ThrottleDocument = {
  count: number
  resetAt: string
}

export class LoginThrottleError extends Error {
  status: 429 | 503
  retryAfter?: number

  constructor(status: 429 | 503, retryAfter?: number) {
    super(
      status === 429
        ? 'Too many login attempts.'
        : 'Login throttling is unavailable.'
    )
    this.status = status
    this.retryAfter = retryAfter
  }
}

const getClient = () => {
  const token = process.env.SANITY_API_WRITE_TOKEN
  if (!projectId || !token) throw new LoginThrottleError(503)
  return createClient({
    projectId,
    dataset,
    apiVersion,
    token,
    useCdn: false,
    timeout: 10_000,
    maxRetries: 0,
  })
}

const getKey = (request: Request): string | null => {
  const forwarded = request.headers
    .get('x-forwarded-for')
    ?.split(',')[0]
    ?.trim()
  const real = request.headers.get('x-real-ip')?.trim()
  const ip = forwarded || real || (process.env.NODE_ENV !== 'production' ? 'local' : '')
  if (!ip) return null

  const secret = process.env.SESSION_SIGNING_SECRET
  // Hashing avoids persisting raw client addresses in the CMS dataset.
  return createHmac(
    'sha256',
    secret && secret.length >= 32 ? secret : 'login-throttle'
  )
    .update(`login:${ip}`)
    .digest('hex')
}

const idFor = (key: string) => `${PREFIX}${key}`

const read = async (id: string): Promise<ThrottleDocument | null> =>
  getClient().fetch<ThrottleDocument | null>(
    '*[_id == $id && _type == "adminLoginThrottle"][0]{count, resetAt}',
    { id },
    { cache: 'no-store' }
  )

export async function assertLoginAllowed(request: Request): Promise<void> {
  const key = getKey(request)
  if (!key) throw new LoginThrottleError(503)

  try {
    const doc = await read(idFor(key))
    if (!doc) return
    const resetAt = Date.parse(doc.resetAt)
    if (
      Number.isFinite(resetAt) &&
      resetAt > Date.now() &&
      doc.count >= MAX_FAILURES
    ) {
      throw new LoginThrottleError(
        429,
        Math.ceil((resetAt - Date.now()) / 1000)
      )
    }
  } catch (error) {
    if (error instanceof LoginThrottleError) throw error
    throw new LoginThrottleError(503)
  }
}

export async function recordLoginFailure(request: Request): Promise<void> {
  const key = getKey(request)
  if (!key) return

  try {
    const client = getClient()
    const id = idFor(key)
    const now = Date.now()
    const existing = await read(id)
    const active = existing && Date.parse(existing.resetAt) > now
    await client.createOrReplace({
      _id: id,
      _type: 'adminLoginThrottle',
      count: (active ? existing.count : 0) + 1,
      resetAt: active
        ? existing.resetAt
        : new Date(now + WINDOW_MS).toISOString(),
    })
  } catch {
    throw new LoginThrottleError(503)
  }
}

export async function clearLoginFailures(request: Request): Promise<void> {
  const key = getKey(request)
  if (!key) return

  try {
    await getClient().delete(idFor(key), { visibility: 'sync' })
  } catch {
    // A stale counter cannot grant access; leaving it may only require a later retry.
  }
}
