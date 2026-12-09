import {getCurrentIntakeSession, intakeAccessError, staffNoStore as noStore} from '@/lib/intake-staff'
import {intakeErrorStatus, listIntake, parseIntakeCursor} from '@/lib/intake-store'
export const GET = async (request: Request) => {
  const session = await getCurrentIntakeSession(true)
  const denied = intakeAccessError(session, request.headers.get('x-staff-account'))
  if (denied) return denied

  const cursors = new URL(request.url).searchParams.getAll('cursor')
  const cursor = cursors.length === 1 ? parseIntakeCursor(cursors[0]) : null
  if (cursors.length && !cursor) {
    return Response.json(
      { success: false, message: 'Invalid cursor.' },
      { status: 400, headers: noStore }
    )
  }
  try {
    return Response.json({success: true, ...await listIntake(cursor)}, {headers: noStore})
  } catch (error) {
    return Response.json(
      { success: false, message: 'Unable to load requests.' },
      {
        status: intakeErrorStatus(error),
        headers: noStore,
      }
    )
  }
}
