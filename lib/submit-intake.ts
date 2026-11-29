import 'server-only'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { fetchIntakeWorker, intakeWorkerErrorStatus } from '@/lib/intake-worker'
import { guardIntake } from '@/lib/intake-guard'
import { readJsonBody } from '@/lib/http-json'
import { requestSchema } from '@/lib/validation/request'

const workerAcceptanceSchema = z.object({
  ok: z.literal(true),
  id: z.uuid(),
  reference: z.string().trim().min(1),
  createdAt: z.iso.datetime(),
  bookingToken: z.uuid().optional(),
})

const maxBodyBytes = 32 * 1024
const attemptKeyPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

export async function submitIntake(request: Request, keyed = false) {
  const respond = (body: unknown, status = 200) =>
    NextResponse.json(body, {
      status,
      headers: keyed ? { 'Cache-Control': 'no-store' } : undefined,
    })

  const key = keyed ? request.headers.get('Idempotency-Key') : null
  if (keyed && (key === null || !attemptKeyPattern.test(key))) {
    return respond({ success: false, message: 'Invalid inquiry attempt.' }, 400)
  }

  const guard = guardIntake(request)
  if (!guard.ok)
    return respond({ success: false, message: guard.message }, guard.status)

  const read = await readJsonBody(request, maxBodyBytes)
  if (!read.ok)
    return respond({ success: false, message: read.message }, read.status)

  const parsed = requestSchema.safeParse(read.value)
  if (!parsed.success) {
    return respond(
      {
        success: false,
        message: 'Invalid form submission.',
        errors: parsed.error.flatten().fieldErrors,
      },
      400
    )
  }

  const { honeypot, ...submission } = parsed.data
  if (honeypot) {
    return respond({ success: false, message: 'Invalid form submission.' }, 400)
  }

  try {
    const headers = new Headers({ 'Content-Type': 'application/json' })
    if (key !== null) headers.set('Idempotency-Key', key)
    const response = await fetchIntakeWorker(
      keyed ? '/requests/idempotent' : '/requests',
      {
        method: 'POST',
        headers,
        body: JSON.stringify(submission),
      }
    )
    if (keyed && response.status === 409) {
      const conflict = await response.json()
      if (conflict?.ok === false && conflict.error === 'idempotency_conflict') {
        return respond(
          {
            success: false,
            message: 'This retry does not match the original inquiry.',
          },
          409
        )
      }
    }
    if (response.status !== 201) {
      return respond(
        {
          success: false,
          message:
            'The intake service did not confirm acceptance. Please try again later.',
        },
        502
      )
    }

    const accepted = workerAcceptanceSchema.safeParse(await response.json())
    if (!accepted.success) {
      return respond(
        {
          success: false,
          message:
            'The intake service did not confirm acceptance. Please try again later.',
        },
        502
      )
    }
    return respond({
      success: true,
      message: 'Request received successfully.',
      reference: accepted.data.reference,
      ...(process.env.NODE_ENV === 'development' &&
      process.env.LOCAL_INTAKE_URL &&
      accepted.data.bookingToken
        ? { bookingToken: accepted.data.bookingToken }
        : {}),
    })
  } catch (error) {
    const status = intakeWorkerErrorStatus(error)
    return respond(
      {
        success: false,
        message:
          status === 503
            ? 'The intake service is temporarily unavailable. Please try again later.'
            : 'Acceptance could not be confirmed. Your information has been kept; please try again later.',
      },
      status
    )
  }
}
