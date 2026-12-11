import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { runStaticHygieneChecks } from './static-hygiene.test.mjs'
import { runLegalScopeAndI18nTests } from './legal-scope.test.mjs'
import {
  runScopeGuardAdversarialRegressions,
  runBrowserChallengerRegressions
} from './challenger-regressions.test.mjs'
import { runBrowserE2E } from './browser-e2e.test.mjs'
import { runBundleBudgetGate } from './bundle-budget.test.mjs'
import { runApkVerification } from './apk-verify.test.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(__dirname, '..')

async function main() {
  const args = new Set(process.argv.slice(2))
  const withBuild = args.has('--with-build') || args.has('--gate1')
  const withApk = args.has('--with-apk') || args.has('--gate1')

  console.log('=== 1. Static Hygiene Scan ===')
  const hygiene = runStaticHygieneChecks()
  console.log(`Scanned ${hygiene.filesScanned} files, findings: ${hygiene.findings.length}`)
  if (hygiene.findings.length > 0) {
    for (const f of hygiene.findings) {
      console.error(`  FAIL ${f.file}:${f.line} [${f.rule}] -> ${f.snippet}`)
    }
    process.exit(1)
  }

  console.log('=== 2. Legal Scope & i18n Unit Tests ===')
  const scopeGroups = runLegalScopeAndI18nTests()
  console.log(`PASS (${scopeGroups.length} groups)`)

  console.log('=== 3. Challenger Regressions (MediaStream leaks, native-STT retry, regenerate duplication) ===')
  runScopeGuardAdversarialRegressions()
  await runBrowserChallengerRegressions()
  console.log('PASS')

  if (withBuild) {
    console.log('=== 4. Typecheck & Production Build ===')
    execFileSync(
      process.platform === 'win32' ? 'npx.cmd' : 'npx',
      ['tsc', '--noEmit'],
      { cwd: REPO_ROOT, stdio: 'inherit', shell: process.platform === 'win32' }
    )
    execFileSync(
      process.platform === 'win32' ? 'npm.cmd' : 'npm',
      ['run', 'build'],
      { cwd: REPO_ROOT, stdio: 'inherit', shell: process.platform === 'win32' }
    )
  }

  console.log('=== 5. Bundle Size & Frame-Time Budget (vite preview --port 4176) ===')
  await runBundleBudgetGate()

  console.log('=== 6. Playwright E2E (vite preview --port 4173) ===')
  await runBrowserE2E({ staticDist: false })

  console.log('=== 7. Playwright Smoke (static dist/ without /api/* proxies) ===')
  await runBrowserE2E({ staticDist: true })

  if (withApk) {
    console.log('=== 8. Android APK Verification ===')
    const info = runApkVerification()
    console.log(
      `PASS: ${info.testerApk} (${info.sizeMb} MB, ${info.packageName}, adb=${info.adbStatus})`
    )
  }

  console.log('=== ALL SELECTED CHECKS PASSED ===')
}

main().catch((err) => {
  console.error('VERIFICATION FAILED:', err)
  process.exit(1)
})
