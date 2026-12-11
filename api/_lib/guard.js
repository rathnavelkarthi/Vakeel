// Request guard shared by every Vercel API proxy route in api/.
//
// Vercel ignores files and directories whose name starts with "_", so nothing
// in api/_lib/ is ever exposed as a route.
//
// Order of checks (cheapest and most decisive first, body read last so an
// unauthenticated or rate-limited caller can never make us buffer a payload):
//   1. method        -> 405 + Allow: POST
//   2. origin        -> 403
//   3. rate limit    -> 429 + Retry-After
//   4. optional auth -> 401 (only when REQUIRE_API_AUTH === 'true')
//   5. body size cap -> 413

import { readRaw, logUsage, BodyTooLargeError } from './proxy.js'

// ---------------------------------------------------------------------------
// Rate limiting
// ---------------------------------------------------------------------------
// LIMITATION, stated deliberately: this is an in-memory token bucket that lives
// inside a single warm serverless instance. Vercel runs many instances in
// parallel and recycles them, so this is best-effort abuse dampening only — a
// determined caller spread across instances can exceed the nominal limit, and a
// cold start resets the bucket. Real enforcement across instances requires a
// durable shared store (Upstash Redis / Vercel KV / a Supabase RPC counter).
// The limits below are therefore a safety rail, not a billing control.
const BUCKETS = new Map()
const PRUNE_INTERVAL_MS = 60_000
const BUCKET_IDLE_MS = 10 * 60_000
let lastPruneAt = 0

function pruneBuckets(now) {
  if (now - lastPruneAt < PRUNE_INTERVAL_MS) return
  lastPruneAt = now
  for (const [key, bucket] of BUCKETS) {
    if (now - bucket.updatedAt > BUCKET_IDLE_MS) BUCKETS.delete(key)
  }
}

function clientIp(req) {
  const forwarded = req.headers?.['x-forwarded-for']
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded
  if (typeof raw === 'string' && raw.trim()) {
    const firstHop = raw.split(',')[0].trim()
    if (firstHop) return firstHop
  }
  return req.socket?.remoteAddress || 'unknown'
}

function takeToken(key, maxPerMinute, now) {
  const refillPerMs = maxPerMinute / 60_000
  let bucket = BUCKETS.get(key)
  if (!bucket) {
    bucket = { tokens: maxPerMinute, updatedAt: now }
    BUCKETS.set(key, bucket)
  }
  const elapsed = Math.max(0, now - bucket.updatedAt)
  bucket.tokens = Math.min(maxPerMinute, bucket.tokens + elapsed * refillPerMs)
  bucket.updatedAt = now

  if (bucket.tokens >= 1) {
    bucket.tokens -= 1
    return { allowed: true, retryAfterSec: 0 }
  }
  const msUntilNextToken = (1 - bucket.tokens) / refillPerMs
  return { allowed: false, retryAfterSec: Math.max(1, Math.ceil(msUntilNextToken / 1000)) }
}

// ---------------------------------------------------------------------------
// Origin allowlist
// ---------------------------------------------------------------------------
// A request with no Origin header is always allowed: the Capacitor Android app
// and server-to-server callers send none, and this guard must never block the
// native app. When ALLOWED_ORIGINS is unset the allowlist is not enforced at
// all (it is opt-in), so nothing that works today starts failing; when it is
// set, only the listed origins plus same-origin requests are accepted.
function isOriginAllowed(req) {
  const origin = req.headers?.origin
  if (!origin) return true

  const configured = process.env.ALLOWED_ORIGINS
  if (!configured || !configured.trim()) return true

  const allowed = configured
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
  if (allowed.includes('*')) return true

  const originValue = String(origin).toLowerCase()
  if (allowed.some((value) => value.toLowerCase() === originValue)) return true

  const host = req.headers?.host
  if (host) {
    try {
      if (new URL(originValue).host.toLowerCase() === String(host).toLowerCase()) return true
    } catch {
      // Malformed Origin header — treat as not allowed.
    }
  }
  return false
}

