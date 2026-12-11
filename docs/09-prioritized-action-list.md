# Vakkel — Prioritized Action List

**Verified against the worktree on 2026-12-11.** This is the plan's Section 6 action list,
unchanged in numbering and content, with a status column added and the remaining work
re-ordered so that each row sits after the rows it depends on. No work item has been added,
removed or reworded.

Companion documents:

- [05-architecture-map.md](./05-architecture-map.md) — the map these actions change.
- [08-risks-and-dependencies.md](./08-risks-and-dependencies.md) — the risks these actions close.
- [07-ui-overhaul.md](./07-ui-overhaul.md) — the brief produced by action 22 and consumed by actions 13 and 16–21.
- [04-qa-and-before-after.md](./04-qa-and-before-after.md) — the duplicate-React incident and the Rule 36 audit list.
- [02-audit-and-strategy.md](./02-audit-and-strategy.md) — design audit and brand strategy.
- [01-research-and-competitors.md](./01-research-and-competitors.md) — reference board (see its stale-doc banner).
- [03-design-system-and-copy.md](./03-design-system-and-copy.md) — design tokens and copy (see its stale-doc banner).

---

## 1. How to read this list

| Field | Meaning |
|---|---|
| **#** | The plan's action number. Nothing is renumbered. |
| **Status** | `DONE` — landed and provable from a file in this repo. `DONE — operator step open` — the code landed but a human must still run something. `PARTIAL` — part of the action landed. `OPEN` — not started. |
| **Effort** | The plan's estimate: `S` ≈ 1 day, `M` ≈ 2–3 days, `L` ≈ 5–8 days, `XL` ≈ 10–15 days. |
| **Depends on** | The plan's dependency column. A `✓` marks a dependency that has already landed. |
| **Proving file** | The file whose existence and content is the evidence for a `DONE` or `PARTIAL` status. |

Two distinctions matter and are kept explicit throughout:

- **Written is not applied.** Action 1's migration exists and has not been run against any
  database. Action 29 depends on it being *applied*, not on it being written.
- **A file in the repo is not a live deployment.** Action 25's repository half is done; a
  live Cloudflare Worker outside the repo may still be serving the old static-only build.

---

## 2. What has landed

| # | Action | Status | Proving file(s) | Effort | Residual / note |
|---|---|---|---|---|---|
| 1 | Harden `lawyer_applications` RLS; revoke anon select/update | **DONE — operator step open** | `supabase/migrations/20261211090000_applications_rls_hardening.sql` | S (1 d) | The migration is complete and reviewed but **has not been applied to any database**. Until an operator runs it the open `anon` policies are live. Applying it also removes the browser-only admin dashboard's cloud rows — see R17. |
| 2 | Authenticate + rate-limit + size-cap the three proxies; extract shared `api/_lib/` | **DONE** | `api/_lib/guard.js` (208 L), `api/_lib/proxy.js` (268 L), `api/llm/chat/completions.js` (86 L), `api/cartesia/tts/bytes.js` (67 L), `api/cartesia/stt.js` (69 L) | M (3 d) | The guard is in place, but auth is **opt-in and off by default** (`REQUIRE_API_AUTH === 'true'`), the origin allowlist is opt-in (`ALLOWED_ORIGINS`), and the token bucket is per-instance and best-effort. See R2 and R18. |
| 3 | Move Supabase URL/anon key, fallback URL, and vendor model ids to env | **DONE** | `src/lib/supabaseRest.ts`, `src/lib/chatApi.ts`, `.env.example`, `scripts/check-env.mjs` | S (1 d) | The env-only move landed. The plan's "build-time assertion" did **not**: `npm run check:env` is opt-in and deliberately not wired into `build` or `prebuild`. |
| 4 | `src/lib/flags.ts` with query override + `navigator.webdriver` kill-switch | **DONE** | `src/lib/flags.ts` (108 L) | S (0.5 d) | The module is correct, but **nothing in `src/` imports it yet**. A flag can be switched on and change nothing until actions 16, 18, 19 and 20 land. See R19. |
| 5 | npm `test` / `typecheck` scripts; declare Playwright; wire `challenger-regressions` | **DONE** | `package.json` (`test`, `test:gate1`, `typecheck`, `playwright: "1.65.2"`), `tests/verify-all.mjs` (challenger regressions as gate 3) | S (1 d) | — |
| 6 | Debounce case persistence to a dirty-case write; flush on `pagehide` | **DONE** | `src/lib/auth.tsx` (`flushCases()`, `auth.tsx:274-395`) | S (1 d) | Per-case serialisation cache plus a `pagehide` and `visibilitychange` → `hidden` flush. This unblocks action 7. |
| 9 | CSS split (`tokens` / `base` / `primitives`) + hex/rgba lint guard | **DONE** | `src/styles/tokens.css` (80 L), `base.css` (67 L), `primitives.css` (625 L), `src/main.tsx` (import order), `tests/static-hygiene.test.mjs`, `tests/inline-color-baseline.json` | M (1.5 d) | `global.css` is deleted. The guard landed as a **ratchet** — per-file ceilings that fail only when a file exceeds its recorded count — not an absolute ban, with `Toast.tsx`, `ClickSpark.tsx` and `AnimatedNumber.tsx` allow-listed. |
| 22 | UI research pass (reference board + live capture) → `docs/07-ui-overhaul.md` | **DONE** | `docs/07-ui-overhaul.md` (20.1 KB, dated 2026-12-11), `docs/ui-research/` (5 captures) | M (2 d) | Delivered by another agent on 2026-12-11. §1.4 records three deliberate `r09` drifts; §2.6 records the capture limitations honestly, including that the `arc.net` product is shutting down. |
| 23 | Docs: architecture map, stale-doc banners, risks, action list | **DONE** | `docs/05-architecture-map.md`, `docs/08-risks-and-dependencies.md`, `docs/09-prioritized-action-list.md`, banners on `docs/01-research-and-competitors.md` and `docs/03-design-system-and-copy.md` | S (1.5 d) | This document is that deliverable. |
| 25 | Resolve the Vercel vs Cloudflare deploy split | **PARTIAL** | The `freebuff-sites-build/` directory no longer exists; `.gitignore:36` still lists it | S (1 d) | The repository half is done — Vercel is the single source of truth **in the repo**. A live Cloudflare Worker outside the repo may still be serving the old static-only build; that is an operator action tracked as R16 in [08-risks-and-dependencies.md](./08-risks-and-dependencies.md). |

