// Shared plumbing for the Vercel API proxy routes in api/.
//
// Vercel ignores files and directories whose name starts with "_", so nothing
// in api/_lib/ is ever exposed as a route — these modules are import-only.
//
// The route files stay thin on purpose: they declare the upstream URL, the
// upstream headers and the response headers they own, and everything else
// (body reading, size caps, abort wiring, streaming, usage logging) lives here.

const DEFAULT_MAX_BYTES = 1024 * 1024
const DEFAULT_TIMEOUT_MS = 30_000

/** Thrown by readRaw() when the request body exceeds the configured cap. */
export class BodyTooLargeError extends Error {
  constructor(maxBytes) {
    super(`Request body exceeds ${maxBytes} bytes`)
    this.name = 'BodyTooLargeError'
    this.maxBytes = maxBytes
  }
}

/**
 * Read the raw request body into a Buffer, refusing to buffer more than
 * `maxBytes`. Bytes are counted while streaming, so an oversized upload is
 * rejected without ever being held in memory.
 *
 * Vercel's Node runtime may already have parsed `req.body` before the handler
 * runs; those cases are preserved exactly as the previous per-route helper did.
 */
export async function readRaw(req, maxBytes = DEFAULT_MAX_BYTES) {
  const pre = req.body

  if (Buffer.isBuffer(pre)) {
    if (pre.length > maxBytes) throw new BodyTooLargeError(maxBytes)
    return pre
  }

  if (typeof pre === 'string') {
    const buffer = Buffer.from(pre)
    if (buffer.length > maxBytes) throw new BodyTooLargeError(maxBytes)
    return buffer
  }

  if (pre && typeof pre === 'object') {
    const contentType = String(req.headers?.['content-type'] || '')
    if (contentType.includes('application/json')) {
      // Re-serialise the pre-parsed JSON so callers still get raw bytes.
      const buffer = Buffer.from(JSON.stringify(pre), 'utf8')
      if (buffer.length > maxBytes) throw new BodyTooLargeError(maxBytes)
      return buffer
    }
    // Anything else falls through to the stream below.
  }

  const chunks = []
  let total = 0
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    total += buffer.length
    if (total > maxBytes) throw new BodyTooLargeError(maxBytes)
    chunks.push(buffer)
  }
  return Buffer.concat(chunks, total)
}

/**
 * Abort `controller` when the client goes away.
 *
 * `req` also emits 'close' the moment the request body has been fully
 * consumed — long before the response is finished — so the handler must only
 * treat it as a disconnect once the socket or the response is really gone.
 * Without that check every streamed answer would be aborted immediately.
 */
function linkClientAbort(req, res, controller) {
  const onClose = () => {
    if (res.writableEnded || res.writableFinished) return
    const socketGone = Boolean(req.socket && req.socket.destroyed)
    if (!res.destroyed && !socketGone) return
    controller.abort()
  }

  req.on('close', onClose)
  res.on('close', onClose)

  return () => {
    req.off?.('close', onClose)
    res.off?.('close', onClose)
  }
}

/** Combine the disconnect signal with an AbortSignal.timeout for the upstream. */
function withTimeout(signal, timeoutMs) {
  const timeout = AbortSignal.timeout(timeoutMs)
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any([signal, timeout])
  }
  const combined = new AbortController()
  const abort = () => combined.abort()
  if (signal.aborted || timeout.aborted) combined.abort()
  else {
    signal.addEventListener('abort', abort, { once: true })
    timeout.addEventListener('abort', abort, { once: true })
  }
  return combined.signal
}

function applyResponseHeaders(res, upstream, defaultContentType, responseHeaders) {
  res.status(upstream.status)
  res.setHeader('Content-Type', upstream.headers.get('content-type') || defaultContentType)
  for (const [key, value] of Object.entries(responseHeaders)) res.setHeader(key, value)
}

/**
 * Forward a request upstream and relay status + content type + body.
 *
 * `responseType: 'text'` relays `upstream.text()` through `res.send(string)`;
 * the default `'buffer'` relays the raw bytes, which is what the audio route
 * needs. A failed upstream call answers 502 with the long-standing JSON shape
 * `{ error: 'Upstream request failed: <message>' }`.
 */
