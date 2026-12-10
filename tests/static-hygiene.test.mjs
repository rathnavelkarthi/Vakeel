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

  return {
    filesScanned: targets.length,
    findings,
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const res = runStaticHygieneChecks()
  console.log(`[static-hygiene] Scanned ${res.filesScanned} files`)
  if (res.findings.length > 0) {
    for (const f of res.findings) {
      console.error(`  FAIL ${f.file}:${f.line} [${f.rule}] -> ${f.snippet}`)
    }
    process.exit(1)
  }
  console.log('[static-hygiene] PASS (0 forbidden iOS/Hindi references)')
}
