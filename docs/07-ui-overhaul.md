# 07 - UI Overhaul Brief

**Plan item:** 22 (Section 6 action list) and Section 3.3 "Design-language pass"
**Deliverable:** this file, `docs/07-ui-overhaul.md`
**Consumed by:** plan items 13, 16, 17, 18, 19, 20, 21
**Live competitor capture:** 2026-12-11, via the installed `browser-use` MCP
**Captures stored in:** `docs/ui-research/`

---

## 0. How to use this document

This is the design-language brief the UI work is executed against. It is specific to this
repository: every recommendation is expressed in tokens that already exist in
`src/styles/tokens.css`, and every constraint is traceable to a file and line in this repo.

Reading order for an implementer:

1. Section 1 - what is already accepted and must not regress.
2. Section 2 - what the quality bar looks like outside this repo.
3. Section 3 - the work list. Each row names the plan item that owns it.
4. Sections 4 and 5 - the numeric rules. Use the tokens; do not invent values.
5. Section 6 - things that fail the gates if you get them wrong.
6. Section 7 - what is still unknown. Do not silently resolve an open question.

This document describes UI. It does not authorise edits to `src/**`. It is the input to
plan items 13 and 16-21, not a substitute for them.

---
## 1. Baseline of record

### 1.1 `cook/stills/r09/` - the accepted visual baseline

Seven stills, all inspected for this brief:

| File | Surface |
|---|---|
| `S01.png` | Landing hero, desktop 1440x900 |
| `S01-mobile.png` | Landing hero, portrait 768x1688 |
| `S02.png` | Paper band, interactive product demo |
| `S03.png` | Workspace, populated thread, right rail open |
| `S04.png` | Workspace empty state, mode menu open |
| `S05.png` | Workspace empty state, starter chips |
| `S05-modal.png` | Consent dialog over the advocate directory |

What the baseline establishes, and what the overhaul must preserve:

**The alternating band language works and is the product signature.** `S01` is a near-black
photographic chamber - dim law-library interior, warm lamp, tied document stack, pen.
`S02` inverts to daylight editorial paper (`--paper #f4f1e8`) with a dot-pattern field and
a dark app card sitting on it. The contrast between the two is the strongest visual idea in
the product. Do not flatten it, do not add a third band colour, and do not let the paper
band drift toward grey.

**The type pairing is correct.** Display and section headings are `Instrument Serif` at
weight 400 with an italic lime second line (`Legal clarity.` / `Before the courtroom.`;
`See how Astra structures` / `your legal problem.`). Body, UI chrome, and labels are
`Plus Jakarta Sans`. Eyebrows, timestamps, category strips, badges, and the
`REFERENCED LAWS` label are `JetBrains Mono`, uppercase, widely tracked. This three-way
split is deliberate and reads as legal-editorial rather than SaaS. Keep it.

**The thread anatomy is right.** `S03` shows the intended message hierarchy: serif case
title and hairline at the top, mono timestamp, right-aligned user bubble on
`--surface-hover` with an `18px 18px 4px 18px` radius, assistant row with a 28 px orb
avatar plus a name label, body copy, citation chips, a quiet action row (Copy / Listen /
Regenerate), then follow-up suggestion pills. This is a good chat layout. The overhaul adds
motion and a citations rail to it; it does not redesign it.

**The right rail is a real differentiator.** The `CASE FILE` rail in `S03` - matter card,
readiness score with a lime progress bar, checklist, Limitation / Next step / Forum rows,
documents list with file sizes, and a counsel block - is what makes this a legal workspace
rather than a chat app. Preserve its density and its hairline rhythm.

**The composer is the right shape.** A rounded card with the textarea on top and a control
row beneath (`+`, `Voice`, mode menu, send circle). `S05` adds four starter chips under it.
This matches every reference in section 2. Keep the shape; raise the craft.

**The consent dialog is compliant and clear.** `S05-modal.png` shows the `CONSENT CHECK`
chip, the `Rs 1,500 / 30 min consult` price line, an inset summary card, an explicit lock
line stating that phone and email stay hidden until confirmation, a checkbox, and a lime
confirm action. This is the BCI Rule 36 pattern. Any marketplace work must reproduce it.
### 1.2 `cook/refs/R01.jpg` - `R05.jpg` - the reference board

Five curated screens, all inspected:

| Ref | Product | What it contributes |
|---|---|---|
| `R01` | Harvey | Dark photographic hero, serif headline, one primary CTA, customer logo strip |
| `R02` | Harvey | Daylight paper band, oversized serif display, product screenshot in a card on textured paper |
| `R03` | Dropbox Dash | Chat thread with sidebar, assistant bullets, quiet action row, centred composer with mic |
| `R04` | Claude | Centred serif greeting, composer card with attachment preview, model menu with per-option descriptions |
| `R05` | Langdock | Centred greeting, composer with `@` context affordance, two rows of suggestion chips |

`R01` and `R02` are the direct ancestors of `S01` and `S02`. The landing already does what
they do. The gap is execution polish, not concept.

`R04` and `R05` are the ancestors of `S04` and `S05`, and they are where the current empty
state falls short: both give the mode selector a per-option description line and a
right-aligned tag, and `R05` gives the suggestion chips two rows and a clear hierarchy.
`S04` does have descriptions and tags - but see 1.4, because the mode set shown there no
longer exists in the code.

`docs/01-research-and-competitors.md` holds the wider board: section 1 is the Mobbin
Availability Audit and public fallbacks, section 2 is a 30-screen verified board split into
A (AI assistants - entry points, citations, thinking states, voice, empty states, mobile),
B (legal tech, document upload, document editors, expert discovery), and C (premium SaaS
sites - hero, demos, pricing, FAQ accordions, footers). Section 4 is the BCI Rule 36
constraint set. Use it for depth; use `R01`-`R05` for the short list.

### 1.3 What must not regress

A change is a regression if it breaks any of the following, regardless of how it looks:

- **The band alternation.** Hero dark, demo paper, workspace dark. No new band colours.
- **The type pairing.** Serif display, sans UI, mono metadata. No fourth face.
- **The lime budget.** Lime is the accent for exactly three jobs: the primary CTA, the
  italic display emphasis, and the active or selected state. `S01`-`S05` never use lime as a
  large fill, a background, or a decoration. A fourth job dilutes it.
- **The thread anatomy in `S03`.** Title, timestamp, user bubble, assistant row, chips,
  action row, follow-ups - in that order.
- **The right-rail density.** Do not add padding to the rail to make it breathable. Its
  value is that it is dense.
