// Production proxy for Cartesia speech-to-text.
// The browser posts multipart form data (file, model, language). We forward the
// raw multipart body and the same content type to the Cartesia STT endpoint.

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
  const contentType = req.headers['content-type'] || 'application/octet-stream'

  let upstream
  try {
    upstream = await fetch(`${BASE}/stt`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${KEY}`,
        'Cartesia-Version': '2025-04-16',
        'Content-Type': contentType,
        'User-Agent': 'VakeelApp/1.0',
      },
      body: raw,
    })
  } catch (err) {
    res.status(502).json({ error: `Upstream request failed: ${err.message}` })
    return
  }

  const text = await upstream.text()
  res.status(upstream.status)
  res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  res.send(text)
}
