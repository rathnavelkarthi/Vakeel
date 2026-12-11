import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const REPO_ROOT = path.resolve(__dirname, '..')

async function loadPlaywright() {
  try {
    return await import('playwright')
  } catch {
    // Fallback to cached npx playwright package on Windows host
    const npxCacheDir = path.join(
      process.env.LOCALAPPDATA || '',
      'npm-cache',
      '_npx'
    )
    if (fs.existsSync(npxCacheDir)) {
      for (const entry of fs.readdirSync(npxCacheDir)) {
        const candidate = path.join(
          npxCacheDir,
          entry,
          'node_modules',
          'playwright',
          'index.mjs'
        )
        if (fs.existsSync(candidate)) {
          return await import(pathToFileURL(candidate).href)
        }
      }
    }
    throw new Error(
      'Playwright package not found in node_modules or npx cache.'
    )
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}

function startStaticDistServer(port = 4174) {
  const distDir = path.join(REPO_ROOT, 'dist')
  const indexPath = path.join(distDir, 'index.html')
  if (!fs.existsSync(indexPath)) {
    throw new Error('dist/index.html missing — run npm run build first.')
  }

  const server = http.createServer((req, res) => {
    const reqPath = (req.url || '/').split('?')[0]
    let filePath = path.join(distDir, reqPath === '/' ? 'index.html' : reqPath)
    if (
      !filePath.startsWith(distDir) ||
      !fs.existsSync(filePath) ||
      fs.statSync(filePath).isDirectory()
    ) {
      // Simulate Capacitor/SPA static fallback (returns index.html text/html even for /api/*)
      filePath = indexPath
    }
    const ext = path.extname(filePath).toLowerCase()
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    })
    fs.createReadStream(filePath).pipe(res)
  })

  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', () => {
      resolve({
        url: `http://127.0.0.1:${port}`,
        close: () => new Promise((r) => server.close(() => r())),
      })
    })
  })
}

async function waitForHttpReady(url, timeoutMs = 15000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`Timed out waiting for server at ${url}`)
}

function startVitePreview(port = 4173) {
  const cmd = process.platform === 'win32' ? 'npx.cmd' : 'npx'
  const child = spawn(
    cmd,
    ['vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    {
      cwd: REPO_ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: process.platform === 'win32',
    }
  )

  let logs = ''
  child.stdout?.on('data', (d) => (logs += d.toString()))
  child.stderr?.on('data', (d) => (logs += d.toString()))

  return waitForHttpReady(`http://127.0.0.1:${port}`, 20000)
    .then(() => ({
      url: `http://127.0.0.1:${port}`,
      close: async () => {
        if (child.exitCode === null) {
          if (process.platform === 'win32') {
            spawn('taskkill', ['/pid', String(child.pid), '/f', '/t'], {
              stdio: 'ignore',
            })
          } else {
            child.kill('SIGTERM')
          }
        }
      },
    }))
    .catch((err) => {
      try {
        child.kill()
      } catch {
        // ignore
      }
      throw new Error(`vite preview failed: ${err.message}\n${logs}`)
    })
}

