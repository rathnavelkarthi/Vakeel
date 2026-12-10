// Production proxy for the chat model.
// The Vite dev server proxies /api/llm -> STARTUP_API_BASE. Vercel cannot run
// that proxy, so this function forwards the same path to the same upstream and
// streams the SSE answer back to the browser.

const BASE = (process.env.STARTUP_API_BASE || 'https://startupapi.io/v1').replace(/\/$/, '')
const KEY = process.env.STARTUP_API_KEY || ''

async function readRaw(req) {
  if (Buffer.isBuffer(req.body)) return req.body
  if (typeof req.body === 'string') return Buffer.from(req.body)
  const chunks = []
  for await (const chunk of req) chunks.push(Buffer.from(chunk))
  return Buffer.concat(chunks)
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  if (!KEY) {
    res.status(500).json({ error: 'STARTUP_API_KEY is not set' })
    return
  }

  let body = req.body
  if (!body || typeof body !== 'object' || Buffer.isBuffer(body)) {
    const raw = (await readRaw(req)).toString('utf8')
    try {
      body = JSON.parse(raw || '{}')
    } catch {
      res.status(400).json({ error: 'Invalid JSON body' })
      return
    }
  }

  const payload = { ...body, stream: true }

  let upstream
  try {
    upstream = await fetch(`${BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${KEY}`,
        'User-Agent': 'VakeelApp/1.0',
      },
      body: JSON.stringify(payload),
    })
  } catch (err) {
    res.status(502).json({ error: `Upstream request failed: ${err.message}` })
    return
  }

  res.status(upstream.status)
  res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json')
  res.setHeader('Cache-Control', 'no-cache, no-transform')
  res.setHeader('X-Accel-Buffering', 'no')

  if (!upstream.body) {
    res.end(await upstream.text())
    return
  }

  const reader = upstream.body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    res.write(Buffer.from(value))
  }
  res.end()
}
