import {getCurrentIntakeSession} from '@/lib/intake-staff'
import {intakeErrorStatus, listIntake, parseIntakeCursor} from '@/lib/intake-store'
const noStore = { 'Cache-Control': 'no-store' }
export const GET = async (request: Request) => {
  const session = await getCurrentIntakeSession(true)
  if (!session?.isStaff) {
    return Response.json(
      { success: false, message: 'Unauthorized.' },
      { status: session ? 403 : 401, headers: noStore }
    )
  }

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