**Landed effort: 12.5 days** (actions 1, 2, 3, 4, 5, 6, 9, 22, 23), plus action 25's
half-day-equivalent of repository work.

---

## 3. Open work, in dependency order

Each wave can start only once the waves above it have landed. A `✓` in "Depends on" means
that dependency is already satisfied by §2.

### Wave 1 — can start now

| # | Action | Files | Effort | Depends on |
|---|---|---|---|---|
| 7 | Split the auth context; memoize the provider value; O(1) patch; per-case stream slots | `src/lib/auth.tsx` | M (3 d) | 6 ✓ |
| 10 | Bundle + frame-time budget gate | `tests/bundle-budget.test.mjs`, `tests/verify-all.mjs` | M (2 d) | 5 ✓ |
| 13 | Composited backdrop; rect-cached `SpotlightCard`; gate infinite animations; kill the 29 Hz typewriter | `AmbientBackdrop.tsx`, `SpotlightCard.tsx`, `MotionPrimitives.tsx`, `open-source/BorderBeam.tsx` | M (2 d) | 9 ✓ |
| 14 | Font family pruning, self-host + preload | `index.html` | S (1 d) | — |

> Action 14 is narrower than the plan's wording: `index.html:16` already carries
> `&display=swap`, so only pruning, self-hosting and `preload` remain. The fallback stack
> must keep using the existing `--font-sans` verbatim. `index.html:11` `theme-color` also
> still carries the pre-split background value (R20) and can be aligned in the same pass.

### Wave 2 — after Wave 1

| # | Action | Files | Effort | Depends on |
|---|---|---|---|---|
| 8 | Delta-based SSE contract; citations extracted once at stream end | `src/lib/chatApi.ts` | M (2 d) | 7 |
| 11 | Memoize + isolate the chat thread; RAF scroll; lazy `VoiceAgentModal` | `src/pages/ChatPage.tsx` | M (3 d) | 10 |
| 15 | Feature-folder split: chat, voice, landing, admin (no file > ~300 L) | `src/features/**` | L (5 d) | 9 ✓, 11 |

### Wave 3 — after the feature-folder split

| # | Action | Files | Effort | Depends on |
|---|---|---|---|---|
| 12 | Incremental markdown parse cache; cached `useTranslations()` | `src/components/MarkdownRenderer.tsx` | M (2 d) | 11 |
| 16 | Vanilla-`three` hero with tiering, guards, lazy chunk, CSS fallback | `src/components/three/HeroField.tsx` | L (6 d) | 4 ✓, 13, 15 |
| 17 | Chat: typing indicator, streaming reveal, message transitions | `src/features/chat/**` | M (3 d) | 15 |
| 18 | Citations sidebar from `extractIndianCitations` (+ BNS/BNSS/BSA) | `src/features/chat/CitationsPanel.tsx` | M (2 d) | 8, 15 |
| 19 | Inline voice input + RAF canvas waveform | `src/features/chat/VoiceInput.tsx` | M (3 d) | 15 |
| 20 | Composer command suggestions via `cmdk` | `src/features/chat/Composer.tsx` | M (2 d) | 15 |
| 21 | Landing: section lazy-loading, nav blur degradation, micro-interactions | `src/features/landing/**`, `src/styles/landing.css` | M (4 d) | 15 |

