import { cookies } from 'next/headers'
import { isValidSessionToken, SESSION_COOKIE } from '@/lib/admin-session'
import { z } from 'zod'
import {
  fetchIntakeWorker,
  intakeRequestSchema,
  intakeWorkerErrorStatus,
} from '@/lib/intake-worker'

const listSchema = z.object({
  ok: z.literal(true),
  requests: z.array(intakeRequestSchema),
  nextCursor: z.string().min(1).nullable(),
})
const noStore = { 'Cache-Control': 'no-store' }
export const GET = async (request: Request) => {
  const cookieStore = await cookies()
  const session = cookieStore.get(SESSION_COOKIE)

  if (!(await isValidSessionToken(session?.value))) {
    return Response.json(
      { success: false, message: 'Unauthorized.' },
      { status: 401, headers: noStore }
    )
  }

  const cursors = new URL(request.url).searchParams.getAll('cursor')
  if (cursors.length > 1 || cursors[0] === '') {
    return Response.json(
      { success: false, message: 'Invalid cursor.' },
      { status: 400, headers: noStore }
    )
  }
  const path =
    cursors.length === 0
      ? '/requests'
      : `/requests?${new URLSearchParams({ cursor: cursors[0] })}`

  try {
    const upstream = await fetchIntakeWorker(path, { method: 'GET' })
    if (upstream.ok) {
      const parsed = listSchema.safeParse(await upstream.json())
      if (parsed.success) {
        const { requests, nextCursor } = parsed.data
        return Response.json(
          { success: true, requests, nextCursor },
          { headers: noStore }
        )
      }
    }
  } catch (error) {
    return Response.json(
      { success: false, message: 'Unable to load requests.' },
      {
        status: intakeWorkerErrorStatus(error),
        headers: noStore,
      }
    )
  }
  return Response.json(
    { success: false, message: 'Unable to load requests.' },
    { status: 502, headers: noStore }
  )
}
