import {randomUUID, timingSafeEqual, webcrypto} from 'node:crypto'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import worker from './src/worker.js'

const env = {
  INTAKE_SECRET: 'test-only',
  SUPABASE_URL: 'https://abcdefghijklmnopqrst.supabase.co',
  SUPABASE_SECRET_KEY: 'sb_secret_test',
  CONTACT_LIMIT: {limit: vi.fn()},
}
const submission = {
  requestType: 'question',
  name: 'Synthetic sender',
  email: 'test@example.test',
  message: 'Synthetic Contact smoke test.',
}

function post(body = submission) {
  return worker.fetch(new Request('https://intake.example.test/requests/idempotent', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.INTAKE_SECRET}`,
      'Idempotency-Key': '8afd9c9f-2df1-46ee-9d2d-503ebcf8ce13',
      'X-Intake-Client': 'a'.repeat(64),
    },
    body: JSON.stringify(body),
  }), env)
}

describe('Supabase Contact Worker', () => {
  beforeEach(() => {
    env.CONTACT_LIMIT.limit.mockReset().mockResolvedValue({success: true})
    vi.stubGlobal('crypto', {
      randomUUID,
      subtle: {
        digest: webcrypto.subtle.digest.bind(webcrypto.subtle),
        timingSafeEqual: (a, b) => timingSafeEqual(Buffer.from(a), Buffer.from(b)),
      },
    })
  })

  afterEach(() => vi.unstubAllGlobals())

  it.each(['prospect', 'client', 'question'])('returns one saved receipt for parallel %s retries', async (requestType) => {
    const rows = new Map()
    vi.stubGlobal('fetch', vi.fn(async (_url, {body}) => {
      const {input} = JSON.parse(body)
      if (!rows.has(input.keyHash)) rows.set(input.keyHash, {...input, reference: 'REQ-1001'})
      return Response.json(rows.get(input.keyHash))
    }))
    const body = {...submission, requestType}
    const first = await Promise.all([post(body), post(body)])
    expect(first.map(({status}) => status)).toEqual([201, 201])
    const receipts = await Promise.all(first.map((response) => response.json()))
    expect(receipts[0]).toEqual(receipts[1])
    expect(receipts[0]).toMatchObject({reference: 'REQ-1001'})
    expect(rows.size).toBe(1)
    expect((await post({...body, message: 'Different synthetic message.'})).status).toBe(409)
  })

  it('blocks rate-limited submissions before storage', async () => {
    const storage = vi.fn()
    vi.stubGlobal('fetch', storage)
    env.CONTACT_LIMIT.limit.mockResolvedValueOnce({success: false})
    expect((await post()).status).toBe(429)
    expect(storage).not.toHaveBeenCalled()
  })

  it('denies unsigned reads and returns unavailable without a shared limit', async () => {
    const request = new Request('https://intake.example.test/requests')
    expect((await worker.fetch(request, env)).status).toBe(401)
    expect((await worker.fetch(request, {...env, CONTACT_LIMIT: undefined})).status).toBe(503)
  })
})
