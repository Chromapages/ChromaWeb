import { NextResponse } from 'next/server'
import { createHash, timingSafeEqual } from 'node:crypto'
import {
  createSessionToken,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
} from '@/lib/admin-session'
import {
  assertLoginAllowed,
  clearLoginFailures,
  recordLoginFailure,
} from '@/lib/login-throttle'
import { readJsonBody } from '@/lib/http-json'

const maxPasswordLength = 1024

const throttleResponse = (error: unknown): NextResponse | null => {
  if (!error || typeof error !== 'object' || !('status' in error)) return null
  const status = error.status
  if (status !== 429 && status !== 503) return null
  const retryAfter = 'retryAfter' in error ? error.retryAfter : undefined
  return NextResponse.json(
    {
      success: false,
      message:
        status === 429
          ? 'Too many attempts. Try again later.'
          : 'Admin login is temporarily unavailable.',
    },
    {
      status,
      headers:
        typeof retryAfter === 'number' && retryAfter > 0
          ? { 'Retry-After': String(retryAfter) }
          : undefined,
    }
  )
}

export const POST = async (request: Request) => {
  const expectedPassword = process.env.ADMIN_PASSWORD

  // Fail-closed: refuse to authenticate if the server-side secret is unset.
  if (!expectedPassword) {
    return NextResponse.json(
      { success: false, message: 'Admin login is temporarily unavailable.' },
      { status: 503 }
    )
  }

  const body = await readJsonBody(request, 8 * 1024)
  if (!body.ok) {
    return NextResponse.json(
      { success: false, message: body.message },
      { status: body.status }
    )
  }

  const password =
    body.value && typeof body.value === 'object' && 'password' in body.value
      ? body.value.password
      : undefined

  if (
    typeof password !== 'string' ||
    password.length === 0 ||
    password.length > maxPasswordLength
  ) {
    return NextResponse.json(
      { success: false, message: 'Incorrect password.' },
      { status: 403 }
    )
  }

  try {
    await assertLoginAllowed(request)
  } catch (error) {
    return (
      throttleResponse(error) ??
      NextResponse.json(
        { success: false, message: 'Admin login is temporarily unavailable.' },
        { status: 503 }
      )
    )
  }

  const a = createHash('sha256').update(password).digest()
  const b = createHash('sha256').update(expectedPassword).digest()

  if (!timingSafeEqual(a, b)) {
    try {
      await recordLoginFailure(request)
    } catch (error) {
      return (
        throttleResponse(error) ??
        NextResponse.json(
          {
            success: false,
            message: 'Admin login is temporarily unavailable.',
          },
          { status: 503 }
        )
      )
    }
    return NextResponse.json(
      { success: false, message: 'Incorrect password.' },
      { status: 403 }
    )
  }

  let token: string
  try {
    token = await createSessionToken()
  } catch {
    return NextResponse.json(
      { success: false, message: 'Admin login is temporarily unavailable.' },
      { status: 503 }
    )
  }

  await clearLoginFailures(request)

  const response = NextResponse.json({
    success: true,
    message: 'Logged in successfully.',
  })

  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: SESSION_MAX_AGE, // 7 days
    path: '/',
  })

  return response
}