- **The consent-dialog structure in `S05-modal.png`.** Chip, title, price line, inset
  summary, lock line, checkbox, actions.
- **The focus ring.** 2 px `--lime` outline on `:focus-visible`, defined at
  `src/styles/base.css:38-45`. Every new interactive element inherits it by default.
- **The reduced-motion contract.** Seven `@media (prefers-reduced-motion: reduce)` blocks
  exist today - `src/styles/primitives.css:93,292,352,617`, `src/styles/app.css:855,887`,
  and `src/styles/landing.css:1206`. Every new animation adds its own.
### 1.4 Baseline drift - read this before diffing against r09

`cook/stills/r09/` is the accepted visual baseline, but it is **stale in three specific
ways**. A diff against it will show changes that are required, not regressions. Do not
revert them.

| Drift | r09 shows | Code today | Authority |
|---|---|---|---|
| Language set | Three languages in the hero eyebrow, the demo language toggle, the empty-state subtitle, and the mobile hero | Two languages only | `src/lib/i18n.ts:1` - `LanguageMode = 'English' \| 'Tamil'` |
| Assistant identity | Four modes named `Astra`, `Astra Quick`, `Astra Summary`, `Astra Draft`, tagged `Standard` / `Fast` / `Brief` / `Detailed` | Three modes named `Wakil Pro mode`, `Wakil normal`, `Wakil`, badged `Pro` / `Normal` / `Quick` | `src/lib/chatApi.ts:9-55`; Tamil label at `chatApi.ts:79` |
| Mode descriptions | "Balanced Indian law & bilingual guidance", "Rapid answers for everyday disputes", "3-bullet statutory overview & checklist", "Structured case brief & notice drafting" | "Detailed case briefs, notices and document drafting", "Balanced Indian law guidance with statutory references", "Short, quick answers for everyday questions" | `src/lib/chatApi.ts:33-55` |

Consequences:

- **`S04.png` is not a usable reference for the mode menu.** The menu in the code is a
  three-row menu with a `badge` on the right, not the four-row menu in the still. Item 20
  must design against `WAKIL_MODES` as it exists, using `S04` only for the popover geometry,
  surface, and row rhythm.
- **Any visual-regression run against r09 will fail on copy.** Record the expected diffs in
  the capture script allowlist rather than treating them as failures.
- `docs/01-research-and-competitors.md` is stale on the same point - its section 5 heading
  still reads "Vakeelapp + Astra Wins". Update it alongside any rename work.

### 1.5 The styling substrate - a token system, not a blank slate

Plan item 9 (the CSS split) has already landed. `src/styles/global.css` no longer exists.
The stylesheet is now:

| File | Bytes | Owns |
|---|---|---|
| `src/styles/tokens.css` | 2,334 | The complete `:root` block - every colour, font, size, radius, easing, duration |
| `src/styles/base.css` | 1,146 | Reset, and the 2 px lime focus ring at lines 38-45 |
| `src/styles/primitives.css` | 12,751 | The ten open-source primitives, including four reduced-motion blocks |
| `src/styles/app.css` | 17,143 | Workspace: `.composer-box`, `.msg-enter`, `.streaming-skeleton`, `.streaming-caret`, `.msg-action-bar`, `.scroll-bottom-pill`, `.starter-pill`, `.progress-bar-track`, `.chip-lime`, `.popover-up` |
| `src/styles/landing.css` | 28,756 | `.floating-nav`, `.chambers-hero`, `.paper-section`, `.hero-preview-input`, `.advocate-card`, `.sample-badge` |

There are roughly 630 `var()` usages across the stylesheets, and a CSS framework was
explicitly rejected by the plan. Therefore:

- **Do not add a token.** If a value you need is missing, use the nearest existing token
  and record the gap in section 7. The one known gap is a spacing scale - see 7.2.
- **Do not add a raw hex or a raw `rgba()` inside a `.tsx` `style={{}}`.** Plan item 9
  extends `tests/static-hygiene.test.mjs` to forbid exactly this, with an allowlist for
  `Toast.tsx`, `ClickSpark.tsx`, and `AnimatedNumber`.
- **Known offenders to clean up inside items 13 and 21**, not as a separate task: the
  landing hero markup uses `rgba(244,241,232,0.075)` where `--line-subtle` exists,
  `rgba(215,243,106,0.12)` and `rgba(215,243,106,0.4)` where `--lime-a12` and `--lime-a45`
  exist, and passes a hard-coded `sparkColor="#D7F36A"` to `ClickSpark` where `--lime`
  exists. The chat send button's disabled fill is `rgba(244, 241, 232, 0.14)` where
  `--line` exists.
---

## 2. Competitor capture log

Method, per the plan: `browser-use` MCP, navigate, snapshot, screenshot, console check. All
five captures were taken on 2026-12-11 at a desktop viewport. Console results are recorded
honestly, including failures.

| # | Product | URL | Screenshot |
|---|---|---|---|
| 1 | Linear | `https://linear.app` | [`ui-research/linear-home.png`](ui-research/linear-home.png) |
| 2 | Perplexity | `https://www.perplexity.ai` | [`ui-research/perplexity-home.png`](ui-research/perplexity-home.png) |
| 3 | Sierra | `https://sierra.ai` | [`ui-research/sierra-home.png`](ui-research/sierra-home.png) |
| 4 | Dia | `https://www.diabrowser.com` | [`ui-research/dia-home.png`](ui-research/dia-home.png) |
| 5 | Arc | `https://arc.net` | [`ui-research/arc-home.png`](ui-research/arc-home.png) |

### 2.1 Linear - `https://linear.app`

- **Captured:** accessibility snapshot (224 nodes), viewport screenshot, console.
- **Console:** 0 errors, 11 warnings, all resource `preload` warnings. Clean.
- **Pattern worth stealing:** the hairline grid. Linear's marketing surface is almost
  entirely 1 px rules with content sitting in the cells - no cards, no shadows, no
  gradients. It reads as a technical drawing. This is the closest external match to the
  `S03` right rail, which already separates with `--line-subtle`.
- **Fit:** strong fit for the dark-chambers band. Weak fit for the paper band, where the
  `S02` dot-pattern field and the textured card do the work instead. Apply the discipline
  to the workspace chrome, not to the landing.
- **Concrete takeaway:** audit the workspace for any surface that uses a shadow or a fill
  where a `1px solid var(--line-subtle)` would do. Targets: the assistant row, the citation
  chips, and the message action bar.

### 2.2 Perplexity - `https://www.perplexity.ai`

