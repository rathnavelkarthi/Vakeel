# Vakkel — Risks and Dependencies

**Verified against the worktree on 2026-12-11.** Every file path, status and severity below
was read from the current tree. The plan's risk table is carried forward in full; where the
worktree has moved since the plan was written, the status column records it and the
difference is explained in [§5](#5-what-the-plan-got-wrong).

Companion documents:

- [05-architecture-map.md](./05-architecture-map.md) — the map this register protects.
- [09-prioritized-action-list.md](./09-prioritized-action-list.md) — the ranked work that closes these risks.
- [07-ui-overhaul.md](./07-ui-overhaul.md) — the design-language brief; §1.4 records the `r09` baseline drift referenced by R13.
- [04-qa-and-before-after.md](./04-qa-and-before-after.md) — the duplicate-React incident behind R3, and the Rule 36 audit list behind R12.
- [02-audit-and-strategy.md](./02-audit-and-strategy.md) — design audit and brand strategy.
- [01-research-and-competitors.md](./01-research-and-competitors.md) — reference board (see its stale-doc banner).

---

## 1. How to read this register

| Column | Meaning |
|---|---|
| **Severity** | The plan's own rating: Critical, High, Medium, Low. A `(legal)` tag means the consequence is regulatory, not technical. |
| **Status** | `OPEN` — nothing has been done. `PARTIAL` — some of the mitigation has landed. `MITIGATION WRITTEN — NOT APPLIED` — the code exists in the repo but a human has not run it. `CLOSED` — no residual risk. |
| **Mitigation** | What removes the risk. |
| **Fallback** | What you do while the mitigation is absent, or when it fails. |

Two rows are deliberately separated rather than merged: R15 (the deploy split inside the
repo) and R16 (a live Cloudflare Worker outside it). Closing the first does not close the
second.

---

## 2. Risk register

| # | Risk | Severity | Status | Mitigation | Fallback |
|---|---|---|---|---|---|
| R1 | Open RLS on `lawyer_applications` exposes applicant PII to `anon` | **Critical** | **MITIGATION WRITTEN — NOT APPLIED** | `supabase/migrations/20261211090000_applications_rls_hardening.sql` drops `applications: read` and `applications: review`, adds `authenticated`-only admin policies gated on `public.is_admin()`, revokes `update` from `anon`, adds an `application_token uuid` column with a unique index plus an applicant-read-own policy keyed on the `x-application-token` request header, and re-grants `select` to `anon` narrowly because `INSERT ... RETURNING` requires the privilege. | Until an operator applies it the open policies are still live. Treat every existing row as exposed, collect no new applicant PII, and start no Phase 3 work. |
| R2 | Unauthenticated, unrate-limited `api/**` allows cost exhaustion | **Critical** | **PARTIAL** | `api/_lib/guard.js` runs method → origin → per-IP token bucket → optional JWT → body-size checks in cost order; `api/_lib/proxy.js` provides one shared `readRaw()`, client-disconnect abort, a `try/catch` around the SSE read loop and one structured usage line per request. Caps: chat 64 KB / 20 per min, TTS 8 KB / 30 per min, STT 4 MB / 30 per min, `429` with `Retry-After`. | Auth only rejects when `REQUIRE_API_AUTH === 'true'` and the origin allowlist only applies when `ALLOWED_ORIGINS` is set — both are unset by default, so the routes are still anonymous. Set both in the Vercel project, set hard spend caps at the LLM and Cartesia providers, and keep the offline legal-content fallback so a rejected caller still gets a local answer. |
| R3 | A reconciler-based 3D library reintroduces the duplicate-React crash | **Critical** | OPEN (preventive) | Use vanilla `three`. `vite.config.ts` pins `vendor-react` on `react` / `react-dom` / `scheduler` only, which is exactly why a reconciler-based library is unsafe here. | If such a library is ever required, first extend the `vendor-react` regex to include `react-reconciler`, then re-run the full viewport matrix. See [04-qa-and-before-after.md](./04-qa-and-before-after.md). |
| R4 | WebGL logs a console error and fails the E2E gate | **Critical** | OPEN (preventive) | `src/lib/flags.ts` `flagEnabled()` returns `false` whenever `navigator.webdriver === true`, so automation can never switch a risky slice on. The hero guard order returns `null` before a renderer is constructed, and no fallback path may log. | Flag off restores the exact current DOM. Verify with the flag both off and on before merging. |
| R5 | 3D perf / battery on mid-range Android | High | OPEN | Tiered quality, DPR clamp, `IntersectionObserver` + `visibilitychange` pause, rolling-average auto-downgrade, a hard CSS fallback, and a separate chunk capped at 180 KB gzip. | Flag off; a static CSS gradient under reduced motion. The product is Android-only, so mid-range Android is the delivery target, not an edge case. |
| R6 | Replacing `chat-page-bg` breaks the invariant | High | OPEN (preventive) | The canvas is a sibling **behind** `AmbientBackdrop`; `src/components/AmbientBackdrop.tsx` is never edited, so `data-testid="chat-page-bg"` and its inline layered background survive untouched. | Flag off restores the exact current DOM. |
| R7 | Banned-string failure from premium boilerplate | High | OPEN (gate exists, scope is limited) | `tests/static-hygiene.test.mjs` forbids the fixed string list in `index.html` and `src/**`, and an inline raw-colour **ratchet** against `tests/inline-color-baseline.json` stops the inline-style debt regrowing. | The gate scans `index.html` and `src/**` only — `docs/**`, `api/**` and `tests/**` are not scanned. Run `node tests/static-hygiene.test.mjs` before every commit, never copy an external font stack, and use the existing `--font-sans` verbatim. |
| R8 | Streaming stalls and main-thread jank | High | **PARTIAL** | Landed: debounced dirty-case persistence with a per-case serialisation cache and a `pagehide` / `visibilitychange` flush in `src/lib/auth.tsx`. Still open: split the auth context and memoize the provider value, O(1) message patching with per-case stream slots, a delta-based SSE contract, a memoized thread, incremental markdown, and end-of-stream citation extraction. | The idle-timer deferral already keeps the `localStorage` write off the stream path, so the landed half holds on its own. |
| R9 | LLM latency / provider outage | Medium | OPEN | Keep `withRequestTimeout` + `withIdleTimeout` and the three-tier chain (proxy → fallback endpoint → offline legal content); add a visible "still thinking" state. | `buildOfflineFallback()` in `src/lib/chatApi.ts` answers without any network. Do not remove the fallback until a second provider is live. |
| R10 | Supabase rate limits | Medium | OPEN | Request cache, in-flight dedup, `ETag` / `If-None-Match`, exponential backoff with jitter honouring `Retry-After`, `stale-while-revalidate` for the advocate catalogue. | Every call in `src/lib/supabaseRest.ts` fails soft to the local browser copy and the 8-second `AbortController` prevents a hung request; the app simply reports the cloud as offline. |
| R11 | Plaintext passwords / client-only admin | High | OPEN | Phase 2 Supabase Auth migration — plan action 27. `src/lib/auth.tsx` currently stores a `password` field per account in `localStorage`, seeds a demo and an admin user with literal credentials, and `AdminRoute` reads a client-side `isAdmin` flag. | Label `/admin` and `/app` demo-only, ship no payments and no real advocate data, and collect no real user credentials until the migration lands. |
| R12 | Rule 36 compliance regression in Phase 3 | High (legal) | OPEN | Re-run the banned-string audit on every marketplace / payments / analytics commit. | Revert on any hit. The audit list lives in [04-qa-and-before-after.md](./04-qa-and-before-after.md). |
| R13 | Visual regression against the accepted `r09` baseline | Medium | OPEN, with known drift | Run `node cook/capture.mjs` and diff against `cook/stills/r09/` before accepting any visual change. | [07-ui-overhaul.md](./07-ui-overhaul.md) §1.4 records three **deliberate** drifts — the language set, the assistant identity and the mode descriptions — so a diff will show them and they are not regressions. Record the expected diffs in the capture allowlist rather than reverting them. |
| R14 | Playwright undeclared → clean-machine CI failure | Low | **CLOSED** | `playwright` is a pinned devDependency at `1.65.2` in `package.json`, and `npm test` / `npm run test:gate1` run `tests/verify-all.mjs`, which drives the browser gates. | None needed. |
| R15 | Dual deploy target silently breaks AI | Medium | **PARTIAL** | `freebuff-sites-build/` — the static second target with no `/api` routes — has been deleted. Vercel is the only deploy target inside this repository. | Add a smoke test asserting `/api/llm/chat/completions` responds on every deploy target. See R16 for the half that a commit cannot close. |
| R16 | **A live Cloudflare Worker may still be serving the old static-only build** | Medium | **OPEN — operator action** | No Cloudflare configuration exists anywhere in this repository: no `wrangler.toml`, no `_routes.json`, no worker script. Any Worker is therefore configured entirely outside the repo and cannot be retired by a code change. `/freebuff-sites-build/` is still listed in `.gitignore:36` even though the directory is gone, and a gitignored static archive `site.zip` (191,848 bytes) sits at the repo root. | An operator must enumerate every hostname still pointing at the Worker, repoint or retire it, and confirm `/api/llm/chat/completions` answers on the surviving target. Until then, treat Vercel as the only supported URL and say so in release notes — a visitor on the old hostname gets a bundle with no `/api` routes, so AI and voice fail silently and nothing tells them which surface is authoritative. |
| R17 | Applying the RLS hardening removes the admin dashboard's cloud rows | High | OPEN — expected consequence | `/admin` authenticates against a hard-coded credential in `src/lib/auth.tsx`, **not** Supabase Auth, and reads and writes `lawyer_applications` with the publishable anon key. Those requests carry no `auth.uid()`, so `is_admin()` returns false: `fetchCloudApplications()` returns zero rows and `pushStatus()` receives HTTP 403. Real admin access needs a Supabase Auth session plus a `profiles` row with `role = 'admin'` — plan action 27. | This is the intended outcome of the migration, not a regression. Apply the migration when the admin path is ready to move, not before; until then the panel shows this browser's local copy only. |
| R18 | The proxy rate limit is per-instance and best-effort | Medium | OPEN | The token bucket lives inside a single warm serverless instance. Vercel runs many instances in parallel and recycles them, and a cold start resets the bucket. `api/_lib/guard.js` documents this itself: the limit is abuse dampening, **not** a billing control. A durable shared store is the real fix. | Set hard spend caps at the LLM and Cartesia providers so the worst case is a bill, not an outage. |
| R19 | `src/lib/flags.ts` has no consumers | Low | OPEN | The module is correct and complete — four flags, a `?flag=name=1` query override, and the `navigator.webdriver` kill-switch — but nothing in `src/` imports it. A flag can be switched on and change nothing. | Treat a flag as a record of intent until a consumer exists. The four flagged features (3D hero, citations, voice waveform, composer suggestions) are plan actions 16, 18, 19 and 20. |
| R20 | `index.html` `theme-color` still carries the pre-split background value | Low | OPEN | `index.html:11` uses `#070706`; `src/styles/tokens.css` now sets `--bg: #131311`. The browser chrome colour therefore disagrees with the page background. | Cosmetic only. Align it when plan action 14 touches `index.html`. |

### 2.1 The two rows that need an operator, not a commit

R1 and R16 are the only rows in this register that cannot be closed by writing code:

1. **Apply `supabase/migrations/20261211090000_applications_rls_hardening.sql`.** The file is
   complete and reviewed; nothing has run it. Until it runs, the open `anon` policies are live
   on a table holding full name, email, phone, Bar Council enrolment number, city, practice
   area, years of experience, languages, courts, fee and bio.
2. **Retire or repoint any live Cloudflare Worker.** The repo no longer contains the second
   deploy target, but a Worker deployed from outside the repo would keep serving the old
   static-only build indefinitely.

---

## 3. External dependencies

| Dependency | Used for | Where it is configured | Failure mode | Fallback |
|---|---|---|---|---|
| LLM gateway — `STARTUP_API_BASE` (default `https://startupapi.io/v1`), key `STARTUP_API_KEY` | Chat completions through `api/llm/chat/completions.js` | Server env; read by the route and by `vite.config.ts` for the dev/preview proxy | 5xx, timeout, latency, quota | Secondary endpoint, then offline legal content |
| Secondary chat endpoint — default hosted fallback, override with `VITE_LLM_FALLBACK_URL` | Second tier of the degradation chain | `src/lib/chatApi.ts` | Outage | `buildOfflineFallback()` — no network at all |
| Cartesia TTS / STT — `CARTESIA_API_BASE` (default `https://api.cartesia.ai`), key `CARTESIA_API_KEY` | Voice | `api/cartesia/tts/bytes.js`, `api/cartesia/stt.js` | Outage, quota | Browser `speechSynthesis` with a deterministic watchdog for TTS; browser speech recognition / `MediaRecorder` for STT |
| Supabase project — `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | `lawyer_applications` only | `src/lib/supabaseRest.ts`; **no bundled fallback** | Missing env, rate limit, outage | Local browser copy; the app reports the cloud as offline |
| Vercel | Hosting and the three Node functions at `maxDuration: 60` | `vercel.json` | Deploy or runtime failure | None in-repo; the static-`dist` browser gate still proves the offline path |
| Google Fonts — `Instrument Serif`, `Plus Jakarta Sans`, `JetBrains Mono`, plus `Inter` as a stack fallback | All three type roles | `index.html:13-18`, render-blocking with `preconnect` and `&display=swap` already present; `--font-sans` is `'Plus Jakarta Sans', 'Inter', system-ui, 'Segoe UI', sans-serif` | Blocked or slow | The system font stack behind `--font-sans` |
| npm registry | `playwright` (declared, pinned `1.65.2`); `three` and `@supabase/supabase-js` (planned, **not** declared) | `package.json`, `package-lock.json` | Install or CI failure | Pin exact versions. Adopting `@supabase/supabase-js` needs an explicit ADR, because `supabaseRest.ts` deliberately avoids the SDK. |

Fallbacks in one line, as the plan states them: offline legal-content fallback for the LLM,
browser `speechSynthesis` for TTS, browser speech recognition for STT, `localStorage` /
IndexedDB for Supabase, and the system font stack for fonts.

### 3.1 Environment surface

Everything below is environment-only; `.env.example` documents the set and `.env.local` is
gitignored.

| Variable | Scope | Required? |
|---|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | client | Yes — no bundled fallback |
| `STARTUP_API_KEY`, `CARTESIA_API_KEY` | server | Yes |
| `STARTUP_API_BASE`, `CARTESIA_API_BASE` | server | No — built-in defaults |
| `VITE_LLM_API_URL`, `VITE_LLM_FALLBACK_URL`, `VITE_LLM_MODEL_WAKIL_PRO` / `_WAKIL_NORMAL` / `_WAKIL` | client | No — built-in defaults |
| `VITE_FLAG_*` | client | No |
| `ALLOWED_ORIGINS`, `REQUIRE_API_AUTH` | server | No — and **both are off by default** |

`npm run check:env` (`scripts/check-env.mjs`) verifies the four required names
(`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `STARTUP_API_KEY`, `CARTESIA_API_KEY`),
exits non-zero listing what is missing, and never prints a value. It is deliberately **not**
wired into `build` or `prebuild`. It does not check `REQUIRE_API_AUTH`, `ALLOWED_ORIGINS` or
the `VITE_FLAG_*` names, and `.env.example` does not document them either.

