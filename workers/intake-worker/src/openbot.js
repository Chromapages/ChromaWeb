import {contactStore, hasSupabaseIntake} from './supabase.js'

const encoder = new TextEncoder()

export function openBotPreviewEnabled(env) {
  return env.OPENBOT_TRIAGE_ENVIRONMENT === 'preview'
}

export async function readInquiry(env, id) {
  if (hasSupabaseIntake(env)) return contactStore(env, 'triage_read', {id})
  return env.DB
    .prepare(
      `SELECT r.id, r.reference, r.request_type AS requestType, r.message
       FROM intake_openbot_events e JOIN intake_requests r ON r.id = e.request_id
       WHERE e.request_id = ?`
    )
    .bind(id)
    .first()
}

export function queueInquiry(db, id) {
  return db
    .prepare(
      `INSERT INTO intake_openbot_events (request_id)
       SELECT id FROM intake_requests WHERE id = ?`
    )
    .bind(id)
}

export async function deliverInquiries(env, id = null) {
  const results = hasSupabaseIntake(env)
    ? await contactStore(env, 'triage_pending', {id})
    : (await env.DB.prepare(
    `SELECT r.id, r.reference, r.request_type AS requestType, r.created_at AS createdAt
     FROM intake_openbot_events e JOIN intake_requests r ON r.id = e.request_id
     WHERE e.delivered_at IS NULL AND (? IS NULL OR e.request_id = ?)
     ORDER BY r.seq LIMIT 10`
  )
    .bind(id, id)
    .all()).results

  const outcomes = await Promise.all(
    results.map((row) => deliverInquiry(env, row))
  )
  if (id !== null) return
  const delivered = outcomes.filter(Boolean).length
  const pending = hasSupabaseIntake(env)
    ? await contactStore(env, 'triage_count')
    : (await env.DB.prepare(
    'SELECT COUNT(*) AS pending FROM intake_openbot_events WHERE delivered_at IS NULL'
  )
    .bind()
    .first()).pending
  return { attempted: results.length, delivered, pending }
}

async function deliverInquiry(env, row) {
  const url = env.OPENBOT_WEBHOOK_URL
  const secret = env.OPENBOT_WEBHOOK_SECRET
  if (
    typeof url !== 'string' ||
    !/^https:\/\/signal\.openbot\.run\/v1\/webhooks\/[a-z0-9-]+$/.test(url) ||
    typeof secret !== 'string' ||
    !secret.trim()
  ) {
    console.error(JSON.stringify({ event: 'intake.openbot_unconfigured' }))
    return false
  }

  try {
    const timestamp = String(Math.floor(Date.now() / 1000))
    // The same saved inquiry uses this ID for every delivery, including replays.
    const deliveryId = `chromaweb.preview.${row.id}`
    const body = JSON.stringify({
      type: 'chromapages.inquiry.created',
      occurredAt: row.createdAt,
      data: {
        environment: 'preview',
        inquiryId: row.id,
        reference: row.reference,
        requestType: row.requestType,
      },
    })
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    )
    const signature = await crypto.subtle.sign(
      'HMAC', key, encoder.encode(`${timestamp}.${deliveryId}.${body}`)
    )
    const hex = Array.from(new Uint8Array(signature), (byte) =>
      byte.toString(16).padStart(2, '0')
    ).join('')
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-openbot-timestamp': timestamp,
        'x-openbot-delivery-id': deliveryId,
        'x-openbot-signature': `sha256=${hex}`,
      },
      body,
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    })
    void response.body?.cancel().catch(() => {})
    // OpenBot returns 202 on acceptance and 200 for a duplicate delivery ID.
    if (response.status !== 202 && response.status !== 200) {
      console.error(JSON.stringify({ event: 'intake.openbot_not_accepted', status: response.status }))
      return false
    }
    const deliveredAt = new Date().toISOString()
    if (hasSupabaseIntake(env)) {
      await contactStore(env, 'triage_delivered', {id: row.id, deliveredAt})
    } else {
      await env.DB.prepare(
        `UPDATE intake_openbot_events SET delivered_at = ?
         WHERE request_id = ? AND delivered_at IS NULL`
      )
        .bind(deliveredAt, row.id)
        .all()
    }
    return true
  } catch {
    console.error(JSON.stringify({ event: 'intake.openbot_delivery_error' }))
    return false
  }
}
