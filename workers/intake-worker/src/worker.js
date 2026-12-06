import {
  deliverInquiries,
  openBotPreviewEnabled,
  queueInquiry,
  readInquiry,
} from './openbot.js'
import {contactStore, hasSupabaseIntake, supabaseIntakeConfigured} from './supabase.js'

const statuses = new Set(['new', 'active', 'in_review', 'done'])
const requestTypes = new Set(['prospect', 'client', 'question'])
const intakeFields = new Set([
  'requestType',
  'name',
  'email',
  'company',
  'projectType',
  'budgetRange',
  'message',
])
const patchFields = new Set(['status', 'notes'])
const emailPattern =
  /^(?!\.)(?!.*\.\.)[A-Za-z0-9_'+.\-]*[A-Za-z0-9_+\-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const attemptKeyPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const columns = `id, reference, status, request_type AS requestType, name, email, company,
  project_type AS projectType, budget_range AS budgetRange, message, notes,
  created_at AS createdAt, updated_at AS updatedAt`
const bookingColumns = `${columns}, CASE WHEN booking_token IS NULL THEN 'untracked' ELSE
  COALESCE((SELECT status FROM intake_booking_status WHERE request_id = intake_requests.id), 'not_booked')
  END AS bookingStatus`

function bookingEligibility(row) {
  if (row.bookingStatus !== undefined) {
    row.bookingNudgeEligible =
      row.requestType === 'prospect' && row.bookingStatus === 'not_booked'
  }
}
const encoder = new TextEncoder()
const maxBodyBytes = 32 * 1024
const cursorPattern =
  /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)~([1-9]\d{0,18})$/

function json(body, status = 200) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  })
}

function fail(error, status) {
  return json({ ok: false, error }, status)
}

function log(event) {
  console.log(JSON.stringify({ event }))
}

async function hasValidBearer(request, secret) {
  const token = /^Bearer +([^\s,]+)$/i.exec(
    request.headers.get('Authorization') ?? ''
  )?.[1]
  if (!token) return false
  const [provided, expected] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(token)),
    crypto.subtle.digest('SHA-256', encoder.encode(secret)),
  ])
  return crypto.subtle.timingSafeEqual(provided, expected)
}

async function readObject(request, allowed) {
  if (Number(request.headers.get('content-length')) > maxBodyBytes) {
    return fail('payload_too_large', 413)
  }
  let body
  try {
    const reader = request.body?.getReader()
    const decoder = new TextDecoder()
    let bytes = 0
    let text = ''
    while (reader) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxBodyBytes) {
        void reader.cancel().catch(() => {})
        return fail('payload_too_large', 413)
      }
      text += decoder.decode(value, { stream: true })
    }
    body = JSON.parse(text + decoder.decode())
  } catch {
    return fail('invalid_request', 400)
  }
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => !allowed.has(key))
  )
    return fail('invalid_request', 400)
  return body
}

async function create(request, env, ctx, key) {
  const db = env.DB
  const capture = env.LOCAL_CAPTURE === true
  const bookings = env.LOCAL_BOOKINGS === true
  const openBot = openBotPreviewEnabled(env)
  const deliver = (id) => {
    if (openBot && ctx) {
      ctx.waitUntil(
        deliverInquiries(env, id).catch(() => {
          console.error(JSON.stringify({ event: 'intake.openbot_dispatch_error' }))
        })
      )
    }
  }
  const body = await readObject(request, intakeFields)
  if (body instanceof Response) return body
  const {
    requestType,
    name,
    email,
    company = '',
    projectType = '',
    budgetRange = '',
    message,
  } = body
  if (
    !requestTypes.has(requestType) ||
    typeof name !== 'string' ||
    name.length > 120 ||
    name.trim().length < 2 ||
    typeof email !== 'string' ||
    email.length > 254 ||
    !emailPattern.test(email.trim()) ||
    typeof company !== 'string' ||
    company.length > 120 ||
    typeof projectType !== 'string' ||
    projectType.length > 120 ||
    typeof budgetRange !== 'string' ||
    budgetRange.length > 120 ||
    typeof message !== 'string' ||
    message.length > 10000 ||
    message.trim().length < 10
  ) {
    return fail('invalid_request', 400)
  }

  let keyHash
  if (key !== undefined) {
    const digest = new Uint8Array(
      await crypto.subtle.digest('SHA-256', encoder.encode(key))
    )
    keyHash = ''
    for (const byte of digest) keyHash += byte.toString(16).padStart(2, '0')
  }

  const submission = {
    requestType,
    name: name.trim(),
    email: email.trim(),
    company: company.trim(),
    projectType,
    budgetRange,
    message,
  }
  const id = crypto.randomUUID()
  const createdAt = new Date().toISOString()
  const respond = (saved) => {
    if (Object.entries(submission).some(([field, value]) => saved[field] !== value)) {
      return fail('idempotency_conflict', 409)
    }
    if (saved.id === id) log('intake.request_created')
    deliver(saved.id)
    return json({
      ok: true,
      id: saved.id,
      reference: saved.reference,
      createdAt: saved.createdAt,
      bookingToken: saved.bookingToken ?? undefined,
    }, 201)
  }
  if (hasSupabaseIntake(env)) {
    const saved = await contactStore(env, 'save', {
      ...submission, id, createdAt, keyHash, queueOpenBot: openBot,
    })
    return respond(saved)
  }

  // The UUID reference satisfies NOT NULL and cannot escape the transaction.
  const statements = [
    db
      .prepare(
        `INSERT INTO intake_requests
      (id, reference, request_type, name, email, company, project_type, budget_range, message, created_at, updated_at${keyHash ? ', submission_key_hash' : ''})
      SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?${
        keyHash
          ? `, ?
      WHERE NOT EXISTS (SELECT 1 FROM intake_requests WHERE submission_key_hash = ?)
      ON CONFLICT(submission_key_hash) DO NOTHING`
          : ''
      }`
      )
      .bind(
        id,
        id,
        ...Object.values(submission),
        createdAt,
        createdAt,
        ...(keyHash ? [keyHash, keyHash] : [])
      ),
    db
      .prepare(
        `UPDATE intake_requests SET reference = printf('REQ-%04d', seq)
      WHERE id = ? RETURNING reference`
      )
      .bind(id),
  ]
  const bookingToken = bookings ? crypto.randomUUID() : undefined
  if (bookingToken) {
    statements.push(
      db
        .prepare('UPDATE intake_requests SET booking_token = ? WHERE id = ?')
        .bind(bookingToken, id)
    )
  }
  if (capture) {
    statements.push(
      db
        .prepare(
          `INSERT INTO intake_notifications (request_id, kind)
      SELECT id, 'internal' FROM intake_requests WHERE id = ?
      UNION ALL SELECT id, 'acknowledgment' FROM intake_requests WHERE id = ?`
        )
        .bind(id, id)
    )
  }
  if (openBot) statements.push(queueInquiry(db, id))
  if (keyHash) {
    statements.push(
      db
        .prepare(
          `SELECT ${columns}${bookings ? ', booking_token AS bookingToken' : ''}
      FROM intake_requests WHERE submission_key_hash = ?`
        )
        .bind(keyHash)
    )
    const {
      results: [saved],
    } = (await db.batch(statements)).at(-1)
    return respond(saved)
  }
  const [
    ,
    {
      results: [{ reference }],
    },
  ] = await db.batch(statements)
  log('intake.request_created')
  deliver(id)
  return json({ ok: true, id, reference, createdAt, bookingToken }, 201)
}

async function list(params, env, bookings) {
  for (const key of params.keys()) {
    if (key !== 'status' && key !== 'limit' && key !== 'cursor')
      return fail('invalid_query', 400)
  }
  if (
    params.getAll('status').length > 1 ||
    params.getAll('limit').length > 1 ||
    params.getAll('cursor').length > 1
  )
    return fail('invalid_query', 400)
  const status = params.get('status')
  const rawLimit = params.get('limit')
  const limit = rawLimit === null ? 50 : Number(rawLimit)
  if (
    (status !== null && !statuses.has(status)) ||
    (rawLimit !== null && (!/^\d+$/.test(rawLimit) || limit < 1 || limit > 100))
  ) {
    return fail('invalid_query', 400)
  }
  const conditions = []
  const values = []
  if (status !== null) {
    conditions.push('status = ?')
    values.push(status)
  }
  const cursor = params.get('cursor')
  if (cursor !== null) {
    const boundary = cursorPattern.exec(cursor)
    if (!boundary || boundary[0] !== cursor) return fail('invalid_query', 400)
    const [, createdAt, seq] = boundary
    const timestamp = Date.parse(createdAt)
    if (
      !Number.isFinite(timestamp) ||
      new Date(timestamp).toISOString() !== createdAt ||
      BigInt(seq) > 9223372036854775807n
    )
      return fail('invalid_query', 400)
    conditions.push('(created_at, seq) < (?, CAST(? AS INTEGER))')
    values.push(createdAt, seq)
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  // Keep the SQLite sequence exact without exposing a new request field.
  const results = hasSupabaseIntake(env)
    ? await contactStore(env, 'list', {
        status, limit: limit + 1,
        createdAt: cursor ? values.at(-2) : null,
        seq: cursor ? values.at(-1) : null,
      })
    : (await env.DB
        .prepare(
          `SELECT ${bookings ? bookingColumns : columns}, CAST(seq AS TEXT) AS pageSequence
        FROM intake_requests ${where} ORDER BY created_at DESC, seq DESC LIMIT ?`
        )
        .bind(...values, limit + 1)
        .all()).results
  let nextCursor = null
  if (results.length > limit) {
    results.pop()
    const last = results.at(-1)
    nextCursor = `${last.createdAt}~${last.pageSequence}`
  }
  for (const row of results) {
    delete row.pageSequence
    if (bookings) bookingEligibility(row)
  }
  log('intake.requests_listed')
  return json({ ok: true, requests: results, nextCursor })
}

async function patch(request, id, env, bookings) {
  const body = await readObject(request, patchFields)
  if (body instanceof Response) return body
  const { status, notes } = body
  if (
    (status === undefined && notes === undefined) ||
    (status !== undefined && !statuses.has(status)) ||
    (notes !== undefined && (typeof notes !== 'string' || notes.length > 5000))
  ) {
    return fail('invalid_request', 400)
  }
  const updatedAt = new Date().toISOString()
  const updated = hasSupabaseIntake(env)
    ? await contactStore(env, 'patch', {id, status, notes, updatedAt})
    : await env.DB
        .prepare(
          `UPDATE intake_requests
        SET status = COALESCE(?, status), notes = COALESCE(?, notes), updated_at = ?
        WHERE id = ? RETURNING ${bookings ? bookingColumns : columns}`
        )
        .bind(status ?? null, notes ?? null, updatedAt, id)
        .first()
  if (!updated) return fail('not_found', 404)
  if (bookings) bookingEligibility(updated)
  log('intake.request_updated')
  return json({ ok: true, request: updated })
}

async function remove(id, env) {
  const deleted = hasSupabaseIntake(env)
    ? await contactStore(env, 'remove', {id})
    : await env.DB
        .prepare('DELETE FROM intake_requests WHERE id = ? RETURNING id')
        .bind(id)
        .first()
  if (!deleted) return fail('not_found', 404)
  log('intake.request_deleted')
  return json({ ok: true, deleted: true })
}

export default {
  async fetch(request, env, ctx) {
    const { pathname, searchParams } = new URL(request.url)
    const { method } = request
    if (method === 'GET' && pathname === '/health')
      return json({ ok: true, service: 'chromaweb-intake' })

    const { INTAKE_SECRET: secret, DB: db } = env
    const storageConfigured = hasSupabaseIntake(env) ? supabaseIntakeConfigured(env) : db
    if (typeof secret !== 'string' || !secret.trim() || !storageConfigured) {
      console.error(JSON.stringify({ event: 'intake.error' }))
      return fail('service_unavailable', 503)
    }
    try {
      if (pathname.startsWith('/triage/')) {
        if (!openBotPreviewEnabled(env)) return fail('not_found', 404)
        const inquiry = /^\/triage\/inquiries\/([^/]+)$/.exec(pathname)
        const lookup = method === 'GET' && inquiry
        const dispatch = method === 'POST' && pathname === '/triage/dispatch'
        if (!lookup && !dispatch) return fail('not_found', 404)
        const {
          OPENBOT_TRIAGE_READ_KEY: readKey,
          OPENBOT_TRIAGE_DISPATCH_KEY: dispatchKey,
        } = env
        const scopedKey = lookup ? readKey : dispatchKey
        if (
          typeof scopedKey !== 'string' ||
          !/^[A-Za-z0-9_-]{32,}$/.test(scopedKey) ||
          scopedKey === secret ||
          readKey === dispatchKey
        )
          return fail('service_unavailable', 503)
        if (!(await hasValidBearer(request, scopedKey)))
          return fail('unauthorized', 401)
        if (searchParams.size) return fail('invalid_query', 400)
        if (dispatch) return json({ ok: true, ...(await deliverInquiries(env)) })
        if (!uuidPattern.test(inquiry[1])) return fail('invalid_id', 400)
        const record = await readInquiry(env, inquiry[1].toLowerCase())
        return record
          ? json({ ok: true, inquiry: record })
          : fail('not_found', 404)
      }
      if (!(await hasValidBearer(request, secret))) {
        log('intake.unauthorized')
        return fail('unauthorized', 401)
      }
      const bookings = env.LOCAL_BOOKINGS === true
      if (pathname === '/requests/idempotent' && method === 'POST') {
        const key = request.headers.get('Idempotency-Key')
        if (key === null || !attemptKeyPattern.test(key))
          return fail('invalid_idempotency_key', 400)
        return await create(request, env, ctx, key)
      }
      if (pathname === '/requests') {
        if (method === 'POST')
          return await create(request, env, ctx)
        if (method === 'GET') return await list(searchParams, env, bookings)
      }
      const item = /^\/requests\/([^/]+)$/.exec(pathname)
      if (item && (method === 'PATCH' || method === 'DELETE')) {
        if (!uuidPattern.test(item[1])) return fail('invalid_id', 400)
        const id = item[1].toLowerCase()
        return method === 'PATCH'
          ? await patch(request, id, env, bookings)
          : await remove(id, env)
      }
      return fail('not_found', 404)
    } catch (error) {
      console.error(JSON.stringify({
        event: 'intake.error',
        ...(hasSupabaseIntake(env) ? {kind: error?.name ?? 'UnknownError'} : {}),
      }))
      return fail('internal_error', 500)
    }
  },
}
