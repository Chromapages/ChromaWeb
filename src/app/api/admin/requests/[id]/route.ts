import { z } from 'zod'
import { getCurrentIntakeSession, intakeAccessError, staffNoStore as noStore } from '@/lib/intake-staff'
import {intakeErrorStatus, updateIntake} from '@/lib/intake-store'
import { readJsonBody } from '@/lib/http-json'
import { intakeStatuses } from '@/types/intake'

const updateRequestSchema = z.strictObject({
  status: z.enum(intakeStatuses).optional(),
  notes: z.string().max(5000).optional(),
  notesVersion: z.string().regex(/^[0-9a-f]{64}$/).optional(),
}).refine(({status, notes, notesVersion}) =>
  (status !== undefined || notes !== undefined) && (notes === undefined) === (notesVersion === undefined))

export const PATCH = async (
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) => {
  if (request.headers.get('sec-fetch-site') !== 'same-origin') {
    return Response.json({success: false, code: 'denied'}, {status: 403, headers: noStore})
  }
  const session = await getCurrentIntakeSession(true, 'activity')
  const denied = intakeAccessError(session, request.headers.get('x-staff-account'))
  if (denied) return denied

  const id = z.uuid().safeParse((await params).id)
  const read = await readJsonBody(request, 32 * 1024)
  if (!read.ok) {
    return Response.json(
      { success: false, message: read.message },
      { status: read.status, headers: noStore }
    )
  }
  const update = updateRequestSchema.safeParse(read.value)
  if (!id.success || !update.success) {
    return Response.json(
      { success: false, message: 'Invalid request update.' },
      { status: 400, headers: noStore }
    )
  }

  const canonicalId = id.data.trim().toLowerCase()
  try {
    const updated = await updateIntake(canonicalId, update.data)
    if (updated.kind === 'conflict') {
      return Response.json({success: false, code: 'notes_conflict'}, {status: 409, headers: noStore})
    }
    if (updated.kind === 'missing') {
      return Response.json(
        { success: false, message: 'Request not found.' },
        { status: 404, headers: noStore }
      )
    }
    if (updated.request.id !== canonicalId) throw new Error('Unexpected Contact request ID')
    return Response.json({success: true, request: updated.request}, {headers: noStore})
  } catch (error) {
    return Response.json(
      { success: false, message: 'Unable to update the request.' },
      {
        status: intakeErrorStatus(error),
        headers: noStore,
      }
    )
  }
}
