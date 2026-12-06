export function hasSupabaseIntake(env) {
  return env.INTAKE_BACKEND === 'supabase'
}

export function supabaseIntakeConfigured(env) {
  return /^https:\/\/[a-z]{20}\.supabase\.co\/?$/.test(env.SUPABASE_URL ?? '') &&
    /^sb_secret_[A-Za-z0-9_-]+$/.test(env.SUPABASE_SECRET_KEY ?? '')
}

export async function contactStore(env, operation, input = {}) {
  const response = await fetch(new URL('/rest/v1/rpc/chroma_contact', env.SUPABASE_URL).href, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_SECRET_KEY,
      'Content-Type': 'application/json',
      'User-Agent': 'ChromaPages-Intake-Worker/1.0',
    },
    body: JSON.stringify({operation, input}),
    redirect: 'error',
    signal: AbortSignal.timeout(7_000),
  })
  if (!response.ok) {
    console.error(JSON.stringify({event: 'intake.storage_response_error', status: response.status}))
    void response.body?.cancel().catch(() => {})
    throw new Error(`Contact storage failed (${response.status})`)
  }
  return response.json()
}
