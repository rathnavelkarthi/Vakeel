import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import net from 'node:net'
import path from 'node:path'
import zlib from 'node:zlib'
import { spawn } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const REPO_ROOT = path.resolve(__dirname, '..')

/**
 * Bundle-size + frame-time budget gate.
 *
 * Budgets below are fixed by the approved plan. They are deliberately NOT
 * derived from the current build: if the build exceeds one, the gate fails so
 * the violation gets fixed in the app. Never raise a threshold here to make the
 * gate green.
 *
 * Sizes are reported in KB = 1024 bytes, gzip level 9 over the raw file bytes.
 */
export const BUDGETS = Object.freeze({
  entryChunkGzipKb: 120,
  routeChunkGzipKb: 80,
  // R5 in docs/08-risks-and-dependencies.md gives the opt-in 3D hero its own
  // 180 KB gzip cap. WebGLRenderer alone cannot fit the 80 KB route cap, so
  // this chunk is reported against the approved 3D budget instead.
  threeHeroChunkGzipKb: 180,
  initialJsGzipKb: 220,
  minFps: 58,
  maxLongTaskMs: 50,
})

const KB = 1024
const PREVIEW_PORT = 4176

/* ------------------------------------------------------------------ *
 * Part A — bundle measurement                                        *
 * ------------------------------------------------------------------ */

function gzipSize(buffer) {
  return zlib.gzipSync(buffer, { level: 9 }).length
}

function parseAttributes(tag) {
  const attrs = {}
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g
  let match
  while ((match = re.exec(tag)) !== null) {
    attrs[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? ''
  }
  return attrs
}

function hrefToRelativePath(href) {
  return decodeURIComponent(href.split('?')[0].split('#')[0]).replace(/^\.?\//, '')
}

function walkJsFiles(dir) {
  if (!fs.existsSync(dir)) return []
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkJsFiles(full))
    else if (path.extname(entry.name).toLowerCase() === '.js') out.push(full)
  }
  return out
}

function describeChunk(distRoot, file, kind) {
  const buffer = fs.readFileSync(file)
  return {
    kind,
    file: path.relative(distRoot, file).split(path.sep).join('/'),
    rawBytes: buffer.length,
    gzipBytes: gzipSize(buffer),
  }
}

/**
 * Measure every emitted JS chunk under `<distDir>/assets`.
 *
 * Classification rule (derived from the built document, never from filenames):
 *   - entry chunk  = the `<script type="module" src=...>` tag in dist/index.html
 *   - preloaded    = every `<link rel="modulepreload" href=...>` in that document
 *   - initial JS   = entry chunk + every preloaded chunk
 *   - route chunk  = any other emitted `.js` under dist/assets
 *
 * @param {{ distDir?: string }} [options]
 */
