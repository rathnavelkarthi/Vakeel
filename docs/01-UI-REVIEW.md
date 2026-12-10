# Phase 01 — UI Review

**Scope:** Whole project (standalone audit — no phase structure)
**Audited:** 2026-12-05
**Baseline:** Abstract 6-pillar standards (no UI-SPEC.md exists)
**Screenshots:** Captured — `.planning/ui-reviews/01-20261205-014907/` (desktop, tablet, mobile, login desktop/mobile, app shell, chat desktop/mobile, settled landing)
**Registry audit:** Skipped — `components.json` not present (shadcn not initialized)

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 4/4 | Zero generic labels; every empty/error/placeholder string is domain-specific and actionable |
| 2. Visuals | 4/4 | Clear focal hierarchy on all captured screens; strong a11y pairing (52 aria-labels, skip-link, focus-visible) |
| 3. Color | 3/4 | Excellent token discipline (630 `var()` usages, only 3 hardcoded hex in TSX) undercut by 26 hardcoded lime `rgba()` alpha variants and broad accent spread |
| 4. Typography | 2/4 | 24 distinct inline font sizes (8 fractional) across 285 `fontSize:` declarations — no enforceable type scale |
| 5. Spacing | 3/4 | Spacing mostly on a 2px grid, but 14 distinct `borderRadius` values (2–24 + 999) and off-scale 3/5/7/22/28/36 values |
| 6. Experience Design | 3/4 | Rich loading/error/empty/disabled/reduced-motion coverage, but no ErrorBoundary, no skeletons, and delete runs without confirmation |

**Overall: 19/24**

---

## Top 3 Priority Fixes

1. **No type scale — 24 distinct inline font sizes (incl. 10.5 / 11.5 / 12.5 / 13.5 / 14.5 / 15.5 / 16.5 / 17.5)** — every screen drifts independently, so identical UI elements render at subtly different sizes across pages; visual rhythm and maintainability both suffer — Define ~7 steps in `src/styles/global.css` (e.g. `--text-xs: 11px; --text-sm: 12px; --text-base: 14px; --text-lg: 16px; --text-xl: 20px; --text-2xl: 28px; --text-display: clamp(...)`) and replace the 285 inline `fontSize:` values with token references (largest offenders: `ChatPage.tsx`, `AppShell.tsx`, `LandingPage.tsx`).
2. **No ErrorBoundary anywhere (`src/App.tsx:79` uses only `<Suspense>`)** — any render-time exception blanks the entire app with no recovery path for a non-technical user seeking legal help — Wrap `<Routes>` in a top-level `ErrorBoundary` component that renders a branded fallback with a "Reload" button and the support copy already used elsewhere ("Could not reach Astra right now. Please try again.").
3. **Chat deletion runs with zero confirmation or undo (`src/components/AppShell.tsx:439-443`)** — one mis-click on the sidebar trash icon permanently destroys a user's case thread; the follow-up toast (`'Chat deleted'`) offers no undo — Add either a confirm step ("Delete 'Security deposit'? This can't be undone.") or an undoable toast (keep the case in memory for ~8s and restore on "Undo").

---

## Detailed Findings

### Pillar 1: Copywriting (4/4)

- **No generic labels.** Grep for `>Submit<`, `>OK<`, `>Cancel<`, `Click Here`, `>Save<` returned **0 matches** across all TSX. CTAs are action- and outcome-specific: "Ask Vakeel AI", "Explore verified counsel →", "Continue as guest →", "Find an advocate →".
- **Empty states are specific and instructive:**
  - `CommandPalette.tsx:109` — "No matching legal commands or cases found."
  - `AppShell.tsx:471` — "No matching chats."
  - `ChatPage.tsx` right rail — "No case open yet / Ask in plain language — get Indian legal information, statutory references, or ask Astra to draft a notice when you need one."
