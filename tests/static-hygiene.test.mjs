import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(__dirname, '..')

const SCAN_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.css', '.html'])

const FORBIDDEN_RULES = [
  { name: 'Hindi', regex: /\bhindi\b/gi },
  { name: 'Hinglish', regex: /\bhinglish\b/gi },
  { name: 'Devanagari Hindi', regex: /हिंदी/g },
  { name: 'hi-IN locale', regex: /\bhi-IN\b/g },
  { name: 'iOS', regex: /\biOS\b/g },
  { name: 'iPhone', regex: /\biphone\b/gi },
  { name: 'iPad', regex: /\bipad\b/gi },
  { name: 'App Store', regex: /\bapp\s*store\b/gi },
  { name: 'apple-touch-icon', regex: /apple-touch-icon/gi },
  { name: 'Apple OAuth', regex: /apple\s*oauth/gi },
  { name: '-apple-system', regex: /-apple-system/gi },
]

/* ------------------------------------------------------------------ *
 * Inline raw-colour ratchet (style={{ ... }} object literals, .tsx)  *
 * ------------------------------------------------------------------ *
 * This is a RATCHET, not a wall: the codebase already ships many raw  *
 * rgba()/hex literals inside inline style objects. `inline-color-     *
 * baseline.json` records, per file, how many of those violations are  *
 * tolerated today. A file fails only when it EXCEEDS its recorded     *
 * ceiling; dropping below it always passes (lower the entry to lock   *
 * the improvement in). Files absent from the baseline have a ceiling  *
 * of 0. Run `node tests/static-hygiene.test.mjs --update-baseline` to *
 * regenerate the file from the current tree.                          *
 * ------------------------------------------------------------------ */

const INLINE_COLOR_BASELINE_FILE = path.join(__dirname, 'inline-color-baseline.json')

// Never flagged: these components legitimately take / emit raw colours.
const INLINE_COLOR_ALLOWLIST = new Set([
  'src/components/Toast.tsx',
  'src/components/open-source/ClickSpark.tsx',
  'src/components/open-source/AnimatedNumber.tsx',
])

const INLINE_COLOR_RULES = [
  {
    name: 'inline-hex-color',
    regex: /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![0-9a-fA-F])/g,
  },
  {
    name: 'inline-rgb-color',
    regex: /\brgba?\s*\(/g,
  },
]

const STYLE_OBJECT_OPEN = /style=\{\{/g

function walkFiles(dir) {
  const results = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...walkFiles(full))
    } else if (SCAN_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      results.push(full)
    }
  }
  return results
}

function toPosixRelative(file) {
  return path.relative(REPO_ROOT, file).split(path.sep).join('/')
}

/**
 * Locate the character span of every `style={{ ... }}` object literal.
 * Brace depth is counted from the object literal's opening `{`; quoted
 * strings are skipped so braces inside string values cannot unbalance it.
 */
function findStyleObjectSpans(content) {
  const spans = []
  STYLE_OBJECT_OPEN.lastIndex = 0
  let match
  while ((match = STYLE_OBJECT_OPEN.exec(content)) !== null) {
    const start = match.index + match[0].length - 1
    let depth = 0
    let quote = null
    let index = start
    let end = -1
    while (index < content.length) {
      const char = content[index]
      if (quote) {
        if (char === '\\') {
          index += 2
          continue
        }
        if (char === quote) quote = null
        index++
        continue
      }
      if (char === '"' || char === "'" || char === '`') {
        quote = char
        index++
        continue
      }
      if (char === '{') {
        depth++
      } else if (char === '}') {
        depth--
        if (depth === 0) {
          end = index + 1
          break
        }
      }
      index++
    }
    if (end === -1) end = content.length
    spans.push([start, end])
    STYLE_OBJECT_OPEN.lastIndex = Math.max(STYLE_OBJECT_OPEN.lastIndex, end)
  }
  return spans
}

function buildLineIndex(content) {
  const offsets = [0]
  for (let i = 0; i < content.length; i++) {
    if (content[i] === '\n') offsets.push(i + 1)
  }
  return (idx) => {
    let lo = 0
    let hi = offsets.length - 1
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (offsets[mid] <= idx) lo = mid
      else hi = mid - 1
    }
    return lo + 1
  }
}

/**
 * Every raw hex / rgb() literal that appears inside a `style={{ ... }}`
 * object literal in `content`, ordered by source position.
 */
function collectInlineColorViolations(content) {
  const lines = content.split('\n')
  const lineOf = buildLineIndex(content)
  const violations = []
  for (const [start, end] of findStyleObjectSpans(content)) {
    const slice = content.slice(start, end)
    for (const rule of INLINE_COLOR_RULES) {
      rule.regex.lastIndex = 0
      let hit
      while ((hit = rule.regex.exec(slice)) !== null) {
        const absolute = start + hit.index
        const line = lineOf(absolute)
        violations.push({
          line,
          rule: rule.name,
          snippet: lines[line - 1].trim().slice(0, 140),
          index: absolute,
        })
      }
    }
  }
  violations.sort((a, b) => a.index - b.index)
  return violations
}