export function measureBundle({ distDir = 'dist' } = {}) {
  const distRoot = path.isAbsolute(distDir) ? distDir : path.join(REPO_ROOT, distDir)
  const indexPath = path.join(distRoot, 'index.html')

  if (!fs.existsSync(indexPath)) {
    throw new Error(
      `Bundle budget gate requires a production build: ${indexPath} was not found. ` +
        'Run "npm run build" (or "node tests/verify-all.mjs --with-build") before this gate.'
    )
  }

  const assetsDir = path.join(distRoot, 'assets')
  if (!fs.existsSync(assetsDir)) {
    throw new Error(
      `Bundle budget gate found no assets directory at ${assetsDir}. ` +
        'The production build did not emit hashed JS chunks — re-run "npm run build".'
    )
  }

  const html = fs.readFileSync(indexPath, 'utf8')

  let entryHref = null
  for (const tag of html.match(/<script\b[^>]*>/gi) || []) {
    const attrs = parseAttributes(tag)
    if ((attrs.type || '').toLowerCase() === 'module' && attrs.src) {
      entryHref = attrs.src
      break
    }
  }
  if (!entryHref) {
    throw new Error(
      `Bundle budget gate could not find a <script type="module" src=...> entry tag in ${indexPath}.`
    )
  }

  const preloadHrefs = []
  for (const tag of html.match(/<link\b[^>]*>/gi) || []) {
    const attrs = parseAttributes(tag)
    if ((attrs.rel || '').toLowerCase() === 'modulepreload' && attrs.href) {
      preloadHrefs.push(attrs.href)
    }
  }

  const entryRel = hrefToRelativePath(entryHref)
  const preloadRels = preloadHrefs.map(hrefToRelativePath)
  const initialSet = new Set([entryRel, ...preloadRels])

  const entryFile = path.join(distRoot, entryRel)
  if (!fs.existsSync(entryFile)) {
    throw new Error(
      `Bundle budget gate: entry chunk ${entryRel} referenced by index.html is missing on disk.`
    )
  }
  for (const rel of preloadRels) {
    if (!fs.existsSync(path.join(distRoot, rel))) {
      throw new Error(
        `Bundle budget gate: modulepreload chunk ${rel} referenced by index.html is missing on disk.`
      )
    }
  }

  const entry = describeChunk(distRoot, entryFile, 'entry')
  const preloaded = preloadRels.map((rel) =>
    describeChunk(distRoot, path.join(distRoot, rel), 'preloaded')
  )

  const routeChunks = walkJsFiles(assetsDir)
    .filter((file) => !initialSet.has(path.relative(distRoot, file).split(path.sep).join('/')))
    .map((file) => describeChunk(distRoot, file, 'route'))
    .sort((a, b) => b.gzipBytes - a.gzipBytes)

  const initialJsGzipBytes = entry.gzipBytes + preloaded.reduce((sum, c) => sum + c.gzipBytes, 0)
  const largestRoute = routeChunks[0] || null

  return {
    distDir: path.relative(REPO_ROOT, distRoot).split(path.sep).join('/') || '.',
    entry,
    preloaded,
    routeChunks,
    initialJsGzipBytes,
    largestRoute,
  }
}

function formatKb(bytes) {
  return (bytes / KB).toFixed(2)
}

function formatMargin(actualBytes, budgetKb) {
  const deltaKb = actualBytes / KB - budgetKb
  const sign = deltaKb >= 0 ? '+' : ''
  return `${sign}${deltaKb.toFixed(2)} KB`
}

/**
 * Measure the bundle, print the chunk table and return budget verdicts.
 * Throws only for unusable input (missing build); budget violations are
 * returned as `violations` so the caller can report every failure at once.
 */
