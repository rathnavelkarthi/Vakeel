# Vakeelapp — QA, Accessibility & Before-and-After Report

This document covers **Deliverable 15 (QA & Accessibility Report)**, **Deliverable 16 (Before-and-After Comparison)**, and the **Decision Log** for the Vakeelapp React web application (`c:\Users\rathn\OneDrive\Pictures\vakkel app`) and Framer site (`p5l5HyRzxJpCSa0iZlPr`, branch `dusky-shore`).

---

## 1. Tooling & Verification Transparency

A `better-design` MCP server is not installed in this environment, so no `better-design` MCP tool run was executed or claimed. Every measurement, pass/fail verdict, and defect trace in this report comes directly from tools that ran:

- **TypeScript & Production Bundler:** `npx tsc --noEmit` and `npm run build` (`tsc -b && vite build`), plus direct byte inspection of emitted files in `dist/assets/`.
- **Automated Black-Box QA Suite (`run_qa.mjs`):** Executed against a freshly built `vite preview --port 4173 --strictPort` server (`2026-12-05T05:47:32.288Z` to `2026-12-05T05:48:58.856Z`, Playwright `1.65.2`, headless Chromium `159.0.8154.6`), with machine-readable output saved to `qa_report.json` (`15/15` checks passed).
- **Static Source Hygiene Scans:** Line-by-line inspection across `36` files (`src/**/*.{ts,tsx,css}` and `index.html`) plus `package.json`.
- **Visual Screenshot Inspection:** Captured PNGs at `390px`, `768px`, and `1440px` across `/`, `/app`, `/app/chat`, `/app/advocates`, and `/login`.
- **Framer MCP Inspection:** Live node, layout, breakpoint, link, and `publishing.status()` checks on project `p5l5HyRzxJpCSa0iZlPr` (branch `dusky-shore`, node `augiA20Il`).

---

## 2. Deliverable 15 — QA & Accessibility Report

### 2.1 Build, Typecheck & Bundle Split

During the `r2` verification run (`2026-12-05T01:07:08.105Z`, `8/15` passed), `tsc` and `vite build` exited `0`, but the production preview crashed at runtime across all 30 viewport cells with:

```text
Cannot read properties of null (reading 'useState')
```

Inspecting `dist/assets/` revealed why: `vite.config.ts` split `framer-motion`, `lucide-react`, and `react-router-dom` into manual vendor chunks without pinning `react` or `react-dom`. Rollup emitted two separate `react.production.js` copies inside `vendor-router-BXuka2tw.js` (`60.25 kB`) while leaving `react-dom/client` in `index-Y4LgYpnn.js` (`403.64 kB`), splitting the React hooks dispatcher across chunks.

**Fix Applied (`vite.config.ts`):** Added an explicit `vendor-react` chunk matching `node_modules/(?:react|react-dom|scheduler)/`.

**Final `r3` Build & Hygiene Results (`2026-12-05T05:48:58.856Z`):**
- `npx tsc --noEmit`: Exited `0` with zero TypeScript errors.
- `npm run build`: Exited `0` in `6.07s`.
- Initial cold preview invocation (`task-5`) timed out waiting on `localhost:4173` within `20000ms`; an immediate re-run on the unmodified build (`task-21`) booted `vite preview` cleanly and passed `15/15` checks.
- **Icon & Dependency Hygiene:** `@phosphor-icons/react` is absent from `package.json` and returns `0` hits across `36` scanned source files. Icons are standardized on `lucide-react`.

#### Production Chunk Sizes (all `<= 500 kB` target)