export function loadInlineColorBaseline() {
  if (!fs.existsSync(INLINE_COLOR_BASELINE_FILE)) return {}
  const parsed = JSON.parse(fs.readFileSync(INLINE_COLOR_BASELINE_FILE, 'utf8'))
  const counts = parsed && typeof parsed.counts === 'object' && parsed.counts ? parsed.counts : {}
  return counts
}

/**
 * Scan every .tsx file under src (minus the allowlist) and return both the
 * per-file violation counts and the ratchet findings — i.e. only the
 * violations that push a file past its recorded baseline ceiling.
 */
export function runInlineColorRatchet() {
  const tsxTargets = walkFiles(path.join(REPO_ROOT, 'src')).filter(
    (file) => path.extname(file).toLowerCase() === '.tsx'
  )
  const baseline = loadInlineColorBaseline()
  const counts = {}
  const findings = []
  const improvable = []

  for (const file of tsxTargets) {
    const rel = toPosixRelative(file)
    if (INLINE_COLOR_ALLOWLIST.has(rel)) continue
    const violations = collectInlineColorViolations(fs.readFileSync(file, 'utf8'))
    if (violations.length === 0) continue
    counts[rel] = violations.length

    const ceiling = Number.isInteger(baseline[rel]) ? baseline[rel] : 0
    if (violations.length > ceiling) {
      for (const violation of violations.slice(ceiling)) {
        findings.push({
          file: rel,
          line: violation.line,
          rule: violation.rule,
          snippet: violation.snippet,
        })
      }
    } else if (violations.length < ceiling) {
      improvable.push({ file: rel, ceiling, actual: violations.length })
    }
  }

  return { counts, findings, improvable, filesScanned: tsxTargets.length }
}

function writeInlineColorBaseline() {
  const { counts } = runInlineColorRatchet()
  const sorted = {}
  for (const key of Object.keys(counts).sort()) sorted[key] = counts[key]
  const payload = {
    rule: 'inline-style-raw-color',
    ruleIds: INLINE_COLOR_RULES.map((r) => r.name),
    note:
      'Per-file ceiling of raw hex (#rgb/#rrggbb/#rrggbbaa) and raw rgb()/rgba() literals ' +
      'tolerated inside style={{ ... }} object literals in .tsx files under src. Ratchet semantics: ' +
      'a file fails only when its violation count EXCEEDS the ceiling recorded here; ' +
      'dropping below the ceiling always passes and the entry may be lowered or deleted to ' +
      'lock the improvement in. Files absent from this map have a ceiling of 0. ' +
      'Regenerate with: node tests/static-hygiene.test.mjs --update-baseline',
    allowlist: [...INLINE_COLOR_ALLOWLIST].sort(),
    counts: sorted,
  }
  fs.writeFileSync(INLINE_COLOR_BASELINE_FILE, JSON.stringify(payload, null, 2) + '\n')
  return sorted
}

export function runStaticHygieneChecks() {
  const targets = [
    path.join(REPO_ROOT, 'index.html'),
    ...walkFiles(path.join(REPO_ROOT, 'src')),
  ]

  const findings = []
  for (const file of targets) {
    const content = fs.readFileSync(file, 'utf8')
    const lines = content.split(/\r?\n/)
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      for (const rule of FORBIDDEN_RULES) {
        rule.regex.lastIndex = 0
        const match = rule.regex.exec(line)
        if (match) {
          findings.push({
            file: path.relative(REPO_ROOT, file),
            line: i + 1,
            rule: rule.name,
            snippet: line.trim().slice(0, 140),
          })
        }
      }
    }
  }

  const ratchet = runInlineColorRatchet()
  for (const finding of ratchet.findings) findings.push(finding)

  return {
    filesScanned: targets.length,
    findings,
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = new Set(process.argv.slice(2))

  if (argv.has('--update-baseline')) {
    const counts = writeInlineColorBaseline()
    const total = Object.values(counts).reduce((sum, n) => sum + n, 0)
    console.log(
      `[static-hygiene] Wrote ${path.basename(INLINE_COLOR_BASELINE_FILE)} ` +
        `(${Object.keys(counts).length} files, ${total} tolerated violations)`
    )
    process.exit(0)
  }

  const res = runStaticHygieneChecks()
  const ratchet = runInlineColorRatchet()
  console.log(`[static-hygiene] Scanned ${res.filesScanned} files`)
  console.log(
    `[static-hygiene] Inline raw-colour ratchet: ${ratchet.filesScanned} .tsx files, ` +
      `${Object.keys(ratchet.counts).length} with violations, ${ratchet.findings.length} over baseline`
  )
  for (const item of ratchet.improvable) {
    console.log(
      `  note ${item.file}: ${item.actual}/${item.ceiling} inline raw colours — baseline entry can be lowered`
    )
  }
  if (res.findings.length > 0) {
    for (const f of res.findings) {
      console.error(`  FAIL ${f.file}:${f.line} [${f.rule}] -> ${f.snippet}`)
    }
    process.exit(1)
  }
  console.log('[static-hygiene] PASS (0 forbidden iOS/Hindi references)')
}
