import 'server-only'

export const DEFAULT_JSON_LIMIT = 64 * 1024

export type JsonReadResult =
  | { ok: true; value: unknown }
  | { ok: false; status: 400 | 413; message: string }

/**
 * Reads and parses a JSON request body without buffering more than `maxBytes`.
 * `Content-Length` is only a hint; the streamed byte count is authoritative.
 */
export async function readJsonBody(
  request: Request,
  maxBytes = DEFAULT_JSON_LIMIT
): Promise<JsonReadResult> {
  const declared = Number(request.headers.get('content-length'))
  if (Number.isFinite(declared) && declared > maxBytes) {
    return { ok: false, status: 413, message: 'Request body is too large.' }
  }

  let text = ''
  try {
    const reader = request.body?.getReader()
    const decoder = new TextDecoder()
    let bytes = 0
    while (reader) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxBytes) {
        void reader.cancel().catch(() => {})
        return { ok: false, status: 413, message: 'Request body is too large.' }
      }
      text += decoder.decode(value, { stream: true })
    }
    text += decoder.decode()
  } catch {
    return { ok: false, status: 400, message: 'Invalid request body.' }
  }

  try {
    return { ok: true, value: JSON.parse(text) }
  } catch {
    return { ok: false, status: 400, message: 'Invalid request body.' }
  }
}