> Actions 13 and 16–21 are executed against [07-ui-overhaul.md](./07-ui-overhaul.md), which
> is the brief produced by action 22. Its §1.4 drift table is the authority on what a diff
> against `cook/stills/r09/` is allowed to change.

### Wave 4 — after the hero

| # | Action | Files | Effort | Depends on |
|---|---|---|---|---|
| 24 | Reduced-motion E2E assertion | `tests/browser-e2e.test.mjs` | S (0.5 d) | 16 |

### Phase 2 — voice v2, auth and data migration

| # | Action | Files | Effort | Depends on |
|---|---|---|---|---|
| 26 | Phase 2: voice v2 refactor + streaming TTS | `src/features/voice/**`, `api/cartesia/**` | XL (10 d) | 15, 2 ✓ |
| 27 | Phase 2: Supabase Auth + cases/messages migration | `src/lib/**`, `src/App.tsx`, migrations | XL (12 d) | 7, 2 ✓ |
| 28 | Phase 2: Realtime collaboration (SDK ADR first) | `src/lib/**`, migrations | XL (10 d) | 27 |

> Action 27 is the gate for everything below it and carries its own dedicated test pass,
> because the browser suite currently runs fully unauthenticated and a session-model change
> invalidates every gate at once.

### Phase 3 — marketplace, payments, analytics

| # | Action | Files | Effort | Depends on |
|---|---|---|---|---|
| 29 | Phase 3: marketplace on real tables + search + pagination | `src/pages/AdvocatesPage.tsx`, `src/pages/AdminPage.tsx`, migrations | L (8 d) | 1 — **applied**, 27 |
| 30 | Phase 3: payments + webhooks + entitlements | `api/payments/**`, migrations | XL (12 d) | 27 |
| 31 | Phase 3: analytics rollups + dashboard | `src/features/analytics/**` | L (8 d) | 27 |

> Action 29 depends on action 1 being **applied to the database**, not merely written. Every
> commit in this phase is re-audited against the Rule 36 banned-string list (R12).

### Phase 4 — native parity, offline, push

| # | Action | Files | Effort | Depends on |
|---|---|---|---|---|
| 32 | Phase 4: Capacitor plugins, offline IndexedDB + outbox, push | `capacitor.config.ts`, `src/lib/**`, `android/**` | XL (15 d) | 27 |

> `capacitor.config.ts` `appId` must stay `in.vakeelapp.app`. The product is Android-only, and
> no copy in this phase may name a competing platform or its store.

---

## 4. Effort roll-up

| Scope | Actions | Days |
|---|---|---|
| Landed | 1, 2, 3, 4, 5, 6, 9, 22, 23 | 12.5 |
| Partially landed | 25 | 1 (repo half only) |
| Phase 1 remaining | 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 24 | 40.5 |
| Phase 2 | 26, 27, 28 | 32 |
| Phase 3 | 29, 30, 31 | 28 |
| Phase 4 | 32 | 15 |
| **Total open** | | **115.5** |

Phase 1's remaining 40.5 days is roughly eight working weeks, which matches the plan's own
"~8–10 weeks, 1 engineer" estimate for that phase — the landed work did not change the shape
of the schedule, only where it starts.

---

## 5. Corrections to the plan and to the brief

| Source | Claim | The worktree |
|---|---|---|
| Task brief | "Everything else in the plan's action list is still open." | Action 22 has landed: `docs/07-ui-overhaul.md` (20.1 KB, dated 2026-12-11) with five captures in `docs/ui-research/`. |
| Plan §6 row 1 | Harden RLS — a code task. | Written, not applied. The remaining work is an operator step, and it gates action 29. |
| Plan §6 row 3 | Env move "with build-time assertion". | The env move landed; the assertion did not. `npm run check:env` is opt-in and deliberately excluded from `build` / `prebuild`. |
| Plan §6 row 9 | "hex/rgba lint guard". | It landed as a per-file **ratchet** against `tests/inline-color-baseline.json`, not an absolute ban, with three allow-listed files. |
| Plan §6 row 14 | Add `display=swap`, prune, self-host, preload. | `&display=swap` was already present at `index.html:16` before the plan; only pruning, self-hosting and `preload` remain. |
| Plan §6 row 25 | Resolve the Vercel vs Cloudflare split. | The repository half is done — `freebuff-sites-build/` is deleted. A live Cloudflare Worker outside the repo is not something a commit can close (R16). |
| Plan §6 row 2 | Authenticate the proxies. | The guard landed, but authentication is opt-in and off by default, and the rate limit is per-instance and best-effort (R2, R18). |

The full set of plan corrections, including the architectural ones that do not affect
scheduling, is in [05-architecture-map.md](./05-architecture-map.md) §12.

---

## 6. Where to go next

- What exists today: [05-architecture-map.md](./05-architecture-map.md)
- What can break it, and what it depends on: [08-risks-and-dependencies.md](./08-risks-and-dependencies.md)
- The design-language brief for actions 13 and 16–21: [07-ui-overhaul.md](./07-ui-overhaul.md)