// ---------------------------------------------------------------------------
// Optional Supabase JWT verification
// ---------------------------------------------------------------------------
// DELIBERATE, DOCUMENTED CHOICE: auth is opt-in and off by default. Guest
// access must keep working until Supabase Auth ships in the client, so the
// guard only rejects when REQUIRE_API_AUTH is exactly 'true'. Anything else
// (unset, 'false', '1', empty) leaves the routes open, exactly as before.
async function verifySupabaseSession(req) {
  const header = req.headers?.authorization
  const match = /^Bearer\s+(.+)$/i.exec(String(header || '').trim())
  if (!match) return { ok: false, status: 401, error: 'Missing bearer token' }

  const base = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(
    /\/+$/,
    ''
  )
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || ''
  if (!base || !anonKey) {
    // Auth was explicitly demanded but cannot be checked — fail closed.
    return {
      ok: false,
      status: 500,
      error: 'REQUIRE_API_AUTH is enabled but Supabase is not configured',
    }
  }

  try {
    const response = await fetch(`${base}/auth/v1/user`, {
      method: 'GET',
      headers: { apikey: anonKey, Authorization: `Bearer ${match[1].trim()}` },
      signal: AbortSignal.timeout(5_000),
    })
    // Drain the body so the connection can be reused; it is never logged.
    await response.text().catch(() => '')
    if (!response.ok) return { ok: false, status: 401, error: 'Invalid or expired session' }
    return { ok: true }
  } catch {
    return { ok: false, status: 502, error: 'Session verification failed' }
  }
}

function reject(res, status, error, route, startedAt, headers) {
  if (headers) {
    for (const [key, value] of Object.entries(headers)) res.setHeader(key, value)
  }
  res.status(status).json({ error })
  logUsage({ route, status, ms: Date.now() - startedAt, bytesIn: 0, bytesOut: 0 })
  return { ok: false }
}

/**
 * Validate an incoming request before any upstream call is made.
 *
 * @param {import('http').IncomingMessage} req
 * @param {import('http').ServerResponse} res
 * @param {object} [options]
 * @param {string} [options.route]        Name used in usage logs and bucket keys.
 * @param {number} [options.maxBodyBytes] Hard cap on the request body.
 * @param {number} [options.maxPerMinute] Per-IP, per-route token bucket size.
 * @param {boolean} [options.requireAuth] Defaults to REQUIRE_API_AUTH === 'true'.
 * @returns {Promise<{ok: true, body: Buffer} | {ok: false}>} On failure the
 *   error response has already been written.
 */
export async function guardRequest(req, res, options = {}) {
  const {
    route = 'api',
    maxBodyBytes = 64 * 1024,
    maxPerMinute = 60,
    requireAuth = process.env.REQUIRE_API_AUTH === 'true',
  } = options
  const startedAt = Date.now()

  if (req.method !== 'POST') {
    return reject(res, 405, 'Method not allowed', route, startedAt, { Allow: 'POST' })
  }

  if (!isOriginAllowed(req)) {
    return reject(res, 403, 'Origin not allowed', route, startedAt)
  }

  const now = Date.now()
  pruneBuckets(now)
  const verdict = takeToken(`${route}:${clientIp(req)}`, maxPerMinute, now)
  if (!verdict.allowed) {
    return reject(res, 429, 'Too many requests', route, startedAt, {
      'Retry-After': String(verdict.retryAfterSec),
    })
  }

  if (requireAuth) {
    const auth = await verifySupabaseSession(req)
    if (!auth.ok) return reject(res, auth.status, auth.error, route, startedAt)
  }

  let body
  try {
    body = await readRaw(req, maxBodyBytes)
  } catch (err) {
    if (err instanceof BodyTooLargeError) {
      return reject(res, 413, 'Payload too large', route, startedAt)
    }
    return reject(res, 400, 'Unable to read request body', route, startedAt)
  }

  return { ok: true, body }
}