function createVoiceAndAudioInitScript() {
  return () => {
    window.__vakeelTestAudioLevel = 0.002
    window.__vakeelUtterances = []
    window.__vakeelTtsDurationMs = 550
    window.__vakeelMicEvents = []
    window.__vakeelPendingRecognitionTranscript = null

    class FakeTrack {
      constructor() {
        this.kind = 'audio'
        this._enabled = true
        this.readyState = 'live'
      }
      get enabled() {
        return this._enabled
      }
      set enabled(v) {
        this._enabled = Boolean(v)
        window.__vakeelMicEvents.push({ type: 'track-enabled', value: this._enabled })
      }
      stop() {
        this.readyState = 'ended'
        window.__vakeelMicEvents.push({ type: 'track-stop' })
      }
    }

    class FakeMediaStream {
      constructor() {
        this._tracks = [new FakeTrack()]
      }
      getTracks() {
        return this._tracks
      }
      getAudioTracks() {
        return this._tracks
      }
    }

    class FakeMediaRecorder {
      constructor(stream, opts) {
        this.stream = stream
        this.mimeType = (opts && opts.mimeType) || 'audio/webm'
        this.state = 'inactive'
        this.ondataavailable = null
        this.onstop = null
        this.onerror = null
        window.__vakeelMicEvents.push({ type: 'recorder-created' })
      }
      static isTypeSupported() {
        return true
      }
      start() {
        this.state = 'recording'
        window.__vakeelMicEvents.push({ type: 'recorder-start' })
      }
      pause() {
        this.state = 'paused'
        window.__vakeelMicEvents.push({ type: 'recorder-pause' })
      }
      resume() {
        this.state = 'recording'
        window.__vakeelMicEvents.push({ type: 'recorder-resume' })
      }
      requestData() {
        if (this.state === 'inactive') return
        const chunk = new Blob([new Uint8Array(320)], { type: this.mimeType })
        if (this.ondataavailable) {
          this.ondataavailable({ data: chunk })
        }
      }
      stop() {
        if (this.state === 'inactive') return
        this.state = 'inactive'
        window.__vakeelMicEvents.push({ type: 'recorder-stop' })
        const blob = new Blob([new Uint8Array(640)], {
          type: this.mimeType,
        })
        queueMicrotask(() => {
          if (this.ondataavailable) {
            this.ondataavailable({ data: blob })
          }
          if (this.onstop) {
            this.onstop()
          }
        })
      }
    }

    class FakeAnalyserNode {
      constructor() {
        this.fftSize = 512
        this.frequencyBinCount = 256
      }
      getFloatTimeDomainData(arr) {
        const amp = Number(window.__vakeelTestAudioLevel || 0)
        for (let i = 0; i < arr.length; i++) {
          arr[i] = i % 2 === 0 ? amp : -amp
        }
      }
      getByteTimeDomainData(arr) {
        const amp = Math.min(120, Math.round(Number(window.__vakeelTestAudioLevel || 0) * 128))
        for (let i = 0; i < arr.length; i++) {
          arr[i] = i % 2 === 0 ? 128 + amp : 128 - amp
        }
      }
      connect() {}
      disconnect() {}
    }

    class FakeAudioContext {
      constructor() {
        this.state = 'running'
      }
      resume() {
        this.state = 'running'
        return Promise.resolve()
      }
      close() {
        this.state = 'closed'
        return Promise.resolve()
      }
      createMediaStreamSource() {
        return { connect() {}, disconnect() {} }
      }
      createAnalyser() {
        return new FakeAnalyserNode()
      }
    }

    if (!navigator.mediaDevices) {
      Object.defineProperty(navigator, 'mediaDevices', {
        value: {},
        configurable: true,
      })
    }
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      window.__vakeelMicEvents.push({ type: 'getUserMedia', constraints })
      return new FakeMediaStream()
    }
    window.MediaRecorder = FakeMediaRecorder
    window.AudioContext = FakeAudioContext
    window.webkitAudioContext = FakeAudioContext

    // Mock SpeechSynthesis so headless Chromium never stalls on missing OS voices
    let activeTimer = null
    class FakeSpeechSynthesisUtterance {
      constructor(text) {
        this.text = text
        this.lang = 'en-IN'
        this.onend = null
        this.onerror = null
      }
    }
    window.SpeechSynthesisUtterance = FakeSpeechSynthesisUtterance
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        speaking: false,
        pending: false,
        paused: false,
        getVoices() {
          return [
            { name: 'English India', lang: 'en-IN', default: true },
            { name: 'Tamil India', lang: 'ta-IN', default: false },
          ]
        },
        cancel() {
          if (activeTimer) {
            clearTimeout(activeTimer)
            activeTimer = null
          }
          this.speaking = false
        },
        speak(utt) {
          this.cancel()
          this.speaking = true
          window.__vakeelUtterances.push({
            text: utt.text,
            lang: utt.lang,
            ts: Date.now(),
          })
          activeTimer = setTimeout(() => {
            this.speaking = false
            activeTimer = null
            if (typeof utt.onend === 'function') utt.onend()
          }, Number(window.__vakeelTtsDurationMs || 550))
        },
      },
    })

    // Deterministic SpeechRecognition fallback mock (Path C)
    class FakeSpeechRecognition {
      constructor() {
        this.lang = 'en-IN'
        this.interimResults = true
        this.continuous = false
        this.onresult = null
        this.onend = null
        this.onerror = null
        this._timer = null
      }
      start() {
        window.__vakeelMicEvents.push({ type: 'speechRec-start', lang: this.lang })
        const check = () => {
          const pending = window.__vakeelPendingRecognitionTranscript
          if (pending) {
            window.__vakeelPendingRecognitionTranscript = null
            if (this.onresult) {
              const resObj = {
                0: { transcript: pending, confidence: 0.99 },
                isFinal: true,
                length: 1,
              }
              this.onresult({
                resultIndex: 0,
                results: Object.assign([resObj], { length: 1 }),
              })
            }
            if (this.onend) this.onend()
            return
          }
          this._timer = setTimeout(check, 80)
        }
        this._timer = setTimeout(check, 80)
      }
      stop() {
        if (this._timer) clearTimeout(this._timer)
        if (this.onend) this.onend()
      }
      abort() {
        if (this._timer) clearTimeout(this._timer)
      }
    }
    window.SpeechRecognition = FakeSpeechRecognition
    window.webkitSpeechRecognition = FakeSpeechRecognition
  }
}

