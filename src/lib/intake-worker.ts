import 'server-only'
import { z } from 'zod'
import {
  bookingStatuses,
  intakeRequestTypes,
  intakeStatuses,
  notificationStatuses,
  type IntakeRequest,
} from '@/types/intake'

const configurationError = new Error('Invalid intake Worker configuration')

function intakeWorkerConfig() {
  const local =
    process.env.NODE_ENV === 'development'
      ? process.env.LOCAL_INTAKE_URL
      : undefined
  const base = local ?? process.env.WORKER_URL
  let url: URL
  try {
    url = new URL(base ?? '')
  } catch {
    throw configurationError
  }
  const secret =
    local === undefined
      ? process.env.WORKER_SECRET
      : process.env.LOCAL_INTAKE_SECRET
  const allowedOrigin =
    local === undefined
      ? url.protocol === 'https:'
      : url.protocol === 'http:' && url.hostname === '127.0.0.1'
  if (
    !allowedOrigin ||
    (base !== url.origin && base !== `${url.origin}/`) ||
    !secret ||
    !/^[A-Za-z0-9._~+/-]+=*$/.test(secret)
  ) {
    throw configurationError
  }

  return { origin: url.origin, secret }
}

export function hasIntakeWorker(): boolean {
  try {
    intakeWorkerConfig()
    return true
  } catch {
    return false
  }
}

export function fetchIntakeWorker(
  path: string,
  init: RequestInit
): Promise<Response> {
  const {origin, secret} = intakeWorkerConfig()
  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${secret}`)
  return fetch(`${origin}${path}`, {
    ...init,
    headers,
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(10_000),
  })
}

export function intakeWorkerErrorStatus(error: unknown): 502 | 503 | 504 {
  if (error === configurationError) return 503
  return error instanceof Error &&
    (error.name === 'TimeoutError' || error.name === 'AbortError')
    ? 504
    : 502
}

const notificationEvidence = z.object({
  status: z.enum(notificationStatuses),
  recordedAt: z.iso.datetime().optional(),
  httpStatus: z.number().int().min(100).max(599).optional(),
  captureRetries: z.number().int().nonnegative().optional(),
})

export const intakeRequestSchema = z.object({
  id: z.uuid(),
  reference: z.string().trim().min(1),
  status: z.enum(intakeStatuses),
  requestType: z.enum(intakeRequestTypes),
  name: z.string(),
  email: z.string(),
  company: z.string(),
  projectType: z.string(),
  budgetRange: z.string(),
  message: z.string(),
  notes: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  bookingStatus: z.enum(bookingStatuses).optional(),
  bookingNudgeEligible: z.boolean().optional(),
  notifications: z
    .object({
      internal: notificationEvidence,
      acknowledgment: notificationEvidence,
    })
    .optional(),
}) satisfies z.ZodType<IntakeRequest>