- **Error copy is human, not technical:** `VoiceAgentModal.tsx:356` — "Could not reach Astra right now. Please try again." plus a dedicated `describeMicError` helper (`src/lib/chatHelpers`) for microphone failures.
- **Placeholders teach the input:** `AskPage.tsx:369` — "Describe your situation, paste a notice, or ask Vakeel to draft a letter."; `ChatPage.tsx:1084` — "Reply to Vakeel, ask a follow-up, or ask to draft a document."
- **Domain disclaimers present on every risky surface:** "Legal information, not formal legal advice. Chats saved locally in this browser." (`AskPage`), "Vakeel gives legal information, not legal advice. For decisions, confirm with an advocate." (`ChatPage` footer), privacy note "Stored locally by default…" (case-file rail).
- **Multilingual copy handled natively:** Hindi strings are byte-clean UTF-8 (verified `E0 A4 B9…` for हिंदी); `<title>` em-dash is clean `E2 80 94` — no mojibake in shipped text.
- Minor nit (not scored): placeholder punctuation is inconsistent — "Search chats." (`AppShell.tsx:263`) ends with a period while "Your first name" (`OnboardingPage.tsx:442`) does not.

### Pillar 2: Visuals (4/4)

- **Focal hierarchy confirmed in screenshots:** landing hero reads eyebrow → display serif headline → lead → dual CTA in strict order; app shell uses a clear 3-column layout (nav / workspace / case file) with the composer as the visual anchor; chat view centers the thread with citations as chips and follow-ups as a lime-accented ladder.
- **Icon-only controls are labeled:** 52 `aria-label` attributes and 21 `title=` tooltips across the codebase (e.g. `AppShell.tsx:440` `` aria-label={`Delete ${c.title}`} ``). Heuristic scan for unlabeled icon buttons found only one candidate (`LandingPage.tsx:1221`, a `btn-ghost` with visible adjacent text).
- **Accessibility scaffolding is real, not decorative:** skip-link at `AppShell.tsx:157-158` ("Skip to content"), `:focus-visible` rings for button/a/input/textarea/select/[tabindex] (`global.css:114-119`) plus command-palette and composer variants (`global.css:550`, `app.css:221`).
- **Heading structure is sound:** exactly one `<h1>` per page (LandingPage:595, AskPage:307, AuthPage:449, AdvocatesPage:316, ProfileSetupPage:104); `<h2>`/`<h3>` used consistently for sections.
- **Motion respects user preference:** `prefers-reduced-motion` guards in 5 places (`global.css:194,398,458`, `app.css:502`, `landing.css:759`), and `SplitTextReveal.tsx:18-23` short-circuits to plain text under reduced motion.
- Note: early screenshots caught the hero mid-reveal (`SplitTextReveal` animates words from `opacity: 0`); the settled capture (`.planning/ui-reviews/01-20261205-014907/landing-settled.png`) shows the full headline rendering correctly — timing artifact, not a defect.

### Pillar 3: Color (3/4)

- **Token system is genuinely strong:**
  - 23 color tokens defined in `src/styles/global.css` (`--bg: #070706`, `--ink: #f4f1e8`, `--muted: #b8b5ab`, `--lime: #d7f36a`, `--lime-ink: #0a0a08`, surfaces, lines, paper variants).
  - **630 `var(--…)` usages in TSX** vs **only 3 hardcoded hex literals in all TSX** — and all 3 are the accent itself passed as a prop: `Toast.tsx:11` (`color="#D7F36A"`), `LandingPage.tsx:608` (`<ClickSpark sparkColor="#D7F36A">`), `ClickSpark.tsx`.
  - Contrast is documented at the token level: `global.css:22` comments `>= 9.2:1 on #070706`; `global.css:26` comments `>= 15.8:1` for `--lime-ink` on lime.