- **Captured:** accessibility snapshot (60 nodes - the page is largely a client-rendered
  app shell), viewport screenshot, console.
- **Console:** 2 errors, both environmental rather than product defects - a `403` on a
  subresource, and `Provider's accounts list is empty`. Recorded as-is.
- **Pattern worth stealing:** the answer-first centre column. Perplexity puts the answer in
  a narrow measure and renders sources as a quiet numbered column of small type. A source
  is never a decorative card.
- **Fit:** strong fit, and directly relevant to plan item 18. The citations rail should be a
  list of small, numbered, mono-labelled rows - not a column of cards.
- **Concrete takeaway:** the item 18 rail uses `--text-xs` for the section label and
  `--text-sm` for the citation text, a `--line-subtle` divider per row, and `--lime-a08` only
  on the hovered or focused row. It must not introduce a second `role="log"`.

### 2.3 Sierra - `https://sierra.ai`

- **Captured:** accessibility snapshot (263 lines), viewport screenshot, console.
- **Console:** 0 messages.
- **Pattern worth stealing:** editorial restraint on a light surface. Sierra uses a very
  large serif display, generous leading, one idea per band, and almost no chrome. It is the
  best external match for the daylight-paper band in `S02`.
- **Fit:** strong fit for the paper band. `S02` is already close; the gap is that the demo
  card competes with the heading for attention.
- **Concrete takeaway:** item 21 should reduce the demo card's visual weight on the paper
  band - outer radius down to `--radius-card`, a `--paper-line` border instead of a shadow,
  and at least `--section-pad-y` of clear paper between the heading block and the card.
### 2.4 Dia - `https://www.diabrowser.com`

- **Captured:** accessibility snapshot (104 nodes), viewport screenshot, console.
- **Console:** 0 messages.
- **Why Dia:** Arc, named in the plan as part of the quality bar, is shutting down (see
  2.5). Dia is the successor product from the same team and carries the same design
  lineage, so it is the correct substitute rather than an arbitrary replacement.
- **Pattern worth stealing:** the composer as the only bright object. Dia's first viewport
  is a near-empty field with a single composer card and a short list of suggestions.
  Nothing else carries contrast.
- **Fit:** strong fit, and the direct reference for `S05`. The current empty state already
  does this, but the four starter chips carry the same weight as the composer.
- **Concrete takeaway:** items 20 and 21 should demote the starter chips one step -
  `--surface-chip` background, `--line-subtle` border, `--text-sm` label - so the composer
  card is the only element using `--surface-card` with a `--line-strong` border.

### 2.5 Arc - `https://arc.net` - capture gap

- **Captured:** viewport screenshot and console (0 messages). **No structural snapshot of a
  product interface was possible.**
- **Why:** `arc.net` now serves a farewell page. The product is shutting down on
  22 December 2026. The screenshot records that page, not a product UI.
- **Consequence:** the plan's named quality bar includes a product that no longer exists as
  a live reference. Dia (2.4) is substituted. This is recorded as a gap, not papered over.
- **Screenshot:** [`ui-research/arc-home.png`](ui-research/arc-home.png) - kept only as
  evidence of the gap.

### 2.6 Capture limitations

Stated plainly so no one over-reads section 2:

- **Mobbin MCP is not installed.** Only `browser-use`, `extension-market`, `genui`, and
  `ide-diagnostics` are present. No Mobbin capture was attempted and none should be
  fabricated. Installing it remains an optional user action and is not a blocker; the
  existing screen board in `docs/01-research-and-competitors.md` plus `cook/refs/R01`-`R05`
  substitute for it.
- **Marketing surfaces only.** Every capture is a public landing page. No authenticated
  product surface was captured, because none is reachable without credentials. The
  chat-thread, composer, and citations patterns in this brief therefore come from
  `R03`-`R05` and from the r09 baseline, not from live product captures.
- **Viewport screenshots only.** No full-page captures, no scroll states, no hover states,
  no reduced-motion states.
- **Single viewport.** Desktop only. No mobile capture of any competitor.
- **Snapshot text was not persisted.** `take_snapshot` returned the accessibility tree
  inline for four pages and wrote the fifth to a temp log outside the repository, so only
  the five PNGs exist on disk. The structural observations above were made from the
  in-session snapshots and are reproducible by re-running the capture.

---

## 3. Delta table

Each row: what is true today, what it should become, and the plan item that owns it.
"Current" is verified against the worktree at the time of writing.
### 3.1 Landing hero

| ID | Current | Target | Item |
|---|---|---|---|
| H-1 | Hero is a static photographic band with no depth layer | Additive vanilla-`three` point and line field in `--lime` over `--bg`, mounted as a sibling behind `AmbientBackdrop variant="hero"`, DPR clamped to 1.5, device-tiered, hard `null` under `navigator.webdriver`, static CSS gradient under reduced motion | 16 |
| H-2 | `LandingPage.tsx` ships in the entry chunk (`src/App.tsx:5-6` imports it eagerly); the file is ~2,056 lines with ~146 inline styles and zero `useMemo` | Hero and nav stay in the entry chunk; every below-the-fold section is `React.lazy` behind a shared skeleton | 21 |
| H-3 | `.floating-nav` is `position: fixed` with `backdrop-filter: blur(20px)`; six other `backdrop-filter` layers exist | Near-solid `--surface` on device tier 1 and below, blur retained only on tier 2 and above; all seven layers audited and degraded | 21 |
| H-4 | Raw `rgba()` literals and a hard-coded `#D7F36A` `sparkColor` in the hero markup | Token references only: `--line-subtle`, `--lime-a12`, `--lime-a45`, `--lime` | 9, 21 |
| H-5 | `Marquee` runs a 34 s infinite transform, `BorderBeam` an ungated infinite rotation, `LiveStatusDot` an ungated pulse | Every infinite animation gated behind `IntersectionObserver` or `whileInView`, and stopped on `document.hidden` | 13 |
| H-6 | `LivePromptHint` is already off React state: one RAF loop writes `textContent` with `TICK_MS = 34`. It is still a perpetual animation with no in-view or tab-visibility gate | Gate it the way `LiveStatusDot` in the same file already does (`IntersectionObserver` plus `visibilitychange`), and raise the tick interval so the hero is not repainting at roughly 29 Hz while the user reads | 13 |
| H-7 | `S01-mobile.png` loses the photograph almost entirely: the lamp is clipped at the left edge and the document stack is barely legible | A portrait-specific crop or `object-position` so the lamp and the document stack both survive at 768 px and below | 21 |
| H-8 | The hero copy block sits over the darkest third of the photograph, which works, but there is no scrim token | Keep the existing gradient scrim. If more separation is needed, use `--bg-elevated` at partial opacity rather than a new colour | 21 |
### 3.2 App shell