| Chunk File | Disk Size (`kB`) | Vite Report (`kB`) | Gzip (`kB`) |
| :--- | ---: | ---: | ---: |
| `vendor-react-BuNarbd1.js` | `218.4` | `223.66` | `69.42` |
| `index-CMWGJy9K.js` | `188.1` | `192.58` | `59.70` |
| `vendor-motion-CRYB0nW7.js` | `141.8` | `145.18` | `48.39` |
| `vendor-router-BuAG0sPw.js` | `38.2` | `39.07` | `14.14` |
| `ChatPage-DmO4mW50.js` | `30.2` | `30.92` | `8.33` |
| `AdvocatesPage-BXFo5Zyp.js` | `17.8` | — | — |
| `vendor-icons-BdoT4k-M.js` | `16.3` | — | — |
| `VoiceAgentModal-BLsenWow.js` | `14.8` | — | — |
| `AuthPage-Cmojf56o.js` | `14.5` | — | — |
| `AppShell-CxFs7KYK.js` | `13.4` | — | — |
| `AskPage-CB3Uo97B.js` | `13.0` | — | — |
| `OnboardingPage-K95cRcOi.js` | `8.5` | — | — |
| `ProfileSetupPage-3_gpeA7b.js` | `5.5` | — | — |
| `AmbientBackdrop-Bq8iO8tu.js` | `0.2` | — | — |

### 2.2 Responsive Matrix (`6` Widths x `5` Routes = `30` Combinations)

Every combination across `360px`, `390px`, `768px`, `1024px`, `1440px`, and `1728px` on `/`, `/app`, `/app/chat`, `/app/advocates`, and `/login` passed in fresh guest browser contexts:

- **Zero Horizontal Overflow:** `document.documentElement.scrollWidth <= window.innerWidth` across all 30 cells.
- **Single `<h1>` & Heading Order:** Every route renders exactly `1` visible `<h1>` with no skipped heading levels (`h1 -> h2 -> h3`). This resolved the `r1` Gate 1 failure where `/app/chat` rendered `0` `<h1>` elements (now fixed in `src/pages/ChatPage.tsx`).
- **Mobile Snapshot Visibility (`<= 768px`):** `#demo .window-snapshot-col` remains visible (`display: flex`) and stacks beneath the chat column at `360px`, `390px`, and `768px`.
- **Mobile Nav Drawer (`<= 768px`):** `#landing-mobile-drawer` opens/closes via the toggle button (`aria-expanded` transitions `false` <-> `true`) and closes cleanly on `Escape`.
- **Mobile Tap Targets (`360px` and `390px`):** Resolved `r1` failures where `.brand-mark`, `.demo-lang-toggle` (`EN`), `.demo-trace-disclosure`, `.demo-citations-row button`, `.hero-submit-btn`, and follow-up/workspace chips measured under `44px`. All audited interactive targets on `/` at `360px`/`390px` now measure `>= 44px`.
- **Composer Language Button (`390px` on `/app`):** The `English` selector renders on a single line (`lineCount: 1`, `height <= 48px`) without wrapping its chevron onto a second line.
- **Route Aliases & Onboarding:** `/ask` -> `/app`, `/chat` -> `/app/chat`, `/advocates` -> `/app/advocates` resolve without 404 or `/login` redirects; `/onboarding` renders `1` visible `<h1>`.
- **Runtime Errors:** `0` uncaught `pageerror` exceptions and `0` app `console.error` logs across all 30 checks.

### 2.3 Five Simulated Visitor Journeys

Because `better-design` is not installed, the five visitor personas requested in `ORIGINAL_REQUEST.md` were simulated through scripted Chromium journeys against the production preview build:

1. **Visitor in a hurry**
   - *Goal:* Understand what Vakeelapp does within seconds and ask a question immediately.
   - *Verified Path:* Lands on `/`, clicks Hero `"Ask Vakeel AI"` (`/app`) in a fresh guest context with zero `/login` redirect, enters `"My employer has withheld 2 months of salary after resignation in Bengaluru."`, presses Enter, and lands in `/app/chat/:caseId` with a structured reply, statutory pills, and populated `Case File`.