- **Deduction — alpha-variant drift:** 26 occurrences of `rgba(215, 243, 106, …)` hardcoded in TSX (e.g. `LandingPage.tsx` uses `rgba(215,243,106,0.12/0.18/0.45)`), duplicating `--lime` by hand instead of a token like `--lime-a12`. Total 55 `rgba()` literals across TSX. Any future brand-color change will miss these.
- **Deduction — one non-token color rule:** `landing.css:693` — `linear-gradient(155deg, #252019 0%, #161410 55%, …)` bypasses tokens (all other CSS hexes sit inside token definitions).
- **Accent breadth:** `var(--lime)` appears 117 times in TSX (+26 rgba copies ≈ 143 accent usages) across CTAs, active tabs, links, badges, progress bars, and status dots. Visually the screenshots still respect a ~70% dark / 25% ink / 5% lime split, so this reads as a disciplined single-accent system rather than rainbow noise — but it exceeds the ">10 unique elements" abstraction threshold and concentrates brand risk in one token.

### Pillar 4: Typography (2/4)

- **285 inline `fontSize:` declarations across TSX with 24 distinct numeric values:**

  | Cluster | Values (occurrences) |
  |---|---|
  | Micro/label | 10 (12), 10.5 (19), 11 (35), 11.5 (17) |
  | Body-ish | 12 (65), 12.5 (26), 13 (35), 13.5 (12) |
  | Body | 14 (29), 14.5 (5), 15 (5), 15.5 (2) |
  | Large | 16 (1), 16.5 (1), 17 (1), 17.5 (1), 18 (2), 20 (1), 22 (1), 26 (1), 28 (1), 30 (1), 38 (1), 40 (1) |

- **8 fractional sizes** (10.5, 11.5, 12.5, 13.5, 14.5, 15.5, 16.5, 17.5) indicate per-component nudging rather than a scale — 12 and 12.5 coexist, as do 13/13.5/14/14.5. Abstract standard flags >4 sizes; this is 6× that.
- **4 font weights in use** (400/500/600/700 via `fontWeight:` and CSS `font-weight`), above the >2 threshold — though they map cleanly to the loaded Plus Jakarta Sans / Inter / JetBrains Mono families in `index.html`, so this is defensible.
- **Font family system is a strength:** exactly 3 families wired through tokens (`--font-sans`, `--font-serif` Instrument Serif for display, `--font-mono` JetBrains Mono for eyebrows/labels) with `font-family: var(--…)` used consistently in CSS; only one inline `fontFamily:` escape hatch in TSX.
- **Scale exists in CSS but isn't enforced:** `global.css` defines `var(--text-display)` / `var(--text-lead)` (used by `.hero-display`, `.hero-lead` at `landing.css:248+`), yet 285 inline declarations ignore it.

### Pillar 5: Spacing (3/4)

- **No Tailwind / no arbitrary class values:** 0 matches for `p-|px-|gap-|space-` utility classes and 0 `[Npx]`/`[Nrem]` arbitrary values — spacing is entirely inline numeric + CSS.
- **Inline spacing is mostly disciplined:** 253 `gap|margin|padding` numeric declarations cluster tightly on a 2px grid — top values: 8 (37×), 10 (30×), 6 (26×), 0 (27×), 14 (18×), 12 (17×), 4 (15×), 16 (7×). Off-scale stragglers: 3 (2×), 5 (10×), 7 (4×), 22, 28, 36 — small enough to be one-off fixes.
- **Deduction — radius sprawl:** 14 distinct `borderRadius` values: 999 (31×), 8 (17×), 12 (16×), 10 (15×), 7 (6×), 16 (5×), 20 (5×), 14 (5×), 6 (2×), 24 (2×), 2/5/9/22 (1× each). Pills (999) and cards (12) dominate correctly, but 7/8/9/10 are visually near-identical and should collapse to one step; 2/5/22 look like one-offs.
- Only 8 `boxShadow:` declarations and a small, coherent transition vocabulary (`0.16s`, `0.18s` cubic-bezier, `0.2s`, `300ms`, spring 260/24) — motion/depth tokens are in better shape than radius.

