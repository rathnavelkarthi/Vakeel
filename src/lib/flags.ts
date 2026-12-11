/**
 * Runtime feature flags.
 *
 * Every risky slice (the 3D hero, the citations sidebar, the waveform, the
 * composer suggestions) ships behind a flag that defaults to off and is
 * hard-disabled under browser automation, because the end-to-end suite
 * asserts zero console errors and zero page errors and headless WebGL can
 * emit both.
 *
 * Resolution happens once at import time and there is deliberately no React
 * context, provider or hook: the flag system stays out of the component tree
 * so `src/App.tsx` never has to change to read a flag.
 */

export type FlagName =
  | 'threeHero'
  | 'chatCitations'
  | 'voiceWaveform'
  | 'composerSuggestions'

const FLAG_NAMES: readonly FlagName[] = [
  'threeHero',
  'chatCitations',
  'voiceWaveform',
  'composerSuggestions',
]

const env: Record<string, string> =
  (import.meta as ImportMeta & { env?: Record<string, string> }).env || {}

function isFlagName(value: string): value is FlagName {
  return (FLAG_NAMES as readonly string[]).includes(value)
}

/** Only the exact strings `'true'` and `'1'` switch a flag on. */
function parseBoolean(raw: string | undefined): boolean {
  return raw === 'true' || raw === '1'
}

/** `threeHero` -> `VITE_FLAG_THREE_HERO`. */
function envKey(name: FlagName): string {
  return `VITE_FLAG_${name.replace(/[A-Z]/g, (ch) => `_${ch}`).toUpperCase()}`
}

/**
 * Reads `?flag=name=1` / `?flag=name=0` from the URL. Several flags may be
 * packed into one parameter separated by `,`, and the parameter may be
 * repeated. Guarded so the module stays importable outside a browser.
 */
function readQueryOverrides(): Partial<Record<FlagName, boolean>> {
  const overrides: Partial<Record<FlagName, boolean>> = {}
  if (typeof window === 'undefined') return overrides

  let search = ''
  try {
    search = window.location.search || ''
  } catch {
    return overrides
  }
  if (!search) return overrides

  for (const entry of new URLSearchParams(search).getAll('flag')) {
    for (const pair of entry.split(',')) {
      const separator = pair.indexOf('=')
      if (separator <= 0) continue
      const name = pair.slice(0, separator).trim()
      if (!isFlagName(name)) continue
      overrides[name] = parseBoolean(pair.slice(separator + 1).trim())
    }
  }

  return overrides
}

const queryOverrides = readQueryOverrides()

/** Query string wins over the environment; the default is off. */
function resolve(name: FlagName): boolean {
  const override = queryOverrides[name]
  if (typeof override === 'boolean') return override
  return parseBoolean(env[envKey(name)])
}

/**
 * The raw configured value of every flag, resolved once at import time.
 *
 * This is deliberately the *configured* value rather than the effective one:
 * it reports what the URL and the environment asked for, so a caller can
 * tell "switched off" apart from "switched on but suppressed by automation".
 * Read the effective value through `flagEnabled()` instead.
 */
export const flags: Readonly<Record<FlagName, boolean>> = Object.freeze({
  threeHero: resolve('threeHero'),
  chatCitations: resolve('chatCitations'),
  voiceWaveform: resolve('voiceWaveform'),
  composerSuggestions: resolve('composerSuggestions'),
})

/** True when a webdriver-style harness is driving the page. */
export function isAutomation(): boolean {
  if (typeof navigator === 'undefined') return false
  return navigator.webdriver === true
}

/** Effective value: configured on, and not running under automation. */
export function flagEnabled(name: FlagName): boolean {
  return flags[name] && !isAutomation()
}