export function runBundleBudget({ distDir = 'dist' } = {}) {
  const report = measureBundle({ distDir })
  const violations = []

  console.log(`[bundle-budget] Measuring ${report.distDir}/ (KB = 1024 bytes, gzip level 9)`)
  console.log('  chunk                                        class      raw KB   gzip KB')
  const rows = [report.entry, ...report.preloaded, ...report.routeChunks]
  for (const chunk of rows) {
    console.log(
      `  ${chunk.file.padEnd(44)} ${chunk.kind.padEnd(10)} ${formatKb(chunk.rawBytes).padStart(7)}  ${formatKb(chunk.gzipBytes).padStart(8)}`
    )
  }
  console.log(
    `  entry total: ${formatKb(report.entry.gzipBytes)} KB gzip | ` +
      `initial JS total: ${formatKb(report.initialJsGzipBytes)} KB gzip ` +
      `(${report.preloaded.length} modulepreload chunk(s) + entry)`
  )

  const entryOk = report.entry.gzipBytes <= BUDGETS.entryChunkGzipKb * KB
  console.log(
    `  [budget] entry chunk <= ${BUDGETS.entryChunkGzipKb} KB gzip: ` +
      `${entryOk ? 'PASS' : 'FAIL'} (${formatKb(report.entry.gzipBytes)} KB, ${formatMargin(report.entry.gzipBytes, BUDGETS.entryChunkGzipKb)})`
  )
  if (!entryOk) {
    violations.push(
      `Entry chunk ${report.entry.file} is ${formatKb(report.entry.gzipBytes)} KB gzip, ` +
        `over the ${BUDGETS.entryChunkGzipKb} KB budget by ${formatMargin(report.entry.gzipBytes, BUDGETS.entryChunkGzipKb)}.`
    )
  }

  // The 3D hero chunk is emitted by a dynamic import behind a feature flag.
  // It is measured against R5's dedicated 180 KB cap, never the 80 KB route cap.
  const isThreeHeroChunk = (chunk) => /(?:^|[-/])vendor-three-/.test(chunk.file)
  const appRoutes = report.routeChunks.filter((chunk) => !isThreeHeroChunk(chunk))
  const threeChunks = report.routeChunks.filter(isThreeHeroChunk)

  const offenders = appRoutes.filter(
    (chunk) => chunk.gzipBytes > BUDGETS.routeChunkGzipKb * KB
  )
  const largest = appRoutes[0] || null
  const routeOk = offenders.length === 0
  console.log(
    `  [budget] any single route chunk <= ${BUDGETS.routeChunkGzipKb} KB gzip: ` +
      `${routeOk ? 'PASS' : 'FAIL'} (${appRoutes.length} route chunk(s), largest ` +
      `${largest ? `${largest.file} ${formatKb(largest.gzipBytes)} KB (${formatMargin(largest.gzipBytes, BUDGETS.routeChunkGzipKb)})` : 'n/a'})`
  )
  for (const chunk of offenders) {
    violations.push(
      `Route chunk ${chunk.file} is ${formatKb(chunk.gzipBytes)} KB gzip, ` +
        `over the ${BUDGETS.routeChunkGzipKb} KB budget by ${formatMargin(chunk.gzipBytes, BUDGETS.routeChunkGzipKb)}.`
    )
  }
  for (const chunk of threeChunks) {
    const ok = chunk.gzipBytes <= BUDGETS.threeHeroChunkGzipKb * KB
    console.log(
      `  [budget] 3D chunk <= ${BUDGETS.threeHeroChunkGzipKb} KB gzip: ` +
        `${ok ? 'PASS' : 'FAIL'} (${chunk.file}, ${formatKb(chunk.gzipBytes)} KB, ` +
        `${formatMargin(chunk.gzipBytes, BUDGETS.threeHeroChunkGzipKb)})`
    )
    if (!ok) {
      violations.push(
        `3D chunk ${chunk.file} is ${formatKb(chunk.gzipBytes)} KB gzip, ` +
          `over the ${BUDGETS.threeHeroChunkGzipKb} KB budget by ` +
          `${formatMargin(chunk.gzipBytes, BUDGETS.threeHeroChunkGzipKb)}.`
      )
    }
  }

  const initialOk = report.initialJsGzipBytes <= BUDGETS.initialJsGzipKb * KB
  console.log(
    `  [budget] initial JS <= ${BUDGETS.initialJsGzipKb} KB gzip: ` +
      `${initialOk ? 'PASS' : 'FAIL'} (${formatKb(report.initialJsGzipBytes)} KB, ${formatMargin(report.initialJsGzipBytes, BUDGETS.initialJsGzipKb)})`
  )
  if (!initialOk) {
    violations.push(
      `Initial JS (entry + modulepreload set) is ${formatKb(report.initialJsGzipBytes)} KB gzip, ` +
        `over the ${BUDGETS.initialJsGzipKb} KB budget by ${formatMargin(report.initialJsGzipBytes, BUDGETS.initialJsGzipKb)}.`
    )
  }

  return { report, violations }
}

/* ------------------------------------------------------------------ *
 * Part B — frame-time probe                                          *
 * ------------------------------------------------------------------ */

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
    throw new Error('Playwright package not found in node_modules or npx cache.')
  }
}

async function waitForHttpReady(url, timeoutMs = 20000) {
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

function isPortInUse(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: '127.0.0.1', port })
    socket.once('connect', () => {
      socket.destroy()
      resolve(true)
    })
    socket.once('error', () => resolve(false))
  })
}

/** Never leave a preview server behind: the port must be free for the next run. */
async function waitForPortFree(port, timeoutMs = 10000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (!(await isPortInUse(port))) return
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error(
    `Preview server on port ${port} was still listening ${timeoutMs} ms after shutdown.`
  )
}

