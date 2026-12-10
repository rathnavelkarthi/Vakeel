// Production proxy for Cartesia text-to-speech (audio bytes).
// Replaces the Vite dev proxy rule /api/cartesia -> CARTESIA_API_BASE.

const BASE = (process.env.CARTESIA_API_BASE || 'https://api.cartesia.ai').replace(/\/$/, '')
const KEY = process.env.CARTESIA_API_KEY || ''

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
    res.status(500).json({ error: 'CARTESIA_API_KEY is not set' })
    return
  }

  const raw = await readRaw(req)

  let upstream
  try {
    upstream = await fetch(`${BASE}/tts/bytes`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${KEY}`,
        'Cartesia-Version': '2025-04-16',
        'Content-Type': 'application/json',
        'User-Agent': 'VakeelApp/1.0',
      },
      body: raw && raw.length > 0 ? raw : '{}',
    })
  } catch (err) {
    res.status(502).json({ error: `Upstream request failed: ${err.message}` })
    return
  }

  const buffer = Buffer.from(await upstream.arrayBuffer())
  res.status(upstream.status)
  res.setHeader('Content-Type', upstream.headers.get('content-type') || 'audio/mpeg')
  res.setHeader('Cache-Control', 'no-store')
  res.send(buffer)
}
