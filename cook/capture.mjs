import { chromium } from 'file:///C:/Users/rathn/.gemini/antigravity/scratch/teamwork_tmp/9bcc1b75-1191-429d-8b05-47b6cb561f57/qa_suite/node_modules/playwright/index.mjs'
import fs from 'node:fs'
import path from 'node:path'

const BASE_URL = process.env.COOK_URL || 'http://127.0.0.1:4173'
const ROUND = process.argv[2] || 'r01'
const OUT_DIR = path.resolve('cook', 'stills', ROUND)
fs.mkdirSync(OUT_DIR, { recursive: true })

const errors = []
const checks = []

async function run() {
  const browser = await chromium.launch({ headless: true })
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    })
    const page = await context.newPage()

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error [${page.url()}]: ${msg.text()}`)
      }
    })
    page.on('pageerror', (err) => {
      errors.push(`pageerror [${page.url()}]: ${err.message}`)
    })

    // S01: Landing Hero (1440x900)
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(750)
    const overflowDesktop = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
    checks.push({ check: 'landing-desktop-overflow', delta: overflowDesktop })
    await page.screenshot({ path: path.join(OUT_DIR, 'S01.png') })

    // S02: Switch scenario tab first, then lock exact viewport at #demo top flush
    const switchBtn = page.locator('#demo [role="tab"]').nth(1)
    const demoScoreBefore = await page.locator('#demo').textContent()
    if (await switchBtn.count()) {
      await switchBtn.click()
      await page.waitForTimeout(950)
    }
    const demoScoreAfter = await page.locator('#demo').textContent()
    checks.push({
      check: 'demo-tab-switched',
      changed: demoScoreBefore !== demoScoreAfter,
    })
    await page.evaluate(() => {
      document.getElementById('demo')?.scrollIntoView({ behavior: 'instant', block: 'start' })
    })
    await page.waitForTimeout(300)
    await page.screenshot({ path: path.join(OUT_DIR, 'S02.png') })

    // S01-mobile: Landing Hero (390x844)
    const mobileContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
    })
    const mobilePage = await mobileContext.newPage()
    mobilePage.on('pageerror', (err) => errors.push(`mobile pageerror: ${err.message}`))
    await mobilePage.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' })
    await mobilePage.evaluate(() => document.fonts.ready)
    await mobilePage.waitForTimeout(750)
    const overflowMobile = await mobilePage.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
    checks.push({ check: 'landing-mobile-overflow', delta: overflowMobile })
    await mobilePage.screenshot({ path: path.join(OUT_DIR, 'S01-mobile.png') })
    await mobileContext.close()

    // S03: /app/chat thread + preparation checklist + action bar tooltips
    await page.goto(`${BASE_URL}/app/chat`, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(700)
    const h1CountChat = await page.locator('h1').count()
    const overflowChat = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
    checks.push({ check: 'chat-h1-count', count: h1CountChat })
    checks.push({ check: 'chat-overflow', delta: overflowChat })
    await page.screenshot({ path: path.join(OUT_DIR, 'S03.png') })

    // S05: /app Empty Ask Workspace (R05 calm starter)
    await page.goto(`${BASE_URL}/app`, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(650)
    const overflowAsk = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
    checks.push({ check: 'ask-overflow', delta: overflowAsk })
    await page.screenshot({ path: path.join(OUT_DIR, 'S05.png') })

    // S04: /app Active prompt draft + Astra Mode Menu open via @base-ui/react/menu
    await page.getByLabel('Ask a legal question').fill(
      'Review my landlord withholding my ₹80,000 security deposit after handover.'
    )
    await page.waitForTimeout(150)
    const menuTrigger = page
      .locator('.app-main button[aria-haspopup="menu"]')
      .first()
    await menuTrigger.click()
    await page.waitForTimeout(250)
    const menuVisible = await page.getByRole('menu').isVisible()
    await page.keyboard.press('ArrowDown')
    await page.waitForTimeout(150)
    checks.push({ check: 'base-menu-visible', visible: menuVisible })
    await page.screenshot({ path: path.join(OUT_DIR, 'S04.png') })
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)
    const menuClosedAfterEsc = !(await page.getByRole('menu').isVisible().catch(() => false))
    checks.push({ check: 'base-menu-escape-closes', closed: menuClosedAfterEsc })

    // Voice modal check via @base-ui/react/dialog + Escape close
    const voiceBtn = page.getByRole('button', { name: /Open Astra voice chat/i })
    if (await voiceBtn.count()) {
      await voiceBtn.click()
      await page.waitForTimeout(250)
      const voiceDialogVisible = await page.getByRole('dialog').isVisible().catch(() => false)
      checks.push({ check: 'voice-dialog-visible', visible: voiceDialogVisible })
      await page.keyboard.press('Escape')
      const voiceClosedEsc = await page
        .getByRole('dialog')
        .waitFor({ state: 'hidden', timeout: 2000 })
        .then(() => true)
        .catch(() => false)
      checks.push({ check: 'voice-dialog-escape-closes', closed: voiceClosedEsc })
    }

    // Extra modal check on /app/advocates (@base-ui/react/dialog + focus trap + Rule 36 check)
    await page.goto(`${BASE_URL}/app/advocates`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(550)
    const bodyText = await page.locator('body').innerText()
    const hasMatchLeak = /match\s*%|\bverified advocate\b/i.test(bodyText)
    checks.push({ check: 'rule36-no-forbidden-copy', clean: !hasMatchLeak })

    const viewProfileBtn = page.getByRole('button', { name: /View profile|Review brief/i }).first()
    if (await viewProfileBtn.count()) {
      await viewProfileBtn.click()
      await page.waitForTimeout(250)
      const profileDialogVisible = await page.getByRole('dialog').isVisible()
      checks.push({ check: 'advocates-profile-dialog', visible: profileDialogVisible })
      const reqBtn = page.getByRole('button', { name: /Review brief & request consult/i })
      if (await reqBtn.count()) {
        await reqBtn.click()
        await page.waitForTimeout(250)
        const confirmBtn = page.getByRole('button', { name: /Confirm sample request/i })
        const disabledBefore = await confirmBtn.isDisabled()
        await page.getByRole('checkbox').check()
        await page.waitForTimeout(150)
        const disabledAfter = await confirmBtn.isDisabled()
        checks.push({
          check: 'consent-dialog-gate',
          disabledBefore,
          enabledAfterCheck: !disabledAfter,
        })
        await page.screenshot({ path: path.join(OUT_DIR, 'S05-modal.png') })
        await page.keyboard.press('Escape')
        await page.waitForTimeout(200)
        const modalClosed = !(await page.getByRole('dialog').isVisible().catch(() => false))
        checks.push({ check: 'consent-dialog-escape-closes', closed: modalClosed })
      }
    }

    console.log(JSON.stringify({ round: ROUND, checks, errors }, null, 2))
    if (errors.length > 0) {
      process.exitCode = 1
    }
  } finally {
    await browser.close()
  }
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
