/**
 * Opt-in environment check: `npm run check:env`.
 *
 * Verifies that every variable the app and the API routes need is present,
 * then exits non-zero with the list of missing names. Values are never
 * printed. This script is deliberately NOT wired into `build` / `prebuild`.
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/** Variables with no safe default — a missing value breaks a real feature. */
const REQUIRED = [
  { name: 'VITE_SUPABASE_URL', usedBy: 'src/lib/supabaseRest.ts (cloud sync)' },
  { name: 'VITE_SUPABASE_ANON_KEY', usedBy: 'src/lib/supabaseRest.ts (cloud sync)' },
  { name: 'STARTUP_API_KEY', usedBy: 'api/llm/chat/completions.js, vite.config.ts' },
  { name: 'CARTESIA_API_KEY', usedBy: 'api/cartesia/*.js, vite.config.ts' },
]

/** Variables that fall back to a built-in default when unset. */
const OPTIONAL = [
  'STARTUP_API_BASE',
  'CARTESIA_API_BASE',
  'VITE_LLM_API_URL',
  'VITE_LLM_FALLBACK_URL',
  'VITE_LLM_MODEL_WAKIL_PRO',
  'VITE_LLM_MODEL_WAKIL_NORMAL',
  'VITE_LLM_MODEL_WAKIL',
]

/** Vite's own precedence, most specific first. */
const ENV_FILES = [
  '.env.local',
  '.env.production.local',
  '.env.production',
  '.env',
]

function parseEnvFile(file) {
  const values = {}
  if (!fs.existsSync(file)) return values
  for (const rawLine of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq <= 0) continue
    const key = line.slice(0, eq).replace(/^export\s+/, '').trim()
    let value = line.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length > 1) ||
      (value.startsWith("'") && value.endsWith("'") && value.length > 1)
    ) {
      value = value.slice(1, -1)
    }
    values[key] = value
  }
  return values
}

const fileEnv = {}
const loadedFiles = []
for (const rel of ENV_FILES) {
  const abs = path.join(REPO_ROOT, rel)
  if (!fs.existsSync(abs)) continue
  loadedFiles.push(rel)
  Object.assign(fileEnv, parseEnvFile(abs))
}

const resolve = (name) => {
  const fromProcess = process.env[name]
  if (typeof fromProcess === 'string' && fromProcess.trim()) return fromProcess.trim()
  const fromFile = fileEnv[name]
  return typeof fromFile === 'string' && fromFile.trim() ? fromFile.trim() : ''
}

const missing = REQUIRED.filter((entry) => !resolve(entry.name))
const unsetOptional = OPTIONAL.filter((name) => !resolve(name))

console.log(
  `[check-env] Sources: process.env${loadedFiles.length ? `, ${loadedFiles.join(', ')}` : ''}`
)

if (unsetOptional.length > 0) {
  console.log(
    `[check-env] Optional, using built-in defaults: ${unsetOptional.join(', ')}`
  )
}

if (missing.length > 0) {
  console.error('[check-env] FAIL — missing required environment variables:')
  for (const entry of missing) {
    console.error(`  - ${entry.name}  (used by ${entry.usedBy})`)
  }
  console.error(
    '[check-env] Set them in .env.local for local development and in the Vercel project settings for deploys.'
  )
  process.exit(1)
}

console.log(`[check-env] PASS — all ${REQUIRED.length} required variables are set`)