| ID | Current | Target | Item |
|---|---|---|---|
| A-1 | `AppShell.tsx` is ~860 lines and owns chrome, rail, and drawer behaviour in one file | Shell split into feature modules under `src/features`, no file over ~300 lines | 15 |
| A-2 | `AmbientBackdrop` already cross-fades on opacity with two stacked layers, so the state swap is composited. The duration and curve are literals (`opacity 280ms ease`), not tokens | No change. This is the target state. The literal timing is a recorded exception because the file is frozen (6.3) | 13 (landed) |
| A-3 | `SpotlightCard` already caches its rect in a ref, re-measures from `ResizeObserver`, scroll and resize, and commits the pointer position to `useMotionValue` at most once per frame | No change to the measurement path. The remaining delta is the raw `rgba(215, 243, 106, 0.085)` inside `useMotionTemplate`, which should read the `--lime-a08` token from a CSS custom property on the wrapper | 13 (landed), 9 |
| A-4 | Font self-hosting has landed. `src/styles/fonts.css` declares 13 `@font-face` blocks with `font-display: swap` and per-subset `unicode-range`, is imported first at `src/main.tsx:1`, and the render-blocking remote font stylesheet is gone from `index.html`. A metric-matched fallback face now occupies the second slot of `--font-sans` with `size-adjust: 104.98%`, `ascent-override: 98.88%`, `descent-override: 21.15%` and `line-gap-override: 0%`. Two gaps remain: only `plus-jakarta-sans-latin-400-normal.woff2` is preloaded, so the display serif that dominates the hero is not, and no face declares a Tamil subset | Preload `instrument-serif-latin-400-normal.woff2` beside the sans, and ship a Tamil subset so the second product language is not rendered from the platform default | 14, 16 |
| A-5 | A keyboard-driven command palette already exists and is styled in `primitives.css`, but it is reachable only from the sidebar search control | The same palette becomes the composer's suggestion surface, so one component serves both entry points | 20 |
| A-6 | Three components inside `MarkdownRenderer` each call `useAuth()` and `getTranslations()` on every render (lines 13, 166, 283) | One cached `useTranslations()` hook shared by the three; the draft and code cards loaded through `React.lazy` | 12, 15 |
| A-7 | The `AppShell` root element carries `data-language-mode` (line 178) and the module imports `../styles/app.css` as a side effect (line 30) | Leave both exactly as they are. The end-to-end suite reads the attribute and the stylesheet order is load-bearing | - |
| A-8 | `.app-context.collapsed` is a hard `display: none` toggle and `.app-rail` has no transition at all, so both panels pop in and out | Rail and context panel slide on `--ease-drawer` and `--dur-slow` per 4.1, with an instant fallback under reduced motion. Note that `.app-rail` and `.app-context` also use raw `rgba(244, 241, 232, 0.06)` borders that should become `--line-subtle` | 17, 18, 9 |
### 3.3 Chat thread

| ID | Current | Target | Item |
|---|---|---|---|
| T-1 | `ChatPage.tsx` is 1,491 lines and maps messages inline at line 868. The file contains no `memo`, no `useMemo`, no `useCallback` and no extracted row component, so every streamed token re-renders the entire thread | A memoized `MessageRow` under `src/features/chat`, with the list memoized on message identity so only the streaming row re-renders per token | 11, 15, 17 |
| T-2 | The stick-to-bottom effect at lines 189-195 lists the last message `content` as a dependency, so `scrollIntoView({ behavior: 'smooth' })` fires on every token and restarts a smooth-scroll animation each time | One RAF-coalesced `scrollTop` write, issued only while the user is inside the 160 px threshold the `onScroll` handler already computes at line 813. No smooth behaviour | 11, 17 |
| T-3 | The `onScroll` handler at lines 811-815 calls `setScrolledUp` on every scroll event, so scrolling the thread re-renders the page | Hold the flag in a ref and drive the pill from a class or `useSyncExternalStore`, so scroll never enters React state | 11, 17 |
| T-4 | `getWakilModeLabel(m.modelUsed, languageMode)` runs per message per render at line 936, and each call rebuilds a translations object through `getTranslations` | Compute the badge once inside the memoized row, keyed on `modelUsed` and `languageMode` | 11, 12 |
| T-5 | `AiPulseOrb` is given `listening ? 'listening' : 'idle'` for every assistant row at line 951, so dictation pulses every avatar in the thread rather than the live one | Only the last assistant row reacts to `listening`; earlier rows stay `idle` | 17 |
| T-6 | The streaming affordance is a label plus `.streaming-dot` at lines 975-990. Beside it, `.streaming-shimmer-line` animates `background-position`, which is a paint animation, and `.streaming-caret` carries a `box-shadow` glow | Keep the label and the `streaming-indicator` test id. Replace the shimmer with an opacity-only sweep and drop the caret glow, or gate both behind an in-view check | 13, 17 |
| T-7 | Citations render as inline chips at lines 1028-1030 from `m.citations`. There is no citations panel. `extractIndianCitations` is defined at `chatApi.ts:230` and called once per stream, after the loop, at lines 375, 398, 439, 485, 529 and 551 | Add `src/features/chat/CitationsPanel.tsx` fed by the same `m.citations` array, covering BNS, BNSS and BSA. The panel must not introduce a second `role="log"` | 18 |
| T-8 | The follow-up suggestion pills visible in `S03.png` do not exist in the code | Add them, memoized, and derived from the last assistant message rather than recomputed on every render | 17 |
| T-9 | The user bubble uses a raw `borderRadius: '18px 18px 4px 18px'` and a raw `rgba(244, 241, 232, 0.08)` border at lines 882-883 | Express the bubble as `--radius-card` with a single-corner override and `--line-subtle`, then lower the `src/pages/ChatPage.tsx` entry in `tests/inline-color-baseline.json` from 12 to the new count | 9, 17 |

### 3.4 Chat composer

