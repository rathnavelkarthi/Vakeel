// Production proxy for the chat model.
// The Vite dev server proxies /api/llm -> STARTUP_API_BASE. Vercel cannot run
// that proxy, so this function forwards the same path to the same upstream and
// streams the SSE answer back to the browser.
//
// Method / origin / per-IP rate limit / optional Supabase auth / body-size cap
// live in api/_lib/guard.js; body reading, abort wiring, streaming and usage
// logging live in api/_lib/proxy.js. This file only owns the upstream call.

import { guardRequest } from '../../_lib/guard.js'
import { proxyStream, logUsage } from '../../_lib/proxy.js'

const BASE = (process.env.STARTUP_API_BASE || 'https://startupapi.io/v1').replace(/\/$/, '')
const KEY = process.env.STARTUP_API_KEY || ''

const ROUTE = 'llm.chat.completions'
const MAX_BODY_BYTES = 64 * 1024 // 64 KB
const MAX_PER_MINUTE = 20
// Matches maxDuration in vercel.json — a longer stream is cut off anyway.
const UPSTREAM_TIMEOUT_MS = 60_000

export default async function handler(req, res) {
  const startedAt = Date.now()

  const guard = await guardRequest(req, res, {
    route: ROUTE,
    maxBodyBytes: MAX_BODY_BYTES,
    maxPerMinute: MAX_PER_MINUTE,
  })
  if (!guard.ok) return

  if (!KEY) {
    res.status(500).json({ error: 'STARTUP_API_KEY is not set' })
    logUsage({
      route: ROUTE,
      status: 500,
      ms: Date.now() - startedAt,
      bytesIn: guard.body.length,
      bytesOut: 0,
    })
    return
  }

  let body
  try {
    body = JSON.parse(guard.body.toString('utf8') || '{}')
  } catch {
    res.status(400).json({ error: 'Invalid JSON body' })
    logUsage({
      route: ROUTE,
      status: 400,
      ms: Date.now() - startedAt,
      bytesIn: guard.body.length,
      bytesOut: 0,
    })
    return
  }

  // Streaming is forced: the client always expects SSE, never a JSON completion.
  const payload = { ...body, stream: true }

  const result = await proxyStream({
    req,
    res,
    url: `${BASE}/chat/completions`,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${KEY}`,
      'User-Agent': 'VakeelApp/1.0',
    },
    body: JSON.stringify(payload),
    timeoutMs: UPSTREAM_TIMEOUT_MS,
    responseHeaders: {
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  })

  logUsage({
    route: ROUTE,
    status: result.status,
    ms: Date.now() - startedAt,
    bytesIn: guard.body.length,
    bytesOut: result.bytesOut,
  })
}