### Pillar 6: Experience Design (3/4)

- **Loading coverage is good:** 51 matches for loading/pending/aria-busy patterns — `AuthPage.tsx:167` (`loading` state on submit), per-case `pendingCases` map in `src/lib/auth.tsx:123` disabling duplicate actions, `App.tsx:27` `PageFallback` with animated `streaming-dot` inside `<Suspense>` (`App.tsx:79`), and submit buttons disabled while in flight (8 `disabled=` bindings). Voice flow has explicit mic/TTS error surfaces (`VoiceAgentModal.tsx:68,197,304`).
- **Error handling is broad:** 93 matches — try/catch around every network/audio path, `catch {}` fallbacks, sonner toasts (`ChatPage.tsx` uses `toast.success`/error), and user-facing recovery copy (see Pillar 1).
- **Empty states handled everywhere they matter:** filtered lists (`AppShell.tsx:469`), command palette (`CommandPalette.tsx:109`), empty case file ("No case open yet"), zero-message guards (`auth.tsx:469`, `AskPage.tsx:131`).
- **Deduction — no ErrorBoundary:** 0 matches in `src`. `App.tsx` relies solely on `Suspense`; a runtime render exception yields a blank white/black screen with no reload affordance.
- **Deduction — no skeletons:** 0 matches for `skeleton`; loading is a text fallback only (`PageFallback` = "Loading Vakeelapp."), so route transitions flash an empty centered string rather than preserving layout.
- **Deduction — destructive action without confirmation:** `AppShell.tsx:439-443` deletes a case thread immediately on click (no `confirm()`, no undo in the toast). 0 uses of `confirm()` project-wide — fine for non-destructive flows, unsafe here.
- **Positive controls present:** `role="dialog"`/`aria-modal` on modal surfaces, `role=status`/`aria-busy` in 3 places, `prefers-reduced-motion` (5 guards), skip-link, and `title`/`aria-label` on icon buttons — accessibility and state hygiene are well above baseline.

---

## Files Audited

**Entry & routing:** `index.html`, `src/main.tsx`, `src/App.tsx`

**Pages (7):** `src/pages/LandingPage.tsx`, `AskPage.tsx`, `ChatPage.tsx`, `AuthPage.tsx`, `AdvocatesPage.tsx`, `OnboardingPage.tsx`, `ProfileSetupPage.tsx`

**Components (17):** `src/components/AppShell.tsx`, `VoiceAgentModal.tsx`, `CommandPalette.tsx`, `Toast.tsx`, `MarkdownRenderer.tsx`, `SpotlightCard.tsx`, `MotionPrimitives.tsx`, `BrandMark.tsx`, `AmbientBackdrop.tsx`, `AiPulseOrb.tsx`, `open-source/SplitTextReveal.tsx`, `open-source/ClickSpark.tsx`, `open-source/AnimatedNumber.tsx`, `open-source/BorderBeam.tsx`, `open-source/DotPattern.tsx`, `open-source/Magnetic.tsx`, `open-source/Marquee.tsx`, `open-source/ScrollProgressLine.tsx`

**State & data:** `src/lib/auth.tsx`, `src/lib/chatHelpers.ts`, `src/data/mockData.ts`

**Styles (3):** `src/styles/global.css`, `src/styles/app.css`, `src/styles/landing.css`

**Screenshots (11):** `.planning/ui-reviews/01-20261205-014907/` — `desktop.png`, `desktop-settled.png`, `landing-settled.png`, `tablet.png`, `mobile.png`, `login-desktop.png`, `login-mobile.png`, `login-mobile2.png`, `app-desktop.png`, `chat-desktop.png`, `chat-mobile.png` (git-ignored via `.planning/ui-reviews/.gitignore`)

**Note on counts:** all color/typography/spacing figures were byte-verified against file contents (raw UTF-8 reads), superseding any earlier shell-glob estimates.