| ID | Current | Target | Item |
|---|---|---|---|
| C-1 | The autosize effect at lines 182-187 sets `height: auto` and then reads `scrollHeight` on every keystroke, forcing a synchronous layout | Measure on a RAF tick, or use a hidden clone or `field-sizing: content` where supported. Keep the 160 px cap | 11, 20 |
| C-2 | The `+` button opens a hand-rolled popover driven by `plusMenuOpen` and an `Escape` listener at lines 197-200 | Rebuild that surface on the existing command palette so attachments, draft prompts and mode selection share one list | 20 |
| C-3 | The composer has no command suggestions | Suggestion chips above the composer, sourced from `WAKIL_MODES` (`label`, `badge`, `description`) and the scenario set, so the empty state has something to press | 20 |
| C-4 | The mode menu is a separate component at `src/components/open-source/WakilModeMenu.tsx` with its own styles | Keep the component and align its row anatomy with the palette rows, so the two surfaces read as one system | 20 |
| C-5 | The send button swaps to a `type="button"` stop button while loading at lines 1401-1445, so during a stream the form has no submit control at all | Keep the swap. The send button must remain the first `button[type=submit]` in the document whenever it is mounted, and no second submit control may be added | 11, 17 |
| C-6 | The disabled send fill is a raw `rgba(244, 241, 232, 0.14)` at line 1437, and the stop/send transition is `{ duration: 0.14 }` with no curve | Use `--line` for the disabled fill and `{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }`, the JS mirror of `--ease-out` | 9, 17 |
| C-7 | `.composer-box` transitions `box-shadow` alongside opacity, transform and border-color at line 1229 | Drop `box-shadow` from the transition list. Focus feedback belongs to the `:focus-within` ring, not to a shadow transition | 13, 17 |

### 3.5 Voice

| ID | Current | Target | Item |
|---|---|---|---|
| V-1 | `VoiceAgentModal.tsx` is 57,698 bytes, is imported statically at `ChatPage.tsx:43` and is mounted unconditionally at line 1477. It also receives `recentMessages={resolvedCase.messages}`, so it re-renders on every token even while closed | Lazy-load the modal and mount it only when `voiceAgentOpen` is true. Pass a memoized, capped slice of recent messages | 11, 15, 19 |
| V-2 | Audio analysis runs on `window.setInterval` at lines 384 and 631 and reads `analyser.getByteTimeDomainData` from two separate `createAnalyser()` contexts at lines 372 and 610 | Move both loops onto a single RAF. Keep using only `getByteTimeDomainData` and `getFloatTimeDomainData`, because the end-to-end audio mock implements nothing else | 19 |
| V-3 | The waveform is DOM bars driven by the CSS keyframes `voiceWavePulse`, `voiceWaveThink` and `voiceWaveSpeak` with fixed per-bar delays, so it does not react to the actual signal | A RAF canvas waveform driven by the analyser data, with the existing bar animation retained as the reduced-motion fallback | 19 |
| V-4 | The modal exposes `data-voice-phase`, `data-hands-free`, `data-mic-gated` and `data-voice-lang` at lines 1345-1348 | Preserve all four attributes and their value shapes through the split | 19 |
| V-5 | There is no inline voice input in the composer; the only mic affordance opens the full modal | An inline mic in the composer using the same capture hook, labelled with the existing voice wording so the end-to-end selector still resolves | 19 |### 3.6 Admin and marketplace

| ID | Current | Target | Item |
|---|---|---|---|
| AD-1 | `scoreAdvocate` lives at `src/components/admin/LawyerRequestPanel.tsx:31`, and line 84 maps and scores the entire advocate list in the browser | Move scoring into a Postgres function and return only the ranked page | 29 |
| AD-2 | `AdminPage.tsx` is 45,405 bytes with 10 tolerated raw-colour literals, and has no server-side filtering, search or pagination | Server-side filtering, trigram search and pagination; split the page into modules under `src/features/admin` | 15, 29 |
| AD-3 | There is no analytics surface | `src/features/analytics/**` with rollups | 31 |
| AD-4 | Rule 36 is enforced by review, not by a test. `tests/static-hygiene.test.mjs` checks only the eleven forbidden platform and language strings and the inline-colour ratchet. The only gate today is the manual audit at `docs/04-qa-and-before-after.md:101-118` | Add an assertion that no marketplace surface renders a rating, a match percentage or a superlative label. Until then the manual audit is the gate | 29 |

### 3.7 Cross-cutting

