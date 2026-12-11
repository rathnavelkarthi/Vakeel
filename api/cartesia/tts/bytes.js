// Production proxy for Cartesia text-to-speech (audio bytes).
// Replaces the Vite dev proxy rule /api/cartesia -> CARTESIA_API_BASE.
//
// Method / origin / per-IP rate limit / optional Supabase auth / body-size cap
// live in api/_lib/guard.js; body reading, abort wiring and usage logging live
// in api/_lib/proxy.js. This file only owns the upstream call.

import { guardRequest } from '../../_lib/guard.js'
import { proxyJson, logUsage } from '../../_lib/proxy.js'

const BASE = (process.env.CARTESIA_API_BASE || 'https://api.cartesia.ai').replace(/\/$/, '')
const KEY = process.env.CARTESIA_API_KEY || ''

const ROUTE = 'cartesia.tts.bytes'
const MAX_BODY_BYTES = 8 * 1024 // 8 KB — the TTS payload is a short JSON document
const MAX_PER_MINUTE = 30
const UPSTREAM_TIMEOUT_MS = 30_000

export default async function handler(req, res) {
  const startedAt = Date.now()

  const guard = await guardRequest(req, res, {
    route: ROUTE,
    maxBodyBytes: MAX_BODY_BYTES,
    maxPerMinute: MAX_PER_MINUTE,
  })
  if (!guard.ok) return

  if (!KEY) {
    res.status(500).json({ error: 'CARTESIA_API_KEY is not set' })
    logUsage({
      route: ROUTE,
      status: 500,
      ms: Date.now() - startedAt,
      bytesIn: guard.body.length,
      bytesOut: 0,
    })
    return
  }

  const raw = guard.body

  const result = await proxyJson({
    req,
    res,
    url: `${BASE}/tts/bytes`,
    headers: {
      Authorization: `Bearer ${KEY}`,
      'Cartesia-Version': '2025-04-16',
      'Content-Type': 'application/json',
      'User-Agent': 'VakeelApp/1.0',
    },
    body: raw && raw.length > 0 ? raw : '{}',
    timeoutMs: UPSTREAM_TIMEOUT_MS,
    defaultContentType: 'audio/mpeg',
    responseHeaders: { 'Cache-Control': 'no-store' },
    responseType: 'buffer',
  })

  logUsage({
    route: ROUTE,
    status: result.status,
    ms: Date.now() - startedAt,
    bytesIn: raw.length,
    bytesOut: result.bytesOut,
  })
}