function startVitePreview(port = PREVIEW_PORT, outDir = 'dist') {
  // Spawn vite's bin with the current Node binary instead of an npx shell
  // wrapper, so `child.pid` is the real server process and the tree can be
  // torn down deterministically on Windows.
  const viteBin = path.join(REPO_ROOT, 'node_modules', 'vite', 'bin', 'vite.js')
  if (!fs.existsSync(viteBin)) {
    throw new Error(`vite bin not found at ${viteBin} — dependencies are not installed.`)
  }

  const child = spawn(
    process.execPath,
    [
      viteBin,
      'preview',
      '--host',
      '127.0.0.1',
      '--port',
      String(port),
      '--strictPort',
      '--outDir',
      outDir,
    ],
    { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'] }
  )

  let logs = ''
  child.stdout?.on('data', (d) => (logs += d.toString()))
  child.stderr?.on('data', (d) => (logs += d.toString()))

  const killChild = async () => {
    if (child.exitCode !== null || !child.pid) return
    if (process.platform === 'win32') {
      await new Promise((resolve) => {
        const tk = spawn('taskkill', ['/pid', String(child.pid), '/f', '/t'], { stdio: 'ignore' })
        tk.once('exit', () => resolve())
        tk.once('error', () => resolve())
      })
    }
    try {
      child.kill('SIGTERM')
    } catch {
      // ignore
    }
  }

  return waitForHttpReady(`http://127.0.0.1:${port}`, 20000)
    .then(() => ({
      url: `http://127.0.0.1:${port}`,
      close: async () => {
        await killChild()
        await waitForPortFree(port)
      },
    }))
    .catch(async (err) => {
      await killChild()
      throw new Error(`vite preview on port ${port} failed: ${err.message}\n${logs}`)
    })
}

/** A long, plain-language legal reply streamed token-by-token. */
const MOCK_REPLY = [
  'Under the Model Tenancy Act, 2021 and the Maharashtra Rent Control Act, 1999, a landlord must return the security deposit promptly once the tenancy ends and the premises are handed back.',
  '',
  '1. **Send a written demand:** State the deposit amount, the date the tenancy ended, and a clear 15-day deadline for the refund.',
  '2. **Preserve written proof:** Keep the rent agreement, every payment receipt, and dated messages or emails about the deposit.',
  '3. **Escalate to the right forum:** If the deadline passes, approach the Rent Authority for a recovery proceeding and keep the demand notice as evidence.',
  '',
  'This is legal information, not formal legal advice.',
].join('\n')

function splitIntoTokens(text, size) {
  const out = []
  for (let i = 0; i < text.length; i += size) out.push(text.slice(i, i + size))
  return out
}

/**
 * Local SSE server that drips the mock reply at a realistic token cadence so
 * the probe measures a genuinely sustained stream rather than one burst.
 * CORS headers are required because the request is rewritten to this origin.
 */
function startMockLlmStreamServer({ tokenSize = 10, intervalMs = 22 } = {}) {
  const tokens = splitIntoTokens(MOCK_REPLY, tokenSize)
  const stats = { requests: 0, preflights: 0, tokensSent: 0 }
  const server = http.createServer((req, res) => {
    if (req.method === 'OPTIONS') {
      stats.preflights += 1
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': '*',
        'Access-Control-Max-Age': '600',
      })
      res.end()
      return
    }

    req.resume()
    stats.requests += 1
    let closed = false
    const timerHolder = { timer: null }
    // NOTE: listen on the *response* — `req` emits 'close' as soon as the
    // request body has been consumed, which would kill the drip immediately.
    res.on('close', () => {
      closed = true
      if (timerHolder.timer) clearInterval(timerHolder.timer)
    })
    res.on('error', () => {
      closed = true
      if (timerHolder.timer) clearInterval(timerHolder.timer)
    })

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    })

    let index = 0
    timerHolder.timer = setInterval(() => {
      if (closed) {
        clearInterval(timerHolder.timer)
        return
      }
      if (index >= tokens.length) {
        clearInterval(timerHolder.timer)
        res.write('data: [DONE]\n\n')
        res.end()
        return
      }
      res.write(
        `data: ${JSON.stringify({ choices: [{ delta: { content: tokens[index] } }] })}\n\n`
      )
      index += 1
      stats.tokensSent += 1
    }, intervalMs)
  })

  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      resolve({
        url: `http://127.0.0.1:${port}/api/llm/chat/completions`,
        tokenCount: tokens.length,
        intervalMs,
        stats,
        close: () => new Promise((r) => server.close(() => r())),
      })
    })
  })
}

/**
 * rAF frame sampler + longtask observer. Installed as an init script so it is
 * present on every document the SPA renders, and started/stopped explicitly
 * around the stream window.
 */