| ID | Current | Target | Item |
|---|---|---|---|
| X-1 | `src/features/` does not exist. `ChatPage.tsx` (1,491 lines), `LandingPage.tsx` (83,739 bytes), `AdminPage.tsx` (45,405 bytes), `AdvocatesPage.tsx` (35,951 bytes), `AuthPage.tsx` (33,322 bytes), `SearchLawPage.tsx` (36,072 bytes) and `VoiceAgentModal.tsx` (57,698 bytes) are each a single file | Feature folders for chat, voice, landing and admin, with no file over roughly 300 lines | 15 |
| X-2 | Motion tokens are barely used. Across the four component stylesheets there are 41 references to `--ease-out`, 8 to `--dur-fast`, 1 to `--ease-drawer`, and none at all to `--ease-in-out`, `--dur-base` or `--dur-slow`, against 15 keyframes and roughly 50 bare `ease` keywords. Three of the six motion tokens have no consumer | Every new animation uses a token. Existing literals are migrated as their surface is touched, starting with the surfaces that already use `--dur-fast` | 9, 13, 17, 21 |
| X-3 | `src/styles` holds 320 `var()` references against 42 raw hex and 151 raw `rgba()` literals | Stylesheet literals move to tokens as their surface is touched; the TSX literals are governed by the ratchet in X-4 | 9 |
| X-4 | `tests/inline-color-baseline.json` tolerates 98 raw-colour literals across 18 files, with a per-file ceiling and a ceiling of 0 for any file not listed. Three files are allowlisted outright | Never raise a ceiling. Lower each entry as its file is cleaned and delete entries that reach zero. `--update-baseline` regenerates the whole file, so review the diff rather than trusting it | 9 |
| X-5 | Reduced motion is covered by seven blocks, at `app.css:855`, `app.css:887`, `landing.css:1206`, `primitives.css:93`, `primitives.css:292`, `primitives.css:352` and `primitives.css:617`. Each names an explicit selector list, so a new animated class is not covered until it is added | Every new animated class is added to the matching block in the same change, and the end-to-end suite gains a reduced-motion assertion | 24 |
| X-6 | The right-rail tab pattern is incomplete: `role="tablist"` is at `ChatPage.tsx:310` and `role="tab"` at 324 and 357, but there is no `role="tabpanel"`, no `aria-controls` and no roving `tabIndex` | Complete the pattern when the citations panel is added, so the rail has three tabs and three panels that reference each other | 18 |
| X-7 | There are eight distinct spring constants in `src`: 220/18 with mass 0.2 (`Magnetic`), 100/20 (`LandingPage` `SPRING` and `SpotlightCard`), 110/20 (`SplitTextReveal`), 180/30 (`ScrollProgressLine`), 260/24 (`SpotlightCard` hover), 320/24 (`OnboardingPage`), 450/34 (`AuthPage`) and 460/34 (`ChatPage` rail tab). The last two are the same motion at two stiffnesses | Consolidate to the named set in 4.3. The 450 and 460 pair is the first to merge | 9, 17 |
| X-8 | `docs/03-design-system-and-copy.md` has drifted from the code. It cites `src/styles/global.css`, which no longer exists; gives the dark surface as `#070706` and `#0B0B09` against `--bg #131311` and `--bg-elevated #0a0a09`; a 36 s marquee against a 34 s default; a 10 s beam against `duration = 9`; a three-language demo selector; and a mic-reactive voice meter against CSS keyframes | Reconcile the document with `tokens.css` and the shipped values, or mark the stale rows. Its section 3 motion table is otherwise accurate and is the reference for section 4 below | 22 |
| X-9 | `docs/01-research-and-competitors.md` section 5 still names the assistant by its former identity, and `docs/01-UI-REVIEW.md` scores typography 2/4 and spacing 3/4 | Update the identity references when the copy pass lands. The two low pillar scores are the standing justification for section 5 | 22 |
| X-10 | The verification harness is complete: `npm test` runs static hygiene, the legal-scope and i18n unit tests, the challenger regressions, then two Playwright passes. `typecheck` is `tsc --noEmit`, and build and APK verification sit behind `--with-build`, `--with-apk` and `--gate1`. Both Playwright passes bind `vite preview --port 4173` | No change to the harness. The operational constraint is that the suite cannot run while another agent holds port 4173 | - |
| X-11 | `AnimatedNumber` declares a `duration?: number` prop in its interface and never destructures or uses it, so callers can pass a value that is silently ignored | Either wire it through to `NumberFlow` or delete it from the interface | 21 |
| X-12 | No `@font-face` in `src/styles/fonts.css` declares a Tamil subset, and the file states in its own comment that Tamil falls through to the platform default. The product ships two languages, so half the interface renders from an uncontrolled face with no metric override and no `unicode-range` match | Ship a Tamil subset for the sans and the serif, or state explicitly that Tamil is a system-font language and stop treating the Latin type scale as universal | 14, 16 |
| X-13 | `index.html` declares `<meta name="theme-color" content="#070706">`, which is the superseded dark-surface value from `docs/03-design-system-and-copy.md` section 1.2, not `--bg #131311` from `tokens.css` | Point the meta at the current `--bg` value so the Android status bar matches the workspace surface | 9, 16 |

## 4. Motion language

`docs/03-design-system-and-copy.md` section 3 already carries a motion table, and it is accurate for the surfaces it names. What follows is the binding version for this codebase, expressed in the tokens that actually exist in `src/styles/tokens.css`.

### 4.1 The token set