export async function proxyJson({
  req,
  res,
  url,
  headers,
  body,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  defaultContentType = 'application/json',
  responseHeaders = {},
  responseType = 'buffer',
}) {
  const controller = new AbortController()
  const detach = linkClientAbort(req, res, controller)

  let upstream
  try {
    upstream = await fetch(url, {
      method: 'POST',
      headers,
      body,
      signal: withTimeout(controller.signal, timeoutMs),
    })
  } catch (err) {
    detach()
    res.status(502).json({ error: `Upstream request failed: ${err.message}` })
    return { status: 502, bytesOut: 0, error: err }
  }

  let payload
  let bytesOut
  try {
    if (responseType === 'text') {
      const text = await upstream.text()
      payload = text
      bytesOut = Buffer.byteLength(text, 'utf8')
    } else {
      const buffer = Buffer.from(await upstream.arrayBuffer())
      payload = buffer
      bytesOut = buffer.length
    }
  } catch (err) {
    detach()
    res.status(502).json({ error: `Upstream request failed: ${err.message}` })
    return { status: 502, bytesOut: 0, error: err }
  }

  detach()
  applyResponseHeaders(res, upstream, defaultContentType, responseHeaders)
  res.send(payload)
  return { status: upstream.status, bytesOut }
}

/**
 * Forward a request upstream and pipe the response body straight through.
 *
 * The SSE relay is byte-for-byte: every chunk read from the upstream reader is
 * written to `res` unchanged. The read loop is wrapped in try/catch so a dying
 * upstream (or an aborted client) ends the response instead of throwing, and a
 * client disconnect aborts the upstream fetch so we stop paying for tokens
 * nobody will read.
 */
export async function proxyStream({
  req,
  res,
  url,
  headers,
  body,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  defaultContentType = 'application/json',
  responseHeaders = {},
}) {
  const controller = new AbortController()
  const detach = linkClientAbort(req, res, controller)

  let upstream
  try {
    upstream = await fetch(url, {
      method: 'POST',
      headers,
      body,
      signal: withTimeout(controller.signal, timeoutMs),
    })
  } catch (err) {
    detach()
    res.status(502).json({ error: `Upstream request failed: ${err.message}` })
    return { status: 502, bytesOut: 0, error: err }
  }

  applyResponseHeaders(res, upstream, defaultContentType, responseHeaders)

  if (!upstream.body) {
    const text = await upstream.text()
    detach()
    res.end(text)
    return { status: upstream.status, bytesOut: Buffer.byteLength(text, 'utf8') }
  }

  const reader = upstream.body.getReader()
  let bytesOut = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      const chunk = Buffer.from(value)
      bytesOut += chunk.length
      res.write(chunk)
    }
  } catch (err) {
    // Headers are already on the wire, so the only honest thing left to do is
    // stop the upstream and close the response.
    try {
      await reader.cancel()
    } catch {
      // the upstream is already gone
    }
    detach()
    if (!res.writableEnded) res.end()
    return { status: upstream.status, bytesOut, error: err }
  }

  detach()
  res.end()
  return { status: upstream.status, bytesOut }
}

/**
 * One structured JSON line per request to stdout.
 *
 * Only counters are logged. API keys, Authorization headers, cookies, request
 * bodies and response bodies are never passed in and never written.
 */
export function logUsage({ route, status, ms, bytesIn = 0, bytesOut = 0 }) {
  try {
    process.stdout.write(
      `${JSON.stringify({
        event: 'api_usage',
        ts: new Date().toISOString(),
        route: String(route || 'unknown'),
        status: Number(status) || 0,
        ms: Math.max(0, Math.round(Number(ms) || 0)),
        bytesIn: Math.max(0, Number(bytesIn) || 0),
        bytesOut: Math.max(0, Number(bytesOut) || 0),
      })}\n`
    )
  } catch {
    // Logging must never break a response.
  }
}