function createFrameProbeInitScript() {
  return () => {
    const probe = {
      running: false,
      frames: [],
      longTasks: [],
      observer: null,
      rafId: 0,
    }

    probe.start = () => {
      probe.frames = []
      probe.longTasks = []
      probe.running = true
      if (typeof PerformanceObserver !== 'undefined') {
        try {
          probe.observer = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              probe.longTasks.push({ startTime: entry.startTime, duration: entry.duration })
            }
          })
          probe.observer.observe({ type: 'longtask', buffered: false })
        } catch {
          probe.observer = null
        }
      }
      const loop = (ts) => {
        if (!probe.running) return
        probe.frames.push(ts)
        probe.rafId = requestAnimationFrame(loop)
      }
      probe.rafId = requestAnimationFrame(loop)
    }

    probe.stop = () => {
      probe.running = false
      if (probe.rafId) cancelAnimationFrame(probe.rafId)
      if (probe.observer) {
        try {
          probe.observer.disconnect()
        } catch {
          // ignore
        }
      }
      return { frames: probe.frames.slice(), longTasks: probe.longTasks.slice() }
    }

    window.__frameProbe = probe
  }
}

/** Slowest one-second stretch of the sampled window, in fps. */
function worstOneSecondFps(frames, windowMs = 1000) {
  let worst = Number.POSITIVE_INFINITY
  let i = 0
  for (let j = 0; j < frames.length; j++) {
    while (i < frames.length - 1 && frames[i] - frames[j] < windowMs) i += 1
    const span = frames[i] - frames[j]
    if (span >= windowMs) {
      const fps = ((i - j) / span) * 1000
      if (fps < worst) worst = fps
    }
  }
  return Number.isFinite(worst) ? worst : null
}

