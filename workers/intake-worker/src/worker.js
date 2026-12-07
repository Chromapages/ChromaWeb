import {contactStore, supabaseIntakeConfigured} from './supabase.js'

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

async function create(request, env, key) {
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

  const digest = new Uint8Array(
    await crypto.subtle.digest('SHA-256', encoder.encode(key))
  )
  let keyHash = ''
  for (const byte of digest) keyHash += byte.toString(16).padStart(2, '0')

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
  const saved = await contactStore(env, 'save', {...submission, id, createdAt, keyHash})
  if (Object.entries(submission).some(([field, value]) => saved[field] !== value)) {
    return fail('idempotency_conflict', 409)
  }
  if (saved.id === id) log('intake.request_created')
  return json({
    ok: true,
    id: saved.id,
    reference: saved.reference,
    createdAt: saved.createdAt,
  }, 201)
}

async function list(params, env) {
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
  const cursor = params.get('cursor')
  let createdAt = null
  let seq = null
  if (cursor !== null) {
    const boundary = cursorPattern.exec(cursor)
    if (!boundary || boundary[0] !== cursor) return fail('invalid_query', 400)
    createdAt = boundary[1]
    seq = boundary[2]
    const timestamp = Date.parse(createdAt)
    if (
      !Number.isFinite(timestamp) ||
      new Date(timestamp).toISOString() !== createdAt ||
      BigInt(seq) > 9223372036854775807n
    )
      return fail('invalid_query', 400)
  }
  const results = await contactStore(env, 'list', {status, limit: limit + 1, createdAt, seq})
  let nextCursor = null
  if (results.length > limit) {
    results.pop()
    const last = results.at(-1)
    nextCursor = `${last.createdAt}~${last.pageSequence}`
  }
  for (const row of results) delete row.pageSequence
  log('intake.requests_listed')
  return json({ ok: true, requests: results, nextCursor })
}

async function patch(request, id, env) {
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
  const updated = await contactStore(env, 'patch', {id, status, notes, updatedAt})
  if (!updated) return fail('not_found', 404)
  log('intake.request_updated')
  return json({ ok: true, request: updated })
}

const worker = {
  async fetch(request, env) {
    const { pathname, searchParams } = new URL(request.url)
    const { method } = request
    if (method === 'GET' && pathname === '/health')
      return json({ ok: true, service: 'chromaweb-intake' })

    const { INTAKE_SECRET: secret } = env
    if (typeof secret !== 'string' || !secret.trim() || !supabaseIntakeConfigured(env) || !env.CONTACT_LIMIT) {
      console.error(JSON.stringify({ event: 'intake.error' }))
      return fail('service_unavailable', 503)
    }
    try {
      if (!(await hasValidBearer(request, secret))) {
        log('intake.unauthorized')
        return fail('unauthorized', 401)
      }
      if (pathname === '/ready' && method === 'GET') {
        const rows = await contactStore(env, 'list', {limit: 1})
        return Array.isArray(rows) ? new Response(null, {
          status: 204, headers: {'Cache-Control': 'no-store'},
        }) : fail('service_unavailable', 503)
      }
      if (pathname === '/requests/idempotent' && method === 'POST') {
        const key = request.headers.get('Idempotency-Key')
        if (key === null || !attemptKeyPattern.test(key))
          return fail('invalid_idempotency_key', 400)
        const client = request.headers.get('X-Intake-Client')
        if (!client || !/^[a-f0-9]{64}$/.test(client))
          return fail('service_unavailable', 503)
        if (!(await env.CONTACT_LIMIT.limit({ key: client })).success)
          return fail('too_many_requests', 429)
        return await create(request, env, key)
      }
      if (pathname === '/requests') {
        if (method === 'GET') return await list(searchParams, env)
      }
      const item = /^\/requests\/([^/]+)$/.exec(pathname)
      if (item && method === 'PATCH') {
        if (!uuidPattern.test(item[1])) return fail('invalid_id', 400)
        return await patch(request, item[1].toLowerCase(), env)
      }
      return fail('not_found', 404)
    } catch (error) {
      console.error(JSON.stringify({
        event: 'intake.error',
        kind: error?.name ?? 'UnknownError',
      }))
      return fail('internal_error', 500)
    }
  },
}

export default worker
