import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(__dirname, '..')

function findAndroidSdkTool(subpath) {
  const sdkRoot =
    process.env.ANDROID_HOME ||
    process.env.ANDROID_SDK_ROOT ||
    path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk')

  const buildToolsDir = path.join(sdkRoot, 'build-tools')
  if (fs.existsSync(buildToolsDir)) {
    const versions = fs.readdirSync(buildToolsDir).sort().reverse()
    for (const v of versions) {
      const candidate = path.join(buildToolsDir, v, subpath)
      if (fs.existsSync(candidate)) return candidate
    }
  }
  return null
}

function listZipEntriesViaPowershell(zipPath) {
  const cmd = `Add-Type -AssemblyName System.IO.Compression.FileSystem; $z = [System.IO.Compression.ZipFile]::OpenRead('${zipPath.replace(/'/g, "''")}'); $z.Entries | ForEach-Object { $_.FullName }; $z.Dispose()`
  const out = execFileSync('powershell.exe', ['-NoProfile', '-Command', cmd], {
    encoding: 'utf8',
  })
  return out
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
}

export function runApkVerification() {
  const testerApk = path.join(REPO_ROOT, 'release', 'vakeelapp-tester.apk')
  const debugApk = path.join(
    REPO_ROOT,
    'android',
    'app',
    'build',
    'outputs',
    'apk',
    'debug',
    'app-debug.apk'
  )

  assert.ok(fs.existsSync(debugApk), `Missing Gradle debug APK at ${debugApk}`)
  assert.ok(fs.existsSync(testerApk), `Missing tester APK at ${testerApk}`)
  const sizeMb = (fs.statSync(testerApk).size / (1024 * 1024)).toFixed(2)
  assert.ok(fs.statSync(testerApk).size > 100_000, 'APK file unexpectedly small')

  const aapt2 = findAndroidSdkTool(process.platform === 'win32' ? 'aapt2.exe' : 'aapt2')
  assert.ok(aapt2, 'aapt2 not found under Android SDK build-tools')
  const badging = execFileSync(aapt2, ['dump', 'badging', testerApk], {
    encoding: 'utf8',
  })
  assert.ok(
    badging.includes("package: name='in.vakeelapp.app'"),
    'APK badging missing package in.vakeelapp.app'
  )
  assert.ok(
    badging.includes("android.permission.RECORD_AUDIO"),
    'APK missing RECORD_AUDIO permission'
  )
  assert.ok(
    badging.includes("android.permission.INTERNET"),
    'APK missing INTERNET permission'
  )

  const apksigner = findAndroidSdkTool(
    process.platform === 'win32' ? 'apksigner.bat' : 'apksigner'
  )
  assert.ok(apksigner, 'apksigner not found under Android SDK build-tools')
  const verifyOut =
    process.platform === 'win32'
      ? execFileSync(
          'powershell.exe',
          [
            '-NoProfile',
            '-Command',
            `& '${apksigner.replace(/'/g, "''")}' verify --verbose '${testerApk.replace(/'/g, "''")}'`,
          ],
          { encoding: 'utf8' }
        )
      : execFileSync(apksigner, ['verify', '--verbose', testerApk], {
          encoding: 'utf8',
        })
  assert.ok(
    verifyOut.includes('Verifies'),
    `apksigner output did not confirm Verifies: ${verifyOut}`
  )

  const entries = listZipEntriesViaPowershell(testerApk)
  assert.ok(
    entries.includes('assets/public/index.html'),
    'APK missing assets/public/index.html'
  )
  assert.ok(
    entries.some((e) => e.startsWith('assets/public/assets/') && e.endsWith('.js')),
    'APK missing bundled JS assets under assets/public/assets/'
  )

  let adbStatus = 'no-device'
  const adbPath = fs.existsSync('C:\\Android\\adb.exe') ? 'C:\\Android\\adb.exe' : 'adb'
  try {
    const devOut = execFileSync(adbPath, ['devices'], { encoding: 'utf8' })
    const online = devOut
      .split(/\r?\n/)
      .slice(1)
      .filter((l) => /\tdevice\s*$/.test(l))
    if (online.length > 0) {
      execFileSync(adbPath, ['install', '-r', testerApk], { encoding: 'utf8' })
      execFileSync(
        adbPath,
        ['shell', 'am', 'start', '-n', 'in.vakeelapp.app/.MainActivity'],
        { encoding: 'utf8' }
      )
      adbStatus = `installed-and-launched (${online[0]})`
    }
  } catch {
    adbStatus = 'adb-unavailable'
  }

  return {
    testerApk,
    sizeMb,
    packageName: 'in.vakeelapp.app',
    adbStatus,
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const info = runApkVerification()
  console.log(
    `[apk-verify] PASS: ${info.testerApk} (${info.sizeMb} MB, ${info.packageName}, adb=${info.adbStatus})`
  )
}