export async function runFrameTimeProbe({ outDir = 'dist' } = {}) {
  const pw = await loadPlaywright()
  const browser = await pw.chromium.launch({ headless: true })
  const mock = await startMockLlmStreamServer()
  let server

  try {
    server = await startVitePreview(PREVIEW_PORT, outDir)
    console.log(
      `[frame-probe] vite preview on ${server.url} (port ${PREVIEW_PORT}, --strictPort), ` +
        `mock LLM stream: ${mock.tokenCount} tokens every ${mock.intervalMs} ms`
    )

    const context = await browser.newContext({ viewport: { width: 1366, height: 900 } })
    await context.addInitScript(createFrameProbeInitScript())

    const page = await context.newPage()
    const pageErrors = []
    const consoleErrors = []
    page.on('pageerror', (err) => pageErrors.push(String(err)))
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })

    // Same interception shape as the existing E2E gate; the request is pointed
    // at the local drip server so the stream is genuinely sustained.
    await page.route('**/api/llm/**', (route) => route.continue({ url: mock.url }))
    await page.route('https://chat-api-production-26ea6dc4.up.railway.app/**', (route) =>
      route.abort()
    )

    await page.goto(`${server.url}/app`, { waitUntil: 'domcontentloaded' })
    const askInput = page.locator('textarea').first()
    await askInput.waitFor({ state: 'visible', timeout: 15000 })
    await askInput.fill('My landlord refused to return my ₹80,000 security deposit in Mumbai')

    await page.evaluate(() => window.__frameProbe.start())
    await page.locator('button[type="submit"]').first().click()

    await page.waitForURL(/\/app\/chat/, { timeout: 15000 })
    // Wait for a phrase that exists ONLY in the mocked reply, so the probe can
    // never "pass" against a static disclaimer or the offline fallback text.
    await page
      .getByText(/clear 15-day deadline for the refund/i)
      .first()
      .waitFor({ state: 'visible', timeout: 25000 })
    await page
      .locator('[data-testid="streaming-indicator"]')
      .waitFor({ state: 'detached', timeout: 10000 })
      .catch(() => {})
    // Let the observer flush any trailing longtask entry before stopping.
    await page.waitForTimeout(300)

    const sample = await page.evaluate(() => window.__frameProbe.stop())
    const frames = sample.frames
    const longTasks = sample.longTasks

    console.log(
      `[frame-probe] mock stream hits: ${mock.stats.requests} request(s), ` +
        `${mock.stats.preflights} preflight(s), ${mock.stats.tokensSent}/${mock.tokenCount} tokens sent`
    )
    if (consoleErrors.length > 0) {
      console.log(`[frame-probe] console errors (${consoleErrors.length}): ${consoleErrors.join(' | ')}`)
    }
    if (pageErrors.length > 0) {
      console.log(`[frame-probe] page errors (${pageErrors.length}): ${pageErrors.join(' | ')}`)
    }

    assert.ok(frames.length > 10, `Frame sampler collected too few frames (${frames.length})`)
    assert.ok(
      mock.stats.tokensSent >= mock.tokenCount,
      `Mock LLM stream only delivered ${mock.stats.tokensSent}/${mock.tokenCount} tokens — the probe did not measure a real stream.`
    )

    const elapsedMs = frames[frames.length - 1] - frames[0]
    const fps = ((frames.length - 1) / elapsedMs) * 1000
    const worstSecond = worstOneSecondFps(frames)
    const longestTaskMs = longTasks.reduce((max, t) => Math.max(max, t.duration), 0)

    console.log(
      `[frame-probe] ${frames.length} frames over ${elapsedMs.toFixed(0)} ms -> ${fps.toFixed(2)} fps sustained ` +
        `(slowest 1 s stretch: ${worstSecond === null ? 'n/a' : worstSecond.toFixed(2) + ' fps'}), ` +
        `long tasks: ${longTasks.length}, longest ${longestTaskMs.toFixed(1)} ms`
    )

    const violations = []
    if (fps < BUDGETS.minFps) {
      violations.push(
        `Frame rate during the mock LLM stream was ${fps.toFixed(2)} fps, below the ${BUDGETS.minFps} fps sustained budget.`
      )
    }
    if (worstSecond !== null && worstSecond < BUDGETS.minFps) {
      violations.push(
        `Slowest one-second stretch during the mock LLM stream was ${worstSecond.toFixed(2)} fps, below the ${BUDGETS.minFps} fps sustained budget.`
      )
    }
    if (longestTaskMs > BUDGETS.maxLongTaskMs) {
      violations.push(
        `Longest main-thread task during the mock LLM stream was ${longestTaskMs.toFixed(1)} ms, over the ${BUDGETS.maxLongTaskMs} ms budget.`
      )
    }
    if (consoleErrors.length > 0) {
      violations.push(`Probe emitted console errors: ${consoleErrors.join(' | ')}`)
    }
    if (pageErrors.length > 0) {
      violations.push(`Probe emitted page errors: ${pageErrors.join(' | ')}`)
    }

    await context.close()
    return {
      fps,
      worstSecond,
      longestTaskMs,
      longTaskCount: longTasks.length,
      frameCount: frames.length,
      elapsedMs,
      violations,
    }
  } finally {
    await browser.close()
    if (server) await server.close()
    await mock.close()
  }
}

/* ------------------------------------------------------------------ *
 * Gate                                                               *
 * ------------------------------------------------------------------ */

export async function runBundleBudgetGate({ distDir = 'dist' } = {}) {
  const bundle = runBundleBudget({ distDir })
  const probe = await runFrameTimeProbe({ outDir: distDir })

  const violations = [...bundle.violations, ...probe.violations]
  if (violations.length > 0) {
    throw new Error(
      `Bundle / frame-time budget gate failed:\n${violations.map((v) => `  - ${v}`).join('\n')}`
    )
  }

  console.log(
    `[bundle-budget] PASS: entry ${formatKb(bundle.report.entry.gzipBytes)} KB, ` +
      `initial JS ${formatKb(bundle.report.initialJsGzipBytes)} KB, ` +
      `${bundle.report.routeChunks.filter((c) => !/(?:^|[-/])vendor-three-/.test(c.file)).length} route chunk(s), ` +
      `${probe.fps.toFixed(2)} fps sustained, longest task ${probe.longestTaskMs.toFixed(1)} ms`
  )
  return { bundle: bundle.report, probe }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const distFlagIndex = args.indexOf('--dist')
  const distDir = distFlagIndex >= 0 ? args[distFlagIndex + 1] : 'dist'
  runBundleBudgetGate({ distDir }).catch((err) => {
    console.error('[bundle-budget] FAIL:', err)
    process.exit(1)
  })
}
