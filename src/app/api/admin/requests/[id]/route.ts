import { z } from 'zod'
import { getCurrentIntakeSession } from '@/lib/intake-staff'
import {intakeErrorStatus, updateIntake} from '@/lib/intake-store'
import { readJsonBody } from '@/lib/http-json'
import { intakeStatuses } from '@/types/intake'

const updateRequestSchema = z.strictObject({
  status: z.enum(intakeStatuses).optional(),
  notes: z.string().max(5000).optional(),
}).refine(({status, notes}) => status !== undefined || notes !== undefined)
const noStore = { 'Cache-Control': 'no-store' }

export const PATCH = async (
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) => {
  const session = await getCurrentIntakeSession(true)
  if (!session?.isStaff) {
    return Response.json(
      { success: false, message: 'Unauthorized.' },
      { status: session ? 403 : 401, headers: noStore }
    )
  }

  const id = z.uuid().safeParse((await params).id)
  const read = await readJsonBody(request, 16 * 1024)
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
    if (!updated) {
      return Response.json(
        { success: false, message: 'Request not found.' },
        { status: 404, headers: noStore }
      )
    }
    if (updated.id !== canonicalId) throw new Error('Unexpected Contact request ID')
    return Response.json({success: true, request: updated}, {headers: noStore})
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