| Token | Value | Use |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Every entrance, and every state change that should read as arrival |
| `--ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` | Two-way moves only, where an element both leaves and returns |
| `--ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | Panels that travel across the viewport |
| `--dur-fast` | `150ms` | Press feedback and colour-only hover |
| `--dur-base` | `220ms` | Popovers, chips, tabs and inline swaps |
| `--dur-slow` | `360ms` | Drawers, rails, scrims and section reveals |

There is no bridge from a CSS custom property into framer-motion, so a JS animation carries the curve as a literal array. The mirror of `--ease-out` is `ease: [0.23, 1, 0.32, 1]`. `.scroll-bottom-pill` at `ChatPage.tsx:1208` already does this and is the pattern to copy.

### 4.2 Interaction table

| Interaction | Property | Curve | Duration | Distance | Reduced-motion fallback |
|---|---|---|---|---|---|
| Button press, `.pressable` | `transform: scale(0.97)` | `--ease-out` | `--dur-fast` | 3% | no transform |
| Colour-only hover, `.case-row`, `.spotlight-card` | `background-color`, `border-color` | `--ease-out` | `--dur-fast` | 0 | unchanged |
| Popover open, `.popover-menu`, `.popover-menu-right`, `.popover-up` | `opacity`, `transform: scale` | `--ease-out` | `--dur-base` (shipped 160ms) | 0.95 to 1 | `animation: none`, opacity fade only |
| Modal open, `.modal-card` | `opacity`, `transform: scale` | `--ease-out` | `--dur-base` (shipped 180ms) | 0.96 to 1 | `animation: none`, opacity fade only |
| Message enter, `.msg-enter` | `opacity`, `transform: translateY` | `--ease-out` | `--dur-base` (shipped 200ms) | 6px | `animation: none` |
| Toast enter, `.vakeel-toast` | `opacity`, `transform: translate(-50%, y) scale` | `--ease-out` | `--dur-base` (shipped 180ms) | 8px, 0.96 to 1 | `animation: none` |
| Scroll-to-bottom pill | `opacity`, `transform: translateY(8px) scale(0.95)` | `[0.23, 1, 0.32, 1]` | `--dur-fast` (shipped 0.18s) | 8px | `initial={false}`, no exit |
| Send and stop swap | `transform: scale(0.85)`, `opacity` | `--ease-out` | `--dur-fast` (shipped 0.14s, no curve) | 15% | `initial={false}`, no exit |
| Rail and context panel slide | `transform: translateX` | `--ease-drawer` | `--dur-slow` (shipped 280ms, mobile only) | 105% of own width | `transition: none` |
| Drawer scrim, `.drawer-backdrop.open` | `opacity` | `--ease-out` | `--dur-base` (shipped 200ms) | 0 | `animation: none` |
| FAQ accordion, `.faq-panel` | `grid-template-rows: 0fr` to `1fr`, chevron rotate 45deg | `--ease-out` | `--dur-base` (shipped 240ms) | 0 | `transition: none` |
| Hero word reveal, `SplitTextReveal` | `opacity`, `transform: translateY(18px)` | spring 110 / 20 | spring, 55ms word stagger | 18px | plain `<span>`, zero stagger |
| Section reveal, `SpotlightCard` | `opacity`, `transform: translateY(12px)` | spring 100 / 20 | spring | 12px | `initial={false}` |
| Card hover lift, `SpotlightCard` interactive | `transform: translateY(-2px)` | spring 260 / 24 | spring | 2px | no transform |
| Orb active pulse, `.vakeel-mark--active` | `opacity`, `transform: scale` | `ease-in-out` | 1.3s loop | 0.96 to 1.03 | `animation: none` |
| Streaming dot, `.streaming-dot` | `opacity` | `ease-in-out` | 1s loop | 0 | `animation: none` |
| Streaming caret, `.streaming-caret` | `opacity` | `steps(2, start)` | 0.9s loop | 0 | `animation: none` |
| Voice bars, `.voice-bar` | `transform: scaleY` | `ease-in-out` | 860ms to 1300ms loop | 0.24 to 1 | static `scaleY(0.55)` |
| Marquee, `.vakeel-marquee-track` | `transform: translate3d` | `linear` | `--marquee-duration`, 34s default | 50% of track | `animation: none` |
| Ticker, `.ticker-animate` | `transform: translateX` | `linear` | 34s loop | 50% | `animation: none` |
| Border beam | framer rotation | `linear` | `duration` prop, 9s default | full sweep | not mounted |
| Live prompt hint, `LivePromptHint` | `textContent` write, no transition | none | 34ms tick, 2600ms hold | 0 | effect not started |
| Live status dot, `LiveStatusDot` | `opacity`, `transform: scale` | `easeInOut` | 2.4s loop | 0.92 to 1.06 | effect not started |
| Scroll progress line | `transform: scaleX` | spring 180 / 30 | spring | 0 to 1 | `return null` |
| Magnetic CTA | `transform: translate` | spring 220 / 18, mass 0.2 | spring | `intensity: 0.2` | no transform |
| Admin spinner, `.spin-slow` | `transform: rotate(360deg)` | `linear` | 1s loop | full turn | `animation: none` |

### 4.3 Rules that follow

1. Animate `transform` and `opacity` only. Three shipped exceptions break this and are named in the delta table rather than treated as precedent: `.streaming-shimmer-line` animates `background-position` (T-6), `.app-rail.open` animates `left` (A-8), and `.faq-panel` animates `grid-template-rows` (X-2).
2. Perpetual animations must be gated on in-view and tab visibility. `LiveStatusDot` is the reference implementation: an `IntersectionObserver` plus a `visibilitychange` listener, and no effect at all under reduced motion. `.streaming-dot`, `.streaming-shimmer-line`, `.streaming-caret`, `.vakeel-mark--active`, `.voice-bar`, `.ticker-animate`, `.vakeel-marquee-track` and `.spin-slow` are all ungated today.
3. No duration literal. Every new timing is `--dur-fast`, `--dur-base` or `--dur-slow`. The shipped literals 160ms, 180ms, 200ms, 240ms, 280ms, 0.14s and 0.18s are migration debt, not a palette.
4. No curve literal. Roughly 50 bare `ease` keywords, 5 `ease-in-out` and 12 `linear` appear in the transition and animation shorthands. Every one except `linear` on the two marquee tracks should become a token.
5. Every new animated class is added to the reduced-motion block for its stylesheet in the same change. Those blocks are allow-lists, so an unlisted class animates for reduced-motion users.
6. The spring set is closed. Use 100/20 for section reveals, 110/20 for the hero word reveal, 260/24 for the card hover lift, 180/30 for scroll progress and 460/34 for the rail tab. Do not introduce a ninth constant.

## 5. Typography and spacing decisions

`docs/01-UI-REVIEW.md` scores typography 2/4 and spacing 3/4, the two lowest pillars in that review. The cause is measurable and is not a taste problem.

### 5.1 The type scale exists and is almost unused

`src/styles/tokens.css` lines 50-58 define eight type tokens. Across all of `src`, `var(--text-` appears exactly six times, all of them in `src/styles/landing.css`, and only four of the eight tokens are referenced:

| Token | Value | Consumers in `src` |
|---|---|---|
| `--text-display` | `clamp(46px, 6vw, 76px)` | 1 (`landing.css:291`) |
| `--text-h2` | `clamp(32px, 4.2vw, 52px)` | 1 (`landing.css:403`) |
| `--text-h3` | `clamp(22px, 2.5vw, 30px)` | 0 |
| `--text-lead` | `clamp(16px, 1.3vw, 18px)` | 1 (`landing.css:306`) |
| `--text-body` | `15px` | 0 |
| `--text-sm` | `13.5px` | 0 |
| `--text-xs` | `12px` | 0 |
| `--text-mono` | `11px` | 3 (`landing.css:334`, `:383`, `:392`) |

No `.tsx` file references a type token at all. `ChatPage.tsx` carries 42 `fontSize` declarations across ten distinct values: `12` (12 times), `11` (9), `12.5` (6), `10.5` (4), `10` (3), `14.5` (2), `13` (2), `11.5` (2), `14` (1) and one literal `clamp(22px, 2.6vw, 28px)`. The two body tokens, `--text-body` and `--text-sm`, appear zero times in the densest reading surface in the product.

### 5.2 The binding ramp

Sizes come from tokens. Line height, tracking and weight do not have tokens, so they are stated here as literals and are the values to hard-code until tokens exist.

| Role | Family | Size token | Line height | Tracking | Weight | Status |
|---|---|---|---|---|---|---|
| Hero H1 | `--font-serif` | `--text-display` | 0.98 | -0.025em | 400 | shipped, `docs/03` section 1.3 |
| Section H2 | `--font-serif` | `--text-h2` | 1.04 | -0.02em | 400 | shipped |
| Thread and card H3 | `--font-serif` | `--text-h3` | 1.18 | -0.01em | 400 | line height and tracking shipped inline at `ChatPage.tsx:846-849`; the size is a literal clamp, not the token |
| Lead paragraph | `--font-sans` | `--text-lead` | 1.55 | 0 | 400 | proposed |
| Body prose | `--font-sans` | `--text-body` | 1.62 | 0 | 400 | line height shipped, size token unused |
| Dense workspace prose | `--font-sans` | `--text-sm` | 1.6 | 0 | 400 | proposed; today the thread ships 14.5px at 1.55 and the draft editor 12.5px at 1.6 |
| Button and chip label | `--font-sans` | `--text-sm` | 1 | 0 | 600 | weight shipped, size not |
| Metadata eyebrow | `--font-mono` | `--text-mono` | 1 | 0.1em | 500 | shipped at `ChatPage.tsx:860-862` |
| Statutory citation and fee unit | `--font-mono` | `--text-mono` | 1.4 | 0.04em | 400 | proposed |
| Timestamp and keyboard hint | `--font-mono` | `--text-xs` | 1 | 0.06em | 400 | proposed |

Rules that follow:

1. No `fontSize` literal in any `.tsx` file. A size that is not one of the eight tokens is a design decision, not a local choice.
2. The thread title at `ChatPage.tsx:846` uses `clamp(22px, 2.6vw, 28px)` against a token of `clamp(22px, 2.5vw, 30px)`. Replace the literal with `--text-h3`.
3. `12.5`, `11.5`, `10.5`, `13` and `14.5` are off-scale. `12.5` and `10.5` have no token and must be rounded to `--text-xs` and `--text-mono` or promoted to a ninth token by an explicit decision.
4. Tamil text must not be set in the italic of the display serif. `src/styles/fonts.css` ships an Instrument Serif italic face for Latin only, so italic Tamil would be synthesised by the browser. Verify before any italic display emphasis is added to a bilingual surface.
5. The reading measure is 45ch to 68ch. The thread inner column is `maxWidth: 720` at `ChatPage.tsx:825`, which is inside that band at 15px and must stay inside it.

### 5.3 Spacing has no scale at all

`tokens.css` lines 60-63 define only `--container-max`, `--section-pad-y` and `--section-pad-x`. Every other spacing value is a literal. The four component stylesheets contain 32 distinct pixel values in `gap`, `padding` and `margin` declarations:

`2` (7), `3` (5), `4` (12), `5` (13), `6` (19), `7` (9), `8` (28), `9` (6), `10` (24), `11` (2), `12` (21), `13` (4), `14` (12), `15` (2), `16` (17), `18` (20), `20` (17), `22` (2), `24` (13), `26` (2), `28` (10), `32` (4), `36` (6), `40` (3), `44` (1), `48` (1), `56` (2), `72` (1), `92` (1), `96` (5), `100` (1).

The target ladder is ten steps, chosen from the high-frequency values so that migration is mostly a rounding exercise rather than a redesign:

| Step | Value | Use |
|---|---|---|
| 1 | 4px | icon-to-label, inline hairline offsets |
| 2 | 6px | chip internal, badge padding |
| 3 | 8px | control padding, tight stack |
| 4 | 12px | card padding, list row padding |
| 5 | 16px | panel padding, default stack |
| 6 | 20px | message gap, composer padding |
| 7 | 24px | block separation, thread bottom padding |
| 8 | 32px | sub-section separation |
| 9 | 48px | section internal separation |
| 10 | 64px | band separation, below `--section-pad-y` |

Rules that follow:

1. No spacing value outside the ladder. `2`, `3`, `5`, `7`, `9`, `11`, `13`, `14`, `15`, `18`, `22`, `26`, `28`, `36`, `40`, `56`, `72`, `92` and `100` all round to a step.
2. A genuinely new step is added to `tokens.css` as a token first, then used. It is never introduced as a literal at a call site.
3. `18` appears 20 times and is the largest single migration. It rounds to 20 for message and stack gaps and to 16 for control padding; the choice is per surface, not global.
4. `--section-pad-y` and `--section-pad-x` stay as the only fluid spacing tokens. Nothing else gets a `clamp()`.

### 5.4 Radii

Six tokens exist at `tokens.css` lines 65-71 and are assigned by surface size, not by component:

| Token | Value | Surface |
|---|---|---|
| `--radius-xs` | 8px | icon buttons, badges, inline inputs |
| `--radius-sm` | 12px | list rows, menu items, small cards |
| `--radius-card` | 16px | cards, panels, message attachments |
| `--radius-lg` | 22px | composer, modal card |
| `--radius-xl` | 28px | hero and demo window |
| `--radius-pill` | 999px | primary buttons, chips, status pills |

Shipped violations that the delta table already names: the user bubble at `ChatPage.tsx:883` uses the literal `'18px 18px 4px 18px'` (T-9), and the rail tab at `ChatPage.tsx:330` uses a literal `7`. An asymmetric bubble radius is allowed, but each corner must be a token value.

### 5.5 Colour discipline

Lime is reserved for primary calls to action, the active tab, live indicators and readiness metrics. It is never a decorative wash, and it never carries a large surface. `docs/03-design-system-and-copy.md` section 1.2 states this and the r09 stills obey it; the rule is binding for every new surface.

Contrast floors are recorded in the `tokens.css` comments and must not be broken by a new pairing:

| Pair | Floor |
|---|---|
| `--muted` on `--bg` | 9.4:1 |
| `--muted-dim` on `--bg` | 6.6:1 |
| `--paper-muted` on `--paper` | 6.4:1 |
| `--paper-muted` on `--paper-stone` | 5.7:1 |
| `--lime-ink` on `--lime` | 15.8:1 |

A new tint of lime uses the existing alpha ramp, `--lime-a08`, `--lime-a12`, `--lime-a18`, `--lime-a28`, `--lime-a45`. A new `rgba()` literal is never the answer; `src/styles/base.css:49` already ships one that is exactly `--lime-a28`, and `src/components/SpotlightCard.tsx` ships another at `0.085` that sits between two ramp steps.

### 5.6 Density and touch targets

`docs/03-design-system-and-copy.md` section 2.2 sets a 38px desktop floor and a 44px floor under a coarse pointer. `src/styles/app.css` implements the coarse-pointer floor in two blocks, at lines 641-657 and 659-708, and the desktop values sit below the documented 38px floor in three places:

| Control | Desktop | Coarse pointer | Floor |
|---|---|---|---|
| `.case-row-open-btn` | 34px (`app.css:625`) | 44px (`app.css:675`) | 38px |
| `.app-sidebar-action` | 36px (`app.css:611`) | 44px (`app.css:690`) | 38px |
| `.app-sidebar-advocates` | 36px (`app.css:621`) | 44px (`app.css:690`) | 38px |

`.app-sidebar-new-chat` is 38px and is already at the floor. The product is Android-only, so the coarse-pointer case is the primary one and is already correct; the desktop web build is the surface that misses. The rule is that the 38px floor applies to every interactive control regardless of pointer, and the 44px floor applies without exception under a coarse pointer.

### 5.7 Elevation and stacking

There is no shadow token and no z-index token. The four component stylesheets contain 14 distinct literal `z-index` values: `0`, `1`, `2`, `12`, `30`, `40`, `45`, `50`, `70`, `75`, `80`, `90`, `95`, `100`. The two values that matter for correctness are `40` for the fixed grain layer and `90` for the toast, because both sit above the drawers at `45` and `50`. Any new overlay must be placed relative to those, not given a fresh number. Adding `--z-*` tokens is the target and is listed as an open question in section 7.