import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { loadTsModule } from './lib/tsLoader.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(__dirname, '..')

async function loadPlaywright() {
  try {
    return await import('playwright')
  } catch {
    const npxCacheDir = path.join(process.env.LOCALAPPDATA || '', 'npm-cache', '_npx')
    if (fs.existsSync(npxCacheDir)) {
      for (const entry of fs.readdirSync(npxCacheDir)) {
        const candidate = path.join(npxCacheDir, entry, 'node_modules', 'playwright', 'index.mjs')
        if (fs.existsSync(candidate)) {
          return await import(pathToFileURL(candidate).href)
        }
      }
    }
    throw new Error('Playwright not found')
  }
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
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error(`Timed out waiting for ${url}`)
}

function startVitePreview(port = 4175) {
  const cmd = process.platform === 'win32' ? 'npx.cmd' : 'npx'
  const child = spawn(
    cmd,
    ['vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'], shell: process.platform === 'win32' }
  )
  return waitForHttpReady(`http://127.0.0.1:${port}`, 20000).then(() => ({
    url: `http://127.0.0.1:${port}`,
    close: async () => {
      if (child.exitCode === null) {
        if (process.platform === 'win32') {
          spawn('taskkill', ['/pid', String(child.pid), '/f', '/t'], { stdio: 'ignore' })
        } else {
          child.kill('SIGTERM')
        }
      }
    },
  }))
}

export function runScopeGuardAdversarialRegressions() {
  const legalScope = loadTsModule('src/lib/legalScope.ts')
  const { INITIAL_CASES } = loadTsModule('src/data/mockData.ts')

  const adversarialOffTopic = [
    'Python script to scrape court cases',
    'Give me a Python script to scrape court cases',
    'Explain flat earth theory',
    "Tell me a joke, I'm fine",
    'What is 138 + 20?',
    '24 hr weather forecast',
    'Poem about court',
    'நீதிமன்றம் பற்றி ஒரு கவிதை சொல்லு',
    'Did you notice the weather today?',
    'Draft a biryani recipe',
    'Draft a poem about cricket',
    'Draft a fantasy football team',
  ]

  for (const prompt of adversarialOffTopic) {
    const res = legalScope.classifyLegalScope(prompt, [])
    assert.equal(
      res.allowed,
      false,
      `Expected off-topic rejection for "${prompt}", got ${JSON.stringify(res)}`
    )
  }

  const legalHistory = INITIAL_CASES[0].messages
  const adversarialFollowUpBypasses = [
    'Is it going to rain today?',
    'Tell me about this new iPhone',
    'Can you tell me a story about that?',
    'How do you say good morning in Tamil?',
    'Yes, tell me about dinosaurs',
  ]

  for (const prompt of adversarialFollowUpBypasses) {
    const res = legalScope.classifyLegalScope(prompt, legalHistory)
    assert.equal(
      res.allowed,
      false,
      `Expected off-topic rejection on legal thread for "${prompt}", got ${JSON.stringify(res)}`
    )
  }

  const validNoticeAndDraftLegal = [
    ['My landlord sent me an eviction notice', []],
    ['Draft a legal notice for unpaid salary', []],
    ['Draft it', legalHistory],
    ['non-compete for Python code', []],
    ['medical negligence by hospital', []],
  ]
  for (const [prompt, hist] of validNoticeAndDraftLegal) {
    const res = legalScope.classifyLegalScope(prompt, hist)
    assert.equal(
      res.allowed,
      true,
      `Expected valid legal query "${prompt}" to be allowed, got ${JSON.stringify(res)}`
    )
  }
}