2. **Skeptical visitor**
   - *Goal:* Verify whether Astra actually works, how sources are checked, and where AI boundaries sit.
   - *Verified Path:* Inspects `#demo` honest status pill (`Interactive sample preview` -> `Live Astra AI` or `Offline preview`), toggles EN/हिंदी/Hinglish, expands `#demo-trace-panel` (`Reviewed Indian statutory context`), submits a custom Pune rent-deposit prompt, and verifies under aborted `/api` network conditions that `.demo-offline-note` appears and `"Offline preview"` attribution persists after `"Continue in full workspace"`. Also inspects `#capabilities` (`Live` vs `Roadmap` badges), `#trust` (information vs advice + urgent counsel callout), and `#faqs` (pre-expanded item #1).
3. **Mobile user on a small screen (`360px` / `390px`)**
   - *Goal:* Read demo metadata, navigate sections, and tap controls cleanly on a narrow viewport.
   - *Verified Path:* Opens `#landing-mobile-drawer`, checks `aria-expanded` state and `Escape` dismissal, verifies `.window-snapshot-col` stacks legibly below `#demo`, checks all nav/demo/scenario/FAQ buttons meet `>= 44px` dimensions at `360px` and `390px`, and confirms `/app` keeps the language pill on one line (`app_390px.png`).
4. **Literal first-time user**
   - *Goal:* Browse everyday Indian legal topics without jargon, understand preparation readiness, and inspect advocates transparently.
   - *Verified Path:* Clicks through `#everyday` (6 scenarios; tests 5th scenario Consumer Disputes -> `.scenario-detail-panel` updates with Consumer Protection Act, 2019 / e-Daakhil details -> clicks `"Ask Astra about this"` into `/app/chat/:caseId`), verifies `"Brief readiness"` / `"Preparation checklist"` labels in `ChatPage` (no `"Case strength"` or `"Clarity score"`), and walks `/app/advocates` (`6` cards, canonical filters, profile modal, and explicit consent modal with `BRIEF SUMMARY INCLUDED` + disabled submit until consent checkbox is checked, persisting to `localStorage`).
5. **Edge / error-boundary explorer**
   - *Goal:* Try to lose data, trap keyboard modals, or trigger fake login/upload paths.
   - *Verified Path:* Confirms `ErrorBoundary` (`getDerivedStateFromError`) wraps `<Routes>` in `src/App.tsx`; verifies `AppShell` sidebar delete requires two-step inline confirmation (single click opens `Delete` / `Cancel`, `Cancel` preserves the case row, second `Delete` removes it); verifies `Escape` closes `CommandPalette` (`[cmdk-dialog]`), `VoiceAgentModal`, `AdvocatesPage` modals, and `#landing-mobile-drawer`; verifies `/app` displays the `.txt/.md/.csv` vs binary PDF/image OCR scope note; and verifies `/login` offers honest Demo/Guest paths with zero active fake OAuth buttons.

### 2.4 Accessibility & Motion Audit

- **`SplitTextReveal` Whitespace Fix (`src/components/open-source/SplitTextReveal.tsx`):** `r1` Gate 1 caught that spacing word spans with `marginRight: '0.26em'` merged DOM `innerText` into `"Legalclarity. Beforethecourtroom."`. The component now renders literal `' '` whitespace nodes between word spans (`{idx < words.length - 1 ? ' ' : ''}`), verified by Suite 2 confirming `document.querySelector('h1').innerText` reads `"Legal clarity."` and `"Before the courtroom."`.
- **`prefers-reduced-motion: reduce` (Suite 6):** Under emulated reduced motion at `1440px`, Hero `<h1>` renders at `opacity: 1` immediately, `ScrollProgressLine` (`src/components/open-source/ScrollProgressLine.tsx:16`) and `BorderBeam` (`src/components/open-source/BorderBeam.tsx:22`) both return `null` when `useReducedMotion()` is true (no DOM node rendered), `.vakeel-marquee-track` (`src/components/open-source/Marquee.tsx:28`, `src/styles/global.css:506-510`) disables animation via `animation: none;` under `@media (prefers-reduced-motion: reduce)`, and `src/styles/landing.css:1191-1199` disables accordion, chevron, hamburger, button circle, and arrow-link transitions.
- **FAQ Panel Assistive-Tech Visibility (`src/styles/landing.css:1057-1059`):** Collapsed FAQ panels enforce `.faq-panel[hidden] { display: none; }` so closed panel contents remain hidden from screen readers and keyboard focus.
- **`Escape` Dismissal & Focus Return:** `#landing-mobile-drawer` closes on `Escape` and returns focus to `mobileToggleRef.current`. `CommandPalette`, `VoiceAgentModal`, and `AdvocatesPage` dialogs (`role="dialog"`) dismiss cleanly on `Escape`.
- **Contrast Verification:**
  - *Measured in Chromium (Suite 2):* `#everyday .scenario-detail-panel` dark-card surface verified at background relative luminance `<= 0.15` with `<h3>` title contrast `>= 4.5:1`.
  - *Token-Level CSS Contrast (`src/styles/global.css`):* `--muted` (`#b8b5ab`) on `--bg` (`#070706`) `>= 9.2:1`; `--muted-dim` (`#97948b`) `>= 6.2:1` on `--bg` and `>= 5.5:1` on `--surface-card`; `--lime-ink` (`#0a0a08`) on `--lime` (`#d7f36a`) `>= 15.8:1`; `--paper-muted` (`#555249`) `>= 6.4:1` on `--paper` (`#f4f1e8`) and `>= 5.7:1` on `--paper-stone` (`#eae5d7`).

### 2.5 BCI Rule 36 & Product Honesty Audit

- **Zero Banned Strings (`0` hits in `src/` and rendered DOM):** `"320 cases"`, `"fictional sample"`, `"first 15 minutes are free"`, `"/ 15 min"`, `"94% fit"`, `"94% match"`, `"Top Rated"`, `"Featured Match"`, `"ChatGPT or Gemini"`, `"Verified lawyers"`, `"verified advocate"`, `"Verified Counsel"`, and `"verified local advocates"`.
- **Zero Commercial Match Scoring:** `0` active usages of `matchPercent` outside the deprecated optional TypeScript type field.
- **Consistent Fee & Sample Labeling:** All `3` preview cards on `#find-a-lawyer` and all `6` cards on `/app/advocates` share `ADVOCATES_LIST`, render `"Sample Profile"`, and use standardized `"₹X / 30 min consult"` pricing.
- **Explicit Consent Before Sharing:** Requesting a sample consultation opens a consent dialog showing `BRIEF SUMMARY INCLUDED`, keeping phone/email private until the user checks the consent box (`disabled` until checked), and persists entries in `localStorage` (`vakeel_sample_consult_requests_v1`).
- **File Upload & AI Readiness Honesty:** `AskPage` and `ChatPage` state that `.txt`, `.md`, and `.csv` files are read in full while binary PDFs/images attach metadata only (OCR on roadmap). Readiness labels read `"Brief readiness"` and `"Preparation checklist"` instead of `"Case strength"` or win odds.
- **Destructive Action & Crash Protection:** `AppShell` uses two-step inline confirmation for case deletion, and `ErrorBoundary` wraps `<Routes>` in `src/App.tsx`.

### 2.6 Framer Sync Verification (`p5l5HyRzxJpCSa0iZlPr`)

Verified on Framer branch `dusky-shore` (`gakjr5l9c`, `https://framer.com/projects/Vakeelapp--p5l5HyRzxJpCSa0iZlPr-3Cz0K?branch=gakjr5l9c&node=augiA20Il`):

- **Breakpoints:** Layout `IjvpzCWwr` verified across `1200px` Desktop, `810px` Tablet, and `390px` Phone.
- **Single Footer:** Layout Footer `fAB63VAM8` retained; duplicate page-level Footer `Kq48D4642` removed.
- **Phone Navigation & Footer Spacing:** Wrapped Phone navigation (`kEioV0tCcQcvPO1NKv`) displays all 5 links cleanly; wrapped Phone footer links maintain a `14px` gap.
- **CTA & Anchor Consistency:** Primary CTA points to `/app` across Desktop, Tablet, and Phone (`I0dlIjE3E`, `RnTF4tJP0I0dlIjE3E`, `kEioV0tCcI0dlIjE3E`), and smooth-scroll links use normalized `/#<elementId>` anchors across all breakpoints.
- **BCI Rule 36 Alignment:** Advocate preview cards read `"Sample profile"` and `"₹1,500 / 30 min consult"`, with zero `"320 cases*"` or `"94% fit"` claims.
- **Publishing Status:** `publishing.status()` reports `ready` with `0` errors; updates remain staged on branch `dusky-shore` without overwriting production `main`.

---

## 3. Deliverable 16 — Before-and-After Comparison

| Surface / Area | Baseline (`r0`) | Transformed (`r3`) |
| :--- | :--- | :--- |
| **Navigation** | Floating pill (`max-width: 860px`) with 4 links (`Platform`, `Everyday law`, `Advocates`, `FAQs`). Guests clicking `Ask Vakeel` were sent to `/login?next=/app`. | Floating pill (`max-width: 1020px`) with 6 anchor links (`Demo`, `How it works`, `Scenarios`, `Advocates`, `Trust`, `FAQs`), `⌘K` search, `Log in`, guest-first `"Ask Vakeel AI"` (`/app`), and `#landing-mobile-drawer` with `Escape` focus return and `>=44px` mobile targets. |
| **Hero** | `"Ask a question"` (`/login` gate) + `"Explore verified counsel"` (`/app/advocates`). `SplitTextReveal` merged DOM words without spaces. | `"Ask Vakeel AI"` (direct `/app` entry) + `"See how it works"` (`#demo`). Literal whitespace nodes in `SplitTextReveal` and instant `opacity: 1` under `prefers-reduced-motion`. |
| **Product Demo (`#demo`)** | Static 3-tab `#platform` preview; submitting routed guests to `/login`. `.window-snapshot-col` was `display: none` below `960px`. | Live interactive `#demo` calling `streamVakeelAI` with offline fallback, EN/हिंदी/Hinglish toggle, honest status pill, collapsible `#demo-trace-panel`, statutory chips, `"Continue in full workspace"` handoff preserving offline attribution, and stacked `.window-snapshot-col` visible on mobile/tablet. |
| **How It Works (`#how-it-works`)** | Absent on React landing page (only a short 3-step note nested inside `AskPage.tsx`). | Dedicated 4-step dark editorial grid (`01 Ask -> 02 Understand -> 03 Organise -> 04 Take action`). |
| **Everyday Scenarios (`#everyday`)** | 4 hairline rows; clicking launched directly into `/login` with no inline preview. Missing Consumer and Property domains. | 6 interactive scenario rows (Traffic & e-Challans, Rent & Deposits, Unpaid Salary, Notices & Letters, Consumer Disputes, Property & RERA) paired with a live `.scenario-detail-panel` (statutes, records checklist, forum, limitation) and guest launch to `/app/chat/:caseId`. |
| **Astra Capabilities (`#capabilities`)** | Dual pillars only (`Speak with Astra Voice`, `Walk in with a brief`); no distinction between live and planned features. | Dual textured pillars (`Astra Voice` + `Draft Canvas & Briefs`) plus a 7-row capability matrix explicitly labeled `Live` vs `Roadmap` (including `.txt/.md/.csv` upload scope vs PDF/image OCR). |
| **Advocate Discovery (`#find-a-lawyer` & `/app/advocates`)** | Split data (`LandingPage` Chennai/Bengaluru/Delhi vs `AdvocatesPage` 3 Mumbai property profiles); contradictory fees (`"first 15 minutes are free"` vs `₹1,500 / 15 min`); `"94% fit"`, `"FEATURED MATCH"`, `"Verified Counsel"`, `"320 cases*"`. | Unified 6-profile `ADVOCATES_LIST` across both surfaces; `Sample Profile` badges; standardized `₹X / 30 min consult`; 6 practice-area filters defaulting to `All`; zero star ratings or match percentages; explicit consent modal (`BRIEF SUMMARY INCLUDED` + checkbox) persisting to `localStorage`. |
| **Trust & Privacy (`#trust`)** | Absent on React landing page. | 4 high-contrast paper cards (Information vs Advice, How Sources Work, Local Storage & HTTPS Data Handling, Explicit Consent) plus an urgent-help callout for arrest, FIR, summons, and expiring deadlines. |
| **FAQs (`#faqs`)** | Contradictory prototype copy claiming `"This page is a product preview. It does not offer live chat..."` and referencing `"number of cases"`. | 6 practical FAQs aligned to actual code behavior (first item open by default), semantic `hidden` panel protection, and `"Ask Astra directly"` fallback link. |
| **Final CTA (`#get-started`)** | `"A dispute on your mind?"` -> `/login` gate. | `"Start with your question. Understand your next step."` -> `"Ask Vakeel AI"` (`/app`) and `"Browse sample advocates"` (`/app/advocates`). |
| **Footer** | Flat single-row strip of 6 links without trust anchors. | Structured 3-column dark footer (`Product`, `Discovery & Account`, `Trust & Support`) with `BrandMark`, `⌘K` trigger, and Indian-law information disclaimer bar. |
| **Workspace (`/app`, `/app/chat`)** | Protected behind `<RequireAuth>`; `/app/chat` lacked an `<h1>`; sidebar trash icon deleted threads on single click; readiness labeled `"Case strength"`/`"Clarity score"`; no `ErrorBoundary`; `390px` language button wrapped chevron. | Immediate guest entry + `/ask` & `/chat` aliases; single `<h1>` in `ChatPage.tsx`; two-step inline delete confirmation in `AppShell`; `"Brief readiness"` & `"Preparation checklist"`; honest `.txt/.md/.csv` vs PDF OCR note; `ErrorBoundary` wrapping `<Routes>`; single-line mobile language pill. |
| **Auth (`/login`)** | Google and Apple buttons silently triggered `handleDemoQuickLogin()` as Rahul A. without disclosure. | Honest Demo account card and `"Continue as guest"` path with clear preview/local-storage labeling and zero misleading active OAuth triggers. |
| **Design Tokens & Icons** | Mixed `@phosphor-icons/react` and `lucide-react`; 26 hardcoded lime `rgba()` literals; `24` inline font sizes in UI review; single-bundle React duplication crash in `r2`. | Standardized on `lucide-react` (`@phosphor-icons/react` removed from `package.json`); centralized color/lime-alpha/radius tokens in `global.css`; `vendor-react` Rollup split preventing duplicate React instances. |
| **Framer (`p5l5HyRzxJpCSa0iZlPr`)** | Duplicate Footer (`fAB63VAM8` + `Kq48D4642`); hidden links with no mobile menu at `390px`; unspaced footer links; `"320 cases*"` / `"Illustrative profile"` mismatches. | Single Footer `fAB63VAM8`; wrapped Phone nav (`kEioV0tCcQcvPO1NKv`) with all 5 links; `14px` wrapped Phone footer gap; consistent `/app` CTAs and `/#<elementId>` anchors; `"Sample profile"` + `"₹1,500 / 30 min consult"`; `publishing.status()` `ready` (`dusky-shore`). |

---

## 4. Evidence-Backed Decision Log

| ID | What Changed | Why It Changed | Supporting Research / QA Evidence |
| :--- | :--- | :--- | :--- |
| **D1** | Removed `<RequireAuth>` from `/app`, `/app/chat`, `/app/chat/:caseId`; added `/ask`, `/chat`, `/advocates` aliases. | Guests could not test Astra before creating an account, blocking time-to-value. | `docs/02-audit-and-strategy.md` (P0 #1); Mobbin Claude (`0b72f658`) & Navattic (`b4b404cd`) in `docs/01-research-and-competitors.md`. |
| **D2** | Converted `#demo` into an interactive Astra window calling `streamVakeelAI` + offline fallback, added EN/हिंदी/Hinglish toggle, and kept `.window-snapshot-col` visible below `960px`. | Static preview redirected to `/login` and hid structured case metadata on mobile/tablet. | `docs/02-audit-and-strategy.md` (P1 #1); Mobbin Navattic (`b4b404cd`), Perplexity (`4bb8f8e1`, `005b936c`), Spellbook (`cd80ca53`). |
| **D3** | Updated Hero CTAs to `"Ask Vakeel AI"` (`/app`) and `"See how it works"` (`#demo`). | Primary journey must start with the user's legal problem, not a lawyer directory. | `docs/02-audit-and-strategy.md` (P1 #2); Mobbin Linear (`b7c17da1`) & Framer (`34f26fbd`). |
| **D4** | Added `#how-it-works`, expanded `#everyday` to 6 scenarios with inline preview, added `#capabilities` (`Live` vs `Roadmap`), and added `#trust`. | Visitors lacked an end-to-end mental model, Consumer/Property coverage, feature honesty, and urgent-counsel boundaries. | `docs/02-audit-and-strategy.md` (P1 #3); Mobbin Deel (`f6fae28c`), Spellbook (`cd80ca53`), Copilot (`27a26bef`). |
| **D5** | Unified 6 `AdvocateProfile` records across `LandingPage` & `AdvocatesPage`, standardized `₹X / 30 min consult`, removed `"94% fit"` / `"FEATURED MATCH"` / `"first 15 min free"` / `"320 cases*"`, and added explicit consent modal. | Eliminates contradictory fee/profile claims and complies with Bar Council of India Rule 36 / *P.N. Vignesh* neutrality. | `docs/01-research-and-competitors.md` (Section 4); `docs/02-audit-and-strategy.md` (P0 #2, P1 #4); Mobbin Preply (`2bc08d44`), Stripe (`fae6f743`). |
| **D6** | Rewrote `LANDING_FAQS`, replaced silent OAuth triggers on `/login` with honest Guest/Demo flows, renamed `"Clarity score"` to `"Brief readiness"`, and documented `.txt/.md/.csv` vs PDF OCR limits. | Eliminates misleading product claims and aligns every copy line with implemented code behavior. | `docs/02-audit-and-strategy.md` (P0 #2, P2 #3–4); Mobbin ElevenLabs (`1ff9832d`), Navan (`e7ba22e1`). |
| **D7** | Standardized icons on `lucide-react`, centralized `global.css` tokens, added `ErrorBoundary` in `App.tsx`, and added two-step delete confirmation in `AppShell.tsx`. | Fixes UI Review top priorities (crash recovery, destructive-click safety, token drift, mixed icon geometry). | `docs/01-UI-REVIEW.md` (Pillars 3, 5, 6); `docs/02-audit-and-strategy.md` (P1 #5, P2 #1). |
| **D8** | Fixed `SplitTextReveal` literal space nodes, added `<h1>` to `ChatPage.tsx`, enforced `>=44px` mobile tap targets in `landing.css`, and added `white-space: nowrap` to `AskPage` language toggle. | Directly resolved all 3 functional/accessibility failures reproduced in `r1` Gate 1 (`12/14` -> `15/15`). | `r1/GATE_RESULT.md` (Failures 1–3 & visual notes); `r3/GATE_RESULT.md` (`15/15` PASS). |
| **D9** | Pinned `'vendor-react': ['react', 'react-dom', 'scheduler']` in `vite.config.ts` `manualChunks`. | Prevented Rollup from duplicating React across chunks and crashing at startup (`useState` null dispatcher). | `r2/GATE_RESULT.md` (`8/15` FAIL root cause); `r3/GATE_RESULT.md` (`15/15` PASS). |
| **D10** | Removed duplicate Footer `Kq48D4642`, wrapped Phone nav (`kEioV0tCcQcvPO1NKv`), added `14px` footer link gap, normalized `/#<id>` anchors and `/app` CTAs on Framer branch `dusky-shore`. | Resolved Framer layout duplication, `390px` navigation truncation, and anchor/compliance drift without touching production `main`. | Framer MCP inspection (`p5l5HyRzxJpCSa0iZlPr`, branch `dusky-shore`, `publishing.status()` `ready`). |