---

## 4. Open operator actions

Three items are closed by a human with access to infrastructure, not by a commit:

1. Apply the RLS hardening migration and treat the existing applicant rows as a data
   incident (R1).
2. Retire or repoint any live Cloudflare Worker still serving the old static-only build
   (R16).
3. Decide whether the three proxies should stop accepting anonymous callers, and if so set
   `REQUIRE_API_AUTH=true` and `ALLOWED_ORIGINS` in the Vercel project (R2).

---

## 5. What the plan got wrong

| Plan claim | The worktree |
|---|---|
| The `lawyer_applications` RLS hole is open and unmitigated. | The replacement migration exists and is complete; it simply has not been applied. The risk is now an operator step, not an authoring step. |
| `api/**` is unauthenticated, unrate-limited, uncapped, unvalidated, unlogged, and duplicates `readRaw()`. | All of that is provided by `api/_lib/guard.js` and `api/_lib/proxy.js` with a single shared `readRaw()`. The residual risk is narrower and different: auth is opt-in and off by default, the origin allowlist is opt-in, and the rate limit is a per-instance best-effort bucket. |
| Playwright is undeclared, so a clean machine fails CI. | Closed — `playwright` is pinned at `1.65.2` and the browser gates run from `tests/verify-all.mjs`. |
| `freebuff-sites-build/` is a second deploy target that silently breaks AI. | The directory is deleted. The remaining exposure is a live Cloudflare Worker outside the repo (R16). |
| The Google Fonts stylesheet has no `display=swap`. | It already carries `&display=swap`. Only pruning, self-hosting and `preload` remain. |
| Streaming jank is unmitigated. | The debounced dirty-case write with a `pagehide` / `visibilitychange` flush has landed; the rest of the rendering work is open. |

The full set of plan corrections, including the ones that do not touch this register, is in
[05-architecture-map.md](./05-architecture-map.md) §12.

---

## 6. Where to go next

- The map this register protects: [05-architecture-map.md](./05-architecture-map.md)
- The ranked work, with what has landed and what is still open:
  [09-prioritized-action-list.md](./09-prioritized-action-list.md)
- The design-language brief and the `r09` drift record:
  [07-ui-overhaul.md](./07-ui-overhaul.md)