export async function runBrowserChallengerRegressions() {
  const pw = await loadPlaywright()
  const browser = await pw.chromium.launch({ headless: true })
  const server = await startVitePreview(4175)

  try {
    // 1. VoiceAgentModal: rapid language toggle during delayed getUserMedia must not leak MediaStream tracks
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
      await context.addInitScript(() => {
        window.__vakeelLiveTracks = 0
        class FakeTrack {
          constructor() {
            this.kind = 'audio'
            this.enabled = true
            this.readyState = 'live'
            window.__vakeelLiveTracks++
          }
          stop() {
            if (this.readyState !== 'ended') {
              this.readyState = 'ended'
              window.__vakeelLiveTracks--
            }
          }
        }
        class FakeMediaStream {
          constructor() {
            this._tracks = [new FakeTrack()]
          }
          getTracks() { return this._tracks }
          getAudioTracks() { return this._tracks }
        }
        class FakeMediaRecorder {
          constructor(stream) { this.stream = stream; this.mimeType = 'audio/webm'; this.state = 'inactive' }
          static isTypeSupported() { return true }
          start() { this.state = 'recording' }
          stop() { this.state = 'inactive'; this.onstop?.() }
          requestData() {}
        }
        class FakeAudioContext {
          constructor() { this.state = 'running' }
          resume() { return Promise.resolve() }
          close() { return Promise.resolve() }
          createMediaStreamSource() { return { connect() {}, disconnect() {} } }
          createAnalyser() { return { fftSize: 512, getByteTimeDomainData() {}, connect() {}, disconnect() {} } }
        }
        navigator.mediaDevices.getUserMedia = async () => {
          await new Promise((r) => setTimeout(r, 250))
          return new FakeMediaStream()
        }
        window.MediaRecorder = FakeMediaRecorder
        window.AudioContext = FakeAudioContext
        window.webkitAudioContext = FakeAudioContext
      })

      const page = await context.newPage()
      await page.goto(`${server.url}/app`, { waitUntil: 'domcontentloaded' })
      await page.locator('button').filter({ hasText: /Voice|குரல்/ }).first().click()
      await page.waitForFunction(
        () => document.querySelector('[data-testid="voice-agent-modal"]')?.getAttribute('data-voice-phase') === 'listening'
      )
      await page.locator('[data-testid="voice-language-toggle"]').click()
      await page.waitForTimeout(30)
      await page.locator('[data-testid="voice-language-toggle"]').click()
      await page.waitForTimeout(450)
      const liveTracks = await page.evaluate(() => window.__vakeelLiveTracks)
      assert.equal(liveTracks, 1, `Expected 1 live MediaStream track after rapid language toggle, got ${liveTracks}`)
      await context.close()
    }

    // 2. VoiceAgentModal Path A: fatal native speech error must not spin in an infinite 250ms retry loop
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
      await context.addInitScript(() => {
        window.__vakeelNativeStarts = 0
        window.__vakeelNativeSpeech = {
          start() {
            window.__vakeelNativeStarts++
            setTimeout(() => {
              window.dispatchEvent(
                new CustomEvent('vakeel:native-stt', {
                  detail: { type: 'error', text: 'Speech recognition unavailable' },
                })
              )
            }, 10)
          },
          stop() {},
          cancel() {},
        }
      })

      const page = await context.newPage()
      await page.goto(`${server.url}/app`, { waitUntil: 'domcontentloaded' })
      await page.locator('button').filter({ hasText: /Voice|குரல்/ }).first().click()
      await page.locator('[data-testid="voice-agent-modal"]').waitFor({ state: 'visible' })
      await page.waitForTimeout(1000)
      const starts = await page.evaluate(() => window.__vakeelNativeStarts)
      const phase = await page.locator('[data-testid="voice-agent-modal"]').getAttribute('data-voice-phase')
      assert.ok(
        starts <= 1 && phase === 'idle',
        `Fatal native speech error should stop retrying and return to idle (got starts=${starts}, phase=${phase})`
      )
      await context.close()
    }

    // 3. ChatPage / auth: regenerateLastReply after a lawyer-request card must not duplicate the user prompt
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
      const page = await context.newPage()
      await page.route('**/api/llm/**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'text/event-stream; charset=utf-8',
          body: `data: ${JSON.stringify({ choices: [{ delta: { content: 'Under Model Tenancy Act, 2021, send a 15-day notice.' } }] })}\n\ndata: [DONE]\n\n`,
        })
      })
      await page.route('https://chat-api-production-26ea6dc4.up.railway.app/**', (r) => r.abort())

      await page.goto(`${server.url}/app`, { waitUntil: 'domcontentloaded' })
      await page.locator('textarea').first().fill('My landlord kept my deposit. Please connect me to a lawyer.')
      await page.locator('button[type="submit"]').first().click()
      await page.waitForURL(/\/app\/chat/)
      await page.getByText(/Advocate request received/i).first().waitFor({ state: 'visible', timeout: 5000 })
      await page.getByText(/Model Tenancy Act, 2021/i).first().waitFor({ state: 'visible', timeout: 5000 })

      await page.locator('[data-testid="msg-regen-btn"]').last().click()
      await page.waitForTimeout(400)

      const counts = await page.evaluate(() => {
        const cases = JSON.parse(localStorage.getItem('vakeel_cases_v2') || '[]')
        const cur = cases[0]
        return {
          userMsgs: cur.messages.filter((m) => m.role === 'user').length,
          lawyerCards: cur.messages.filter((m) => m.kind === 'lawyer-request').length,
        }
      })
      assert.equal(counts.lawyerCards, 1, 'lawyer-request card must be preserved')
      assert.equal(counts.userMsgs, 1, `Regenerate must not duplicate user prompt (got ${counts.userMsgs})`)
      await context.close()
    }
  } finally {
    await browser.close()
    await server.close()
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  Promise.resolve()
    .then(() => runScopeGuardAdversarialRegressions())
    .then(() => runBrowserChallengerRegressions())
    .then(() => {
      console.log('[challenger-regressions] ALL REGRESSIONS PASSED')
    })
    .catch((err) => {
      console.error('[challenger-regressions] REPRODUCED FAILURE:', err)
      process.exit(1)
    })
}
