import 'server-only'
import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto'
import { createClient } from 'next-sanity'
import { apiVersion, dataset, projectId } from '@/lib/sanity/client'

export const SESSION_COOKIE = 'chromaweb_admin_session'
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7

type SessionDocument = {
  expiresAt: string
  signature: string
}

const getSessionClient = () => {
  const token = process.env.SANITY_API_WRITE_TOKEN
  if (!projectId || !token)
    throw new Error('Admin session storage is unavailable.')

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

const getSigningSecret = (): string => {
  const secret = process.env.SESSION_SIGNING_SECRET
  if (!secret || secret.length < 32)
    throw new Error('Admin session signing is unavailable.')
  return secret
}

// Changing ADMIN_PASSWORD changes this tag, which invalidates every issued session.
const getPasswordTag = (): string => {
  const password = process.env.ADMIN_PASSWORD
  if (!password) throw new Error('Admin session signing is unavailable.')
  return createHmac('sha256', getSigningSecret())
    .update(`password:${password}`)
    .digest('hex')
}

const sessionId = (token: string) =>
  `adminSession.${createHash('sha256').update(token).digest('hex')}`

const sessionSignature = (id: string, expiresAt: string, tag: string): string =>
  createHmac('sha256', getSigningSecret())
    .update(`${id}\n${expiresAt}\n${tag}`)
    .digest('hex')

const hasTokenFormat = (token: string | undefined | null): token is string =>
  typeof token === 'string' && /^[a-f0-9]{64}$/.test(token)

const safeEqual = (left: string, right: string): boolean => {
  const a = Buffer.from(left, 'hex')
  const b = Buffer.from(right, 'hex')
  return a.length === b.length && timingSafeEqual(a, b)
}

export const createSessionToken = async (): Promise<string> => {
  const token = randomBytes(32).toString('hex')
  const id = sessionId(token)
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE * 1000).toISOString()
  const tag = getPasswordTag()

  await getSessionClient().create(
    {
      _id: id,
      _type: 'adminSession',
      expiresAt,
      signature: sessionSignature(id, expiresAt, tag),
    },
    { visibility: 'sync' }
  )
  return token
}

export const isValidSessionToken = async (
  token: string | undefined | null
): Promise<boolean> => {
  if (!hasTokenFormat(token)) return false

  try {
    const id = sessionId(token)
    const tag = getPasswordTag()
    const session = await getSessionClient().fetch<SessionDocument | null>(
      '*[_id == $id && _type == "adminSession"][0]{expiresAt, signature}',
      { id },
      { cache: 'no-store' }
    )
    if (!session) return false
    if (
      !safeEqual(
        session.signature,
        sessionSignature(id, session.expiresAt, tag)
      )
    )
      return false
    return Date.parse(session.expiresAt) > Date.now()
  } catch {
    return false
  }
}

export const revokeSessionToken = async (
  token: string | undefined | null
): Promise<void> => {
  if (!hasTokenFormat(token)) return
  await getSessionClient().delete(sessionId(token), { visibility: 'sync' })
}