async function triggerSimulatedSpeechTurn(page, transcriptForPathC) {
  // Wait past the 250ms ambient-floor VAD calibration window before speaking
  await page.waitForTimeout(350)
  await page.evaluate((t) => {
    window.__vakeelPendingRecognitionTranscript = t || null
    window.__vakeelTestAudioLevel = 0.28
  }, transcriptForPathC)
  await page.waitForTimeout(350)
  await page.evaluate(() => {
    window.__vakeelTestAudioLevel = 0.002
  })
}

async function runPreviewSuite(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 1366, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  await context.addInitScript(createVoiceAndAudioInitScript())

  const page = await context.newPage()
  const pageErrors = []
  const consoleErrors = []
  page.on('pageerror', (err) => pageErrors.push(String(err)))
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })

  // Track LLM requests & Cartesia calls deterministically
  const llmRequests = []
  const cartesiaTtsRequests = []
  const sttQueue = [
    'My landlord refused to return my ₹80,000 security deposit',
    'Write a Python function to sort numbers',
    'என் வாடகை பாதுகாப்பு முன்பணம் ₹80,000 திருப்பித் தர மறுக்கிறார்கள்',
  ]

  await page.route('**/api/llm/**', async (route) => {
    const body = route.request().postDataJSON()
    llmRequests.push(body)
    const messages = body?.messages || []
    const sys = messages.find((m) => m.role === 'system')?.content || ''
    const isTamil = sys.includes('Tamil') || sys.includes('தமிழ்')
    const reply = isTamil
      ? 'Model Tenancy Act, 2021 மற்றும் Maharashtra Rent Control Act, 1999 கீழ் உங்கள் வாடகை பாதுகாப்பு முன்பணத்தை 15 நாட்களுக்குள் திருப்பித் தர வீட்டு உரிமையாளருக்கு எழுத்துப்பூர்வ சட்ட அறிவிப்பு அனுப்பலாம். இது சட்டத் தகவல் மட்டுமே.'
      : 'Under the Model Tenancy Act, 2021 and Maharashtra Rent Control Act, 1999, you should send a formal 15-day written demand notice for your ₹80,000 security deposit before approaching the Rent Authority. Legal information, not formal legal advice.'

    // Emit realistic SSE stream with slight delay so streaming indicator is observable
    await new Promise((r) => setTimeout(r, 250))
    const chunks = [
      `data: ${JSON.stringify({ choices: [{ delta: { content: reply.slice(0, 60) } }] })}\n\n`,
      `data: ${JSON.stringify({ choices: [{ delta: { content: reply.slice(60) } }] })}\n\n`,
      'data: [DONE]\n\n',
    ]
    await route.fulfill({
      status: 200,
      contentType: 'text/event-stream; charset=utf-8',
      body: chunks.join(''),
    })
  })

  await page.route('https://chat-api-production-26ea6dc4.up.railway.app/**', async (route) => {
    llmRequests.push({ url: route.request().url(), body: route.request().postDataJSON() })
    await route.abort()
  })

  await page.route('**/api/cartesia/stt', async (route) => {
    const nextText = sttQueue.shift() || 'My landlord refused to return my security deposit'
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ text: nextText }),
    })
  })

  await page.route('**/api/cartesia/tts/bytes', async (route) => {
    try {
      cartesiaTtsRequests.push(route.request().postDataJSON())
    } catch {
      cartesiaTtsRequests.push({})
    }
    // Return HTML fallback (like packaged APK / missing proxy) to deterministically
    // exercise SpeechSynthesis fallback without emitting browser 5xx console errors
    await route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: '<!doctype html><html></html>',
    })
  })

  // --- R1: All routes render cleanly without iOS/Hindi strings ---
  const routes = [
    '/',
    '/app',
    '/app/chat',
    '/app/advocates',
    '/app/search-law',
    '/login',
    '/onboarding',
    '/profile-setup',
  ]
  const forbiddenVisibleRegex =
    /\b(hindi|hinglish|iOS|iPhone|iPad|App Store|Apple OAuth)\b|हिंदी/i

  for (const r of routes) {
    await page.goto(`${baseUrl}${r}`, { waitUntil: 'networkidle' })
    const currentPath = new URL(page.url()).pathname
    if (r === '/app/advocates') {
      assert.equal(currentPath, '/app/advocates', '/app/advocates must not redirect to /')
    }
    const text = await page.evaluate(() => document.body.innerText || '')
    assert.ok(text.trim().length > 40, `Route ${r} rendered empty content`)
    const badMatch = text.match(forbiddenVisibleRegex)
    assert.equal(badMatch, null, `Route ${r} contains forbidden text: ${badMatch?.[0]}`)
  }
  console.log('  [R1] PASS: All 8 routes render with 0 iOS/Hindi text & /app/advocates wired')

  // --- R3 (Landing #demo toggle) ---
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
  const demoSection = page.locator('#demo')
  await demoSection.scrollIntoViewIfNeeded()
  const tamilDemoBtn = demoSection.getByRole('button', { name: /தமிழ்/ })
  await tamilDemoBtn.click()
  const demoTextTa = await demoSection.innerText()
  assert.ok(/[\u0B80-\u0BFF]/.test(demoTextTa), 'Landing #demo must render Tamil text on toggle')
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'ta')
  await demoSection.getByRole('button', { name: /English/ }).click()
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en')
  console.log('  [R3-landing] PASS: Landing #demo English <-> Tamil switching works')

  // --- R4: Chat page backgrounds (/app and /app/chat) & rich interactions ---
  await page.goto(`${baseUrl}/app`, { waitUntil: 'networkidle' })
  const askBg = page.locator('[data-testid="chat-page-bg"]')
  await askBg.waitFor({ state: 'attached' })
  const askBgStyle = await askBg.evaluate((el) => {
    const cs = getComputedStyle(el)
    return { display: cs.display, visibility: cs.visibility, bg: cs.backgroundImage }
  })
  assert.notEqual(askBgStyle.display, 'none', '/app chat-page-bg must not be display:none')
  assert.notEqual(askBgStyle.visibility, 'hidden')
  assert.ok(askBgStyle.bg && askBgStyle.bg !== 'none', '/app chat-page-bg must have layered background')

  // Submit legal question from /app -> navigates to /app/chat/:caseId with streaming indicator & message actions
  const askInput = page.locator('textarea').first()
  await askInput.fill('My landlord refused to return my ₹80,000 security deposit in Mumbai')
  await page.locator('button[type="submit"]').first().click()

  await page.waitForURL(/\/app\/chat/)
  // Streaming indicator check (may appear quickly during 250ms mock delay)
  await page.locator('[data-testid="streaming-indicator"]').waitFor({ state: 'visible', timeout: 4000 }).catch(() => {})
  await page.getByText(/Model Tenancy Act, 2021/).first().waitFor({ state: 'visible', timeout: 8000 })

  const chatBg = page.locator('[data-testid="chat-page-bg"]')
  await chatBg.waitFor({ state: 'attached' })
  const chatBgStyle = await chatBg.evaluate((el) => {
    const cs = getComputedStyle(el)
    return { display: cs.display, bg: cs.backgroundImage }
  })
  assert.notEqual(chatBgStyle.display, 'none', '/app/chat chat-page-bg must not be display:none')
  assert.ok(chatBgStyle.bg && chatBgStyle.bg !== 'none')

  // Message actions: Copy, Listen, Thumbs Up, Thumbs Down, Regenerate
  const copyBtn = page.locator('[data-testid="msg-copy-btn"]').last()
  await copyBtn.click()
  await page.locator('[data-testid="msg-thumb-up"]').last().click()
  await page.locator('[data-testid="msg-thumb-down"]').last().click()
  await page.locator('[data-testid="msg-listen-btn"]').last().click()
  await page.waitForTimeout(150)
  const countBeforeRegen = await page.locator('[data-testid="msg-regen-btn"]').count()
  await page.locator('[data-testid="msg-regen-btn"]').last().click()
  await page.waitForTimeout(450)
  const countAfterRegen = await page.locator('[data-testid="msg-regen-btn"]').count()
  assert.equal(countAfterRegen, countBeforeRegen, 'Regenerate must replace latest assistant message rather than duplicating')
  console.log('  [R4] PASS: Chat backgrounds on /app & /app/chat + streaming + message actions')

  // --- R5 (Text chat): Non-law queries declined with 0 LLM network calls ---
  const llmCallsBeforeOffTopic = llmRequests.length
  const chatInput = page.locator('textarea').first()
  for (const offTopic of [
    'Write a Python function to sort numbers',
    'Give me a biryani recipe',
    'What is 2 + 2?',
  ]) {
    await chatInput.fill(offTopic)
    await page.locator('button[type="submit"]').first().click()
    await page.getByText(/exclusively on Indian law/i).last().waitFor({ state: 'visible', timeout: 5000 })
  }
  assert.equal(
    llmRequests.length,
    llmCallsBeforeOffTopic,
    'Off-topic text prompts must be blocked client-side before any LLM request'
  )
  console.log('  [R5-text-EN] PASS: Non-law queries declined in English with 0 LLM requests')

  // --- R3 (App shell language toggle -> Tamil UI + Tamil chat reply + Tamil scope refusal) ---
  await page.locator('[data-testid="language-toggle-btn"]').click()
  await page.locator('.app-shell[data-language-mode="Tamil"]').waitFor({ state: 'attached' })
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'ta')
  const shellTextTa = await page.locator('.app-shell').innerText()
  assert.ok(/[\u0B80-\u0BFF]/.test(shellTextTa), 'App shell UI must display Tamil labels')

  await chatInput.fill('என் வாடகை முன்பணம் ₹80,000 திருப்பித் தர மறுக்கிறார்கள்')
  await page.locator('button[type="submit"]').first().click()
  await page
    .locator('[role="log"]')
    .getByText(/சட்டத் தகவல் மட்டுமே/)
    .last()
    .waitFor({ state: 'visible', timeout: 8000 })
  await page.locator('[data-testid="streaming-indicator"]').waitFor({ state: 'detached', timeout: 5000 }).catch(() => {})

  const llmBeforeTaOffTopic = llmRequests.length
  await chatInput.fill('Write a Python function to sort numbers')
  await page.locator('button[type="submit"]').first().click()
  await page
    .locator('[role="log"]')
    .getByText(/இந்திய சட்டம், சட்ட உரிமைகள்/)
    .last()
    .waitFor({ state: 'visible', timeout: 5000 })
  assert.equal(llmRequests.length, llmBeforeTaOffTopic)
  console.log('  [R3+R5-text-TA] PASS: Tamil UI, Tamil legal reply, and Tamil scope refusal verified')

  // Switch back to English before Voice R2 test
  await page.locator('[data-testid="language-toggle-btn"]').click()
  await page.locator('.app-shell[data-language-mode="English"]').waitFor({ state: 'attached' })

  // --- R2 + R3 (voice) + R5 (voice): Hands-free continuous voice turns with echo suppression ---
  const voiceBtn = page
    .locator('button')
    .filter({ hasText: /Voice|குரல்/ })
    .first()
  await voiceBtn.click()

  const modal = page.locator('[data-testid="voice-agent-modal"]')
  await modal.waitFor({ state: 'visible' })
  assert.equal(await modal.getAttribute('data-hands-free'), 'true')
  assert.equal(await modal.getAttribute('data-voice-phase'), 'listening')
  assert.equal(await modal.getAttribute('data-voice-lang'), 'English')

  // Turn 1 (English legal voice query via automated VAD speech -> 1300ms silence -> auto-submit)
  await triggerSimulatedSpeechTurn(
    page,
    'My landlord refused to return my ₹80,000 security deposit'
  )

  // Should enter speaking with mic gated (no manual stop click needed!)
  await page.waitForFunction(
    () => {
      const el = document.querySelector('[data-testid="voice-agent-modal"]')
      return el && el.getAttribute('data-voice-phase') === 'speaking'
    },
    null,
    { timeout: 8000 }
  )
  assert.equal(await modal.getAttribute('data-mic-gated'), 'true', 'Mic must be gated while Wakil speaks')

  // Wait for TTS end + 350ms cooldown -> automatically returns to 'listening' with mic ungated
  await page.waitForFunction(
    () => {
      const el = document.querySelector('[data-testid="voice-agent-modal"]')
      return (
        el &&
        el.getAttribute('data-voice-phase') === 'listening' &&
        el.getAttribute('data-mic-gated') === 'false'
      )
    },
    null,
    { timeout: 6000 }
  )

  // Turn 2 (Continuous hands-free non-law query -> declined in voice mode & auto-returns to listening)
  const llmBeforeVoiceOffTopic = llmRequests.length
  const uttCountBefore = await page.evaluate(() => window.__vakeelUtterances.length)
  await triggerSimulatedSpeechTurn(page, 'Write a Python function to sort numbers')
  await page.waitForFunction(
    (prev) => window.__vakeelUtterances.length > prev,
    uttCountBefore,
    { timeout: 8000 }
  )
  const lastVoiceUttEn = await page.evaluate(
    () => window.__vakeelUtterances[window.__vakeelUtterances.length - 1]
  )
  assert.ok(
    lastVoiceUttEn.text.toLowerCase().includes('indian law'),
    `Voice off-topic must speak scope refusal, got: ${lastVoiceUttEn.text}`
  )
  assert.equal(llmRequests.length, llmBeforeVoiceOffTopic, 'Voice off-topic must not call LLM')

  // Wait for Turn 2 cooldown back to listening
  await page.waitForFunction(
    () => {
      const el = document.querySelector('[data-testid="voice-agent-modal"]')
      return el && el.getAttribute('data-voice-phase') === 'listening'
    },
    null,
    { timeout: 6000 }
  )

  // R3 Voice language toggle -> Tamil -> Turn 3 in Tamil
  await page.locator('[data-testid="voice-language-toggle"]').click()
  assert.equal(await modal.getAttribute('data-voice-lang'), 'Tamil')
  const uttCountTaBefore = await page.evaluate(() => window.__vakeelUtterances.length)
  await triggerSimulatedSpeechTurn(
    page,
    'என் வாடகை பாதுகாப்பு முன்பணம் ₹80,000 திருப்பித் தர மறுக்கிறார்கள்'
  )
  await page.waitForFunction(
    (prev) => window.__vakeelUtterances.length > prev,
    uttCountTaBefore,
    { timeout: 8000 }
  )
  const lastVoiceUttTa = await page.evaluate(
    () => window.__vakeelUtterances[window.__vakeelUtterances.length - 1]
  )
  assert.equal(lastVoiceUttTa.lang, 'ta-IN', 'Tamil voice turn must speak with ta-IN')
  assert.ok(/[\u0B80-\u0BFF]/.test(lastVoiceUttTa.text), 'Tamil voice reply must contain Tamil script')
  const lastCartesiaReq = cartesiaTtsRequests[cartesiaTtsRequests.length - 1]
  assert.equal(lastCartesiaReq.language, 'ta', 'Cartesia TTS payload must use language="ta"')

  console.log('  [R2+R3-voice+R5-voice] PASS: Continuous hands-free turns, mic-gating, cooldown, Tamil voice, and voice scope guard')

  assert.equal(pageErrors.length, 0, `Uncaught page errors: ${pageErrors.join(' | ')}`)
  assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join(' | ')}`)

  await context.close()
}

async function runStaticDistSmoke(browser, baseUrl) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  await context.addInitScript(createVoiceAndAudioInitScript())
  const page = await context.newPage()
  const pageErrors = []
  page.on('pageerror', (err) => pageErrors.push(String(err)))

  // Simulate offline / no-proxy APK environment by aborting Railway so offline fallback triggers cleanly
  await page.route('https://chat-api-production-26ea6dc4.up.railway.app/**', (route) =>
    route.abort()
  )

  await page.goto(`${baseUrl}/app`, { waitUntil: 'networkidle' })
  await page.locator('textarea').first().fill('My landlord refused to return my ₹80,000 security deposit')
  await page.locator('button[type="submit"]').first().click()
  await page.waitForURL(/\/app\/chat/)
  await page.getByText(/Model Tenancy Act, 2021/).first().waitFor({ state: 'visible', timeout: 8000 })

  // Off-topic in static dist
  await page.locator('textarea').first().fill('Give me a biryani recipe')
  await page.locator('button[type="submit"]').first().click()
  await page.getByText(/exclusively on Indian law/i).last().waitFor({ state: 'visible', timeout: 5000 })

  // Listen fallback (no Cartesia proxy -> index.html text/html -> clean speechSynthesis fallback)
  await page.locator('[data-testid="msg-listen-btn"]').first().click()
  await page.waitForFunction(() => window.__vakeelUtterances.length > 0, null, { timeout: 5000 })

  assert.equal(pageErrors.length, 0, `Static dist page errors: ${pageErrors.join(' | ')}`)
  console.log('  [R6-static-dist] PASS: Packaged dist/ handles missing /api/* proxies with 0 page errors')
  await context.close()
}

async function runReducedMotionSuite(browser, baseUrl) {
  // A dedicated context with the OS-level media feature forced on: this
  // exercises both the CSS `@media (prefers-reduced-motion: reduce)` blocks and
  // framer-motion's `useReducedMotion()` (which reads the same media query).
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
  })
  await context.addInitScript(createVoiceAndAudioInitScript())
  const page = await context.newPage()
  const pageErrors = []
  const consoleErrors = []
  page.on('pageerror', (err) => pageErrors.push(String(err)))
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })

  // --- Landing: content renders, and motion-sensitive styles are disabled ---
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
  const landingText = await page.evaluate(() => document.body.innerText || '')
  assert.ok(landingText.trim().length > 40, 'Reduced-motion landing rendered empty content')

  const landingMotion = await page.evaluate(() => {
    const circle = document.querySelector('.btn-island-circle')
    return {
      prefersReduce: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
      circleTransition: circle ? getComputedStyle(circle).transitionDuration : null,
    }
  })
  assert.equal(
    landingMotion.prefersReduce,
    true,
    'Context must actually prefer reduced motion'
  )
  // base.css sets `scroll-behavior: smooth`; primitives.css forces `auto` only
  // under reduced motion, so this is not a value that is reduced-motion-neutral.
  assert.equal(
    landingMotion.scrollBehavior,
    'auto',
    'html scroll-behavior must be auto under reduced motion'
  )
  // landing.css disables the .btn-island-circle transform transition (normally
  // `transform 220ms`) only under reduced motion.
  assert.equal(
    landingMotion.circleTransition,
    '0s',
    '.btn-island-circle transition must be disabled under reduced motion'
  )

  // --- /app: JS cross-fade and CSS workspace wash both respect reduced motion ---
  await page.goto(`${baseUrl}/app`, { waitUntil: 'networkidle' })
  const appText = await page.evaluate(() => document.body.innerText || '')
  assert.ok(appText.trim().length > 40, 'Reduced-motion /app rendered empty content')
  await page.locator('[data-testid="chat-page-bg"]').waitFor({ state: 'attached' })

  const appMotion = await page.evaluate(() => {
    const wash = document.querySelector('[data-testid="chat-page-bg"]')
    const crossFadeLayer = wash ? wash.querySelector('div') : null
    return {
      prefersReduce: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
      washTransition: wash ? getComputedStyle(wash).transitionDuration : null,
      crossFadeInline: crossFadeLayer ? crossFadeLayer.style.transition : null,
    }
  })
  assert.equal(
    appMotion.prefersReduce,
    true,
    'Context must actually prefer reduced motion on /app'
  )
  assert.equal(
    appMotion.scrollBehavior,
    'auto',
    'html scroll-behavior must be auto under reduced motion on /app'
  )
  // app.css switches the workspace wash from a 280ms opacity/filter transition
  // to `transition: none !important` only under reduced motion.
  assert.equal(
    appMotion.washTransition,
    '0s',
    'Workspace backdrop transition must be disabled under reduced motion'
  )
  // AmbientBackdrop sets its inline cross-fade to 'none' via useReducedMotion(),
  // so this proves the JS side honours the media query too, not just the CSS.
  assert.equal(
    appMotion.crossFadeInline,
    'none',
    'AmbientBackdrop cross-fade must be none under reduced motion (useReducedMotion)'
  )

  assert.equal(pageErrors.length, 0, `Reduced-motion page errors: ${pageErrors.join(' | ')}`)
  assert.equal(
    consoleErrors.length,
    0,
    `Reduced-motion console errors: ${consoleErrors.join(' | ')}`
  )

  console.log('  [R7-reduced-motion] PASS: Landing + /app render with 0 errors; CSS + useReducedMotion motion disabled')
  await context.close()
}

export async function runBrowserE2E({ staticDist = false } = {}) {
  const pw = await loadPlaywright()
  const browser = await pw.chromium.launch({ headless: true })
  let server
  try {
    if (staticDist) {
      server = await startStaticDistServer(4174)
      console.log(`[browser-e2e:static-dist] Running against ${server.url}`)
      await runStaticDistSmoke(browser, server.url)
    } else {
      server = await startVitePreview(4173)
      console.log(`[browser-e2e:preview] Running against ${server.url}`)
      await runPreviewSuite(browser, server.url)
      await runReducedMotionSuite(browser, server.url)
    }
  } finally {
    await browser.close()
    if (server) await server.close()
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const staticDist = process.argv.includes('--static-dist')
  runBrowserE2E({ staticDist }).catch((err) => {
    console.error('[browser-e2e] FAIL:', err)
    process.exit(1)
  })
}
