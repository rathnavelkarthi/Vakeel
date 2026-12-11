# Vakkel — Architecture Map

**Verified against the worktree on 2026-12-11.** Every file path, line count and
behaviour below was read from the current tree, not copied from the plan. Where the
plan and the worktree disagree, the worktree wins and the difference is recorded in
[§12 Corrections to the plan](#12-corrections-to-the-plan).

Companion documents:

- [08-risks-and-dependencies.md](./08-risks-and-dependencies.md) — what can break this map, and what it depends on.
- [09-prioritized-action-list.md](./09-prioritized-action-list.md) — the ranked work that changes this map.
- [01-research-and-competitors.md](./01-research-and-competitors.md) — the visual reference board (see its stale-doc banner).
- [02-audit-and-strategy.md](./02-audit-and-strategy.md) — design audit and brand strategy.
- [03-design-system-and-copy.md](./03-design-system-and-copy.md) — design tokens and copy (see its stale-doc banner).
- [04-qa-and-before-after.md](./04-qa-and-before-after.md) — QA, accessibility and the duplicate-React incident.

---

## 1. Stack at a glance

| Layer | Choice | Evidence |
|---|---|---|
| UI runtime | React 19.1 + react-dom 19.1, `StrictMode` root | `package.json`, `src/main.tsx` |
| Bundler | Vite 6.3 with a hand-written `manualChunks` | `vite.config.ts:35-54` |
| Routing | `react-router-dom` 7.6, `BrowserRouter` | `src/App.tsx:2,192` |
| Motion | `framer-motion` 12.12 | `package.json` |
| Icons | `lucide-react` | `package.json` |
| Command palette | `cmdk` | `src/components/CommandPalette.tsx` |
| Toasts | `sonner` (mounted in `App.tsx`, not the local `Toast.tsx`) | `src/App.tsx:3,194` |
| Tooltips / primitives | `@base-ui/react`, `@number-flow/react`, `clsx` | `package.json` |
| Native shell | Capacitor 6.2, Android only | `capacitor.config.ts`, `android/` |
| Database | Supabase Postgres, reached over raw PostgREST | `src/lib/supabaseRest.ts` |
| Server functions | Vercel Node functions, `maxDuration: 60` | `vercel.json`, `api/**` |
| Language | TypeScript 5.8, `strict`, `noUnusedLocals`, `noUnusedParameters` | `tsconfig.json` |

**Product constraints that are deliberate, not gaps:** the product is Android-only,
and the interface ships in English and Tamil only (`src/lib/i18n.ts:1` —
`export type LanguageMode = 'English' | 'Tamil'`). Both are enforced by
`tests/static-hygiene.test.mjs`, which scans `index.html` and `src/**` for a fixed
list of banned strings. A third locale is a Phase 2 decision, not a defect.

---

## 2. Entry point and routing

`src/main.tsx` is 15 lines: it imports the five stylesheets in a fixed order
(`tokens.css` → `base.css` → `primitives.css` → `app.css` → `landing.css`) and
renders `<App />` inside `StrictMode`.

`src/App.tsx` (240 lines) owns the router, the toast host, the command palette, a
class error boundary, and one `Suspense` boundary with a shared `PageFallback`.

| Route | Element | Loading |
|---|---|---|
| `/` | `LandingPage` | **eager** (`src/App.tsx:6`) |
| `/login`, `/signup`, `/forgot-password` | `AuthPage` with `initialMode` | lazy |
| `/onboarding` | `OnboardingPage` | lazy |
| `/profile-setup` | `ProfileSetupPage` | lazy |
| `/app`, `/ask` | `AskPage` | lazy |
| `/app/chat`, `/app/chat/:caseId` | `ChatPage` | lazy |
| `/chat` | redirect → `/app/chat` | — |
| `/app/search-law` | `SearchLawPage` | lazy |
| `/search-law` | redirect → `/app/search-law` | — |
| `/app/advocates` | `AdvocatesPage` | lazy |
| `/advocates` | redirect → `/app/advocates` | — |
| `/advocates/join` | `LawyerSignupPage` | lazy |
| `/lawyer-signup` | redirect → `/advocates/join` | — |
| `/admin` | `AdminRoute` → `AdminPage` | lazy |
| `*` | redirect → `/` | — |

Two structural facts worth knowing before touching this file:

1. **`CommandPalette` and `LandingPage` are the only eager imports**
   (`src/App.tsx:5-6`). The 2,055-line landing page therefore ships inside the entry
   chunk. Every other page is behind `React.lazy`.
2. **`AdminRoute` is not a security boundary.** It reads `isAdmin` from the auth
   context (`src/App.tsx:183-187`) and that value is a client-side flag — see
   [§9 Data-layer reality](#9-data-layer-reality).

---

## 3. Component groups

All paths are relative to `src/components/`. Line counts are current.

| Group | Files | Notes |
|---|---|---|
| Shell / chrome | `AppShell.tsx` (896 L), `BrandMark.tsx` (43 L), `Toast.tsx` (15 L), `CommandPalette.tsx` (204 L) | `AppShell` root carries `data-language-mode` (`AppShell.tsx:178`) and imports `../styles/app.css` as a side effect (`AppShell.tsx:30`). `CommandPalette` listens for the `vakeel:open-command` event and is opened from the shell. |
| Ambient / brand | `AmbientBackdrop.tsx` (55 L), `AiPulseOrb.tsx` (23 L) | `AmbientBackdrop` has three variants (`hero`, `workspace`, `auth`); the `workspace` variant owns `data-testid="chat-page-bg"` with an inline layered background (`AmbientBackdrop.tsx:17-33`) that the E2E suite asserts on. |
| Content | `MarkdownRenderer.tsx` (553 L) | Hand-rolled parser plus `DraftBlockCard` / `CodeBlockCard`. Both cards call `useAuth()` and `getTranslations()` on every render. |
| Motion | `MotionPrimitives.tsx` (118 L), `SpotlightCard.tsx` (100 L) | `LivePromptHint` drives a 34 ms `setInterval` (≈ 29 Hz) that calls `setCharCount` per tick (`MotionPrimitives.tsx:29-43`). `SpotlightCard` calls `getBoundingClientRect()` inside `onMouseMove` (`SpotlightCard.tsx:33-38`). |
| Voice | `VoiceAgentModal.tsx` (1,850 L) | The largest component in the tree. Owns mic capture, barge-in, TTS playback and a React-state waveform. |
| Admin | `admin/LawyerApplicationPanel.tsx` (502 L), `admin/LawyerRequestPanel.tsx` (472 L) | `scoreAdvocate` lives in this group. |
| Open-source primitives (10) | `open-source/AnimatedNumber.tsx` (31 L), `BaseUiTooltip.tsx` (36 L), `BorderBeam.tsx` (56 L), `ClickSpark.tsx` (109 L), `DotPattern.tsx` (56 L), `Magnetic.tsx` (58 L), `Marquee.tsx` (39 L), `ScrollProgressLine.tsx` (35 L), `SplitTextReveal.tsx` (52 L), `WakilModeMenu.tsx` (122 L) | All read `useReducedMotion()`. `ClickSpark` is the only existing `<canvas>`. `BorderBeam` is reduced-motion gated (`BorderBeam.tsx:20-22`) but its `rotate: 360` animation still runs with `repeat: Infinity` and no viewport or `document.hidden` gate. |

### 3.1 Components that carry a test contract

`tests/browser-e2e.test.mjs` asserts on specific DOM facts. Any refactor must
preserve them:

- `data-testid="chat-page-bg"` must stay visible with a non-`none` background image.
- The chat composer must keep the **first** `textarea` and the **first**
  `button[type=submit]` in the DOM.
- `role="log"` must remain the single log region.
- `streaming-indicator`, `msg-copy`, `msg-listen`, `msg-regen`, `msg-thumb-up`,
  `msg-thumb-down` test ids must survive.
- Audio mocks implement only `getFloatTimeDomainData` and
  `getByteTimeDomainData`; new waveform code must not call
  `getFloatFrequencyData`.
- The suite asserts zero console errors and zero page errors, so no fallback path
  may `console.error`.

---

## 4. Pages

All paths are relative to `src/pages/`.

| Page | Lines | Notes |
|---|---|---|
| `LandingPage.tsx` | 2,055 | Ten sections, heavy inline styling, no `useMemo`. Eagerly imported, so it is in the entry chunk. |
| `ChatPage.tsx` | 1,490 | Imports `VoiceAgentModal` **statically** (`ChatPage.tsx:43`), so the largest component is pulled into the chat chunk. Re-parses every message's markdown per streamed token. |
| `AdminPage.tsx` | 1,315 | Reads and writes `lawyer_applications` through the anon key. See [§9](#9-data-layer-reality). |
| `AdvocatesPage.tsx` | 1,034 | Marketplace surface. Every change is re-audited against the Rule 36 banned-string list. |
| `AuthPage.tsx` | 1,021 | Login / signup / recover, including demo and admin credential paths. |
| `SearchLawPage.tsx` | 976 | Statically imports `src/data/ipc-sections.json` (`SearchLawPage.tsx:13`) — 328,291 bytes inlined into the route chunk. |
| `LawyerSignupPage.tsx` | 739 | Public applicant form; the only page that writes to the cloud. |
| `AskPage.tsx` | 631 | The `/app` entry surface. |
| `OnboardingPage.tsx` | 573 | |
| `ProfileSetupPage.tsx` | 317 | |

### 4.1 Largest files in the tree

The plan called out "five god-files". The tree now has **eight** files over 1,000
lines:

| File | Lines |
|---|---|
| `src/pages/LandingPage.tsx` | 2,055 |
| `src/components/VoiceAgentModal.tsx` | 1,850 |
| `src/pages/ChatPage.tsx` | 1,490 |
| `src/styles/landing.css` | 1,436 |
| `src/pages/AdminPage.tsx` | 1,315 |
| `src/lib/auth.tsx` | 1,093 |
| `src/pages/AdvocatesPage.tsx` | 1,034 |
| `src/pages/AuthPage.tsx` | 1,021 |

---

## 5. Client library layer

All paths are relative to `src/lib/`.

| File | Lines | Responsibility |
|---|---|---|
| `auth.tsx` | 1,093 | The single `AuthProvider` / `useAuth()` context. Owns identity, cases, messages, lawyer requests, language mode and case persistence. |
| `i18n.ts` | 830 | `LanguageMode` (`'English' \| 'Tamil'`), `getTranslations()`, speech and Cartesia language codes (`en-IN` / `ta-IN`, `en` / `ta`). |
| `chatApi.ts` | 663 | `WAKIL_MODES`, `buildSystemPrompt`, `extractIndianCitations`, `buildOfflineFallback`, the 3-tier degradation chain and the SSE reader. |
| `database.types.ts` | 516 | Generated Supabase `Database` type. Types `advocates`, `case_documents`, `case_messages`, `cases`, `lawyer_requests`, `profiles`, plus `is_admin` and `owns_case`. It does **not** type `lawyer_applications`. |
| `chatHelpers.ts` | 514 | Preparation checklist, attached-file reading, and the `useVoiceDictation` hook (MediaRecorder plus browser speech recognition). |
| `cartesiaApi.ts` | 427 | Cartesia TTS/STT calls, voice selection, and the browser `speechSynthesis` fallback with a deterministic watchdog. |
| `lawyerApplications.ts` | 330 | The only cloud write path. Owns the applicant capability token. |
| `legalScope.ts` | 252 | Scope guard: classifies input as `legal`, `greeting`, `lawyer-request`, `followup` or `off-topic`, and returns the bilingual refusal message. |
| `supabaseRest.ts` | 121 | Hand-rolled PostgREST client. No `@supabase/supabase-js` dependency anywhere in the project. |
| `nativeBridge.ts` | 115 | Typed wrapper over `window.__vakeelNativeApi` and the `vakeel:native-api` event. |
| `flags.ts` | 108 | Runtime feature flags. See [§5.1](#51-feature-flags). |

### 5.1 Feature flags

`src/lib/flags.ts` resolves four flags — `threeHero`, `chatCitations`,
`voiceWaveform`, `composerSuggestions` — once at import time from
`VITE_FLAG_*` environment variables, with a `?flag=name=1` query override
(comma-separated and repeatable). `flagEnabled()` additionally returns `false`
whenever `navigator.webdriver === true`, so automation can never switch a risky
slice on.

It is a plain module constant, deliberately not a React provider, so `src/App.tsx`
never has to change to read a flag.

**Current state: nothing imports `src/lib/flags.ts`.** The module exists and is
correct, but no feature consumes it yet — the 3D hero, the citations sidebar, the
RAF waveform and the composer suggestions are all still open work
([09-prioritized-action-list.md](./09-prioritized-action-list.md), actions 16, 18,
19, 20).

---

## 6. API routes

Three Vercel Node functions under `api/`, all `POST`-only, all capped at
`maxDuration: 60` by `vercel.json`. Two shared modules under `api/_lib/` are
import-only — Vercel never exposes a path segment that starts with `_`.

### 6.1 Route files

| Route | File | Upstream | Body cap | Rate limit | Upstream timeout |
|---|---|---|---|---|---|
| `POST /api/llm/chat/completions` | `api/llm/chat/completions.js` (86 L) | `${STARTUP_API_BASE}/chat/completions` | 64 KB | 20 / min / IP | 60 s |
| `POST /api/cartesia/tts/bytes` | `api/cartesia/tts/bytes.js` (67 L) | `${CARTESIA_API_BASE}/tts/bytes` | 8 KB | 30 / min / IP | 30 s |
| `POST /api/cartesia/stt` | `api/cartesia/stt.js` (69 L) | `${CARTESIA_API_BASE}/stt` | 4 MB | 30 / min / IP | 30 s |

The chat route forces `stream: true` on the upstream payload and pipes the SSE
body through byte-for-byte with `Cache-Control: no-cache, no-transform` and
`X-Accel-Buffering: no`. The TTS route buffers the full audio response — there is
no streaming TTS path yet. The STT route forwards the raw multipart body and the
caller's content type unchanged.

### 6.2 Shared guard — `api/_lib/guard.js` (208 L)

`guardRequest()` runs five checks in cost order, reading the body last so a
rejected caller can never make the function buffer a payload:

1. **Method** — anything but `POST` → `405` with `Allow: POST`.
2. **Origin** — `403` when an `Origin` header is present and not allow-listed.
   Requests with **no** `Origin` header are always allowed, because the Capacitor
   Android app and server-to-server callers send none. The allowlist is opt-in:
   with `ALLOWED_ORIGINS` unset the check is not enforced at all.
3. **Rate limit** — in-memory per-IP, per-route token bucket → `429` with
   `Retry-After`.
4. **Optional auth** — Supabase JWT verification against `${SUPABASE_URL}/auth/v1/user`
   → `401`. **Off by default**; it only rejects when `REQUIRE_API_AUTH` is exactly
   `'true'`, so guest access keeps working. When auth is demanded but Supabase is
   not configured the guard fails closed with `500`.
5. **Body size** — `413` when the streamed byte count passes the route's cap.

Two limitations are documented in the file itself and are worth repeating:

- The token bucket lives inside a single warm serverless instance. Vercel runs many
  instances in parallel and recycles them, so the limit is **best-effort abuse
  dampening, not a billing control**. A caller spread across instances can exceed
  the nominal rate, and a cold start resets the bucket. Real enforcement needs a
  durable shared store.
- Because auth is opt-in, the routes are still reachable by anyone who can reach
  the deployment until `REQUIRE_API_AUTH=true` is set in the Vercel project.

### 6.3 Shared proxy — `api/_lib/proxy.js` (268 L)

- `readRaw(req, maxBytes)` — single shared body reader (the per-route duplicate is
  gone). It counts bytes while streaming, so an oversized upload is rejected
  without ever being held in memory, and it preserves the cases where Vercel's Node
  runtime has already parsed `req.body`.
- `linkClientAbort()` — aborts the upstream when the client really disconnects. It
  deliberately distinguishes a real disconnect from the `close` event that fires
  the moment the request body is fully consumed.
- `proxyJson()` — forwards and relays status, content type and body, answering
  `502` with `{ error: 'Upstream request failed: <message>' }` on failure.
- `proxyStream()` — the SSE relay. The read loop is wrapped in `try/catch`, so a
  dying upstream or an aborted client ends the response instead of throwing.
- `logUsage()` — one structured JSON line per request to stdout. Only counters are
  logged; keys, `Authorization` headers, cookies, request bodies and response
  bodies are never passed in.

---

## 7. Integrations

| Integration | How it is reached | Notes |
|---|---|---|
| **Supabase** | Raw PostgREST via `src/lib/supabaseRest.ts` | `cloudSelect` / `cloudInsert` / `cloudUpdate` / `cloudPing`. 8-second `AbortController` timeout; every call fails soft so the app falls back to the local browser copy. No `@supabase/supabase-js` anywhere. |
| **Supabase Auth** | Not used by the client | Referenced only by `api/_lib/guard.js` for the opt-in JWT check and by the unused schema in `supabase/migrations/`. |
| **LLM gateway** | `STARTUP_API_BASE` (default `https://startupapi.io/v1`) through `api/llm/chat/completions.js` | Three-tier degradation in `chatApi.ts`: proxy → env-overridable fallback endpoint → offline legal-content fallback. |
| **Cartesia** | `CARTESIA_API_BASE` (default `https://api.cartesia.ai`) through the two Cartesia routes | TTS and STT. Browser fallbacks: `speechSynthesis` for TTS (with a watchdog), `SpeechRecognition` / `MediaRecorder` for STT. |
| **Capacitor / Android** | `capacitor.config.ts` (`appId: in.vakeelapp.app`, `webDir: dist`, `androidScheme: https`) | Two Java `@JavascriptInterface` bridges are injected in `android/app/src/main/java/in/vakeelapp/app/MainActivity.java:60-61`: `VakeelNativeSpeech` → `window.__vakeelNativeSpeech`, and `VakeelNativeApi` → `window.__vakeelNativeApi`. `src/lib/nativeBridge.ts` is the typed client for the latter. |
| **Vercel** | `vercel.json` | Framework `vite`, output `dist`, `api/**/*.js` at `maxDuration: 60`, and an SPA rewrite that excludes `/api/`. |
| **Google Fonts** | `index.html:13-18` | Render-blocking `<link rel="stylesheet">` with `preconnect` hints and `&display=swap` already present. Not self-hosted, no `preload` for the primary weight. |

### 7.1 Configuration and secrets

Everything below is environment-only. There is no bundled fallback for the Supabase
pair, so a build without them runs against the local browser copy and reports the
cloud as offline.

| Variable | Scope | Read by |
|---|---|---|
| `VITE_SUPABASE_URL` | client | `src/lib/supabaseRest.ts:15` |
| `VITE_SUPABASE_ANON_KEY` | client | `src/lib/supabaseRest.ts:17` |
| `VITE_LLM_API_URL` | client (optional) | `src/lib/chatApi.ts:176-179` |
| `VITE_LLM_FALLBACK_URL` | client (optional) | `src/lib/chatApi.ts:180-183` |
| `VITE_LLM_MODEL_WAKIL_PRO` / `_WAKIL_NORMAL` / `_WAKIL` | client (optional) | `src/lib/chatApi.ts:33-55` |
| `VITE_FLAG_*` | client (optional) | `src/lib/flags.ts:41-43` |
| `STARTUP_API_KEY`, `STARTUP_API_BASE` | server | `api/llm/chat/completions.js:13-14`, `vite.config.ts` |
| `CARTESIA_API_KEY`, `CARTESIA_API_BASE` | server | `api/cartesia/*.js`, `vite.config.ts` |
| `ALLOWED_ORIGINS`, `REQUIRE_API_AUTH` | server (optional) | `api/_lib/guard.js` |

`.env.example` documents all of them; `.env.local` is gitignored.
`npm run check:env` (`scripts/check-env.mjs`) verifies the four required variables
are present and exits non-zero with the missing names, without ever printing a
value. It is deliberately **not** wired into `build` or `prebuild`.

---

## 8. Styles

`src/styles/global.css` no longer exists. The layer is now five files, imported in
this fixed order from `src/main.tsx`:

| File | Lines | Role |
|---|---|---|
| `tokens.css` | 80 | The complete design-token `:root` block: surfaces, paper surfaces, ink, accents, semantic status, hairlines, typography, type scale, spacing, radii and motion. |
| `base.css` | 67 | Document-level resets and defaults. |
| `primitives.css` | 625 | Shared component primitives. |
| `app.css` | 889 | Application shell styles; also imported as a side effect by `AppShell.tsx`. |
| `landing.css` | 1,436 | Landing-page-only styles. |

Two things to know about this layer:

- **The inline-style debt is still there.** `tests/static-hygiene.test.mjs` now
  runs an inline raw-colour **ratchet** over every `.tsx` file under `src/`: raw
  hex and raw `rgb()` / `rgba()` literals inside `style={{ ... }}` object literals
  are counted per file, and a file fails only when its count **exceeds** the
  ceiling recorded in `tests/inline-color-baseline.json`. Files absent from the
  baseline have a ceiling of zero. `src/components/Toast.tsx`,
  `src/components/open-source/AnimatedNumber.tsx` and
  `src/components/open-source/ClickSpark.tsx` are allow-listed outright. Lowering
  an entry locks the improvement in; `node tests/static-hygiene.test.mjs
  --update-baseline` regenerates the file.
- **Seven `backdrop-filter` declarations remain** — three in `primitives.css`, three
  in `app.css`, one in `landing.css` (plus its `-webkit-` twin). The landing
  floating nav uses `blur(20px)`.

`docs/03-design-system-and-copy.md` documents this token layer but its values and
its file path are out of date — see that file's stale-doc banner.

---

## 9. Data-layer reality

**This is the single most important section of this map.** The schema and the
client are two different systems, and only one of them is live.

### 9.1 What the schema defines

`supabase/migrations/20261210120000_init_schema.sql` defines a complete,
RLS-hardened Postgres schema:

| Object | Kind | Notes |
|---|---|---|
| `public.profiles` | table | Keyed to `auth.users`; `handle_new_user()` trigger creates the row on signup. |
| `public.cases` | table | Owned by `profiles`; index on `(user_id, updated_at desc)`. |
| `public.case_messages` | table | Index on `(case_id, created_at)`. |
| `public.case_documents` | table | Index on `(case_id)`. |
| `public.advocates` | table | Index on `(practice_area, city)`. |
| `public.lawyer_requests` | table | Status/created index plus a partial unique index keeping one open request per case. |
| `public.is_admin()` | function | `security definer`; reads `profiles` without tripping its own RLS. |
| `public.owns_case(uuid)` | function | Ownership check used by the child-table policies. |

Every table has RLS enabled, and every policy is scoped to `auth.uid()` or
`public.is_admin()`. `src/lib/database.types.ts` contains generated types for all
six tables and both functions.

### 9.2 What the client actually uses

**The client does not use any of it.** No page, hook or library reads or writes
`profiles`, `cases`, `case_messages`, `case_documents` or `lawyer_requests` through
PostgREST. `src/lib/supabaseRest.ts` exists and works, but the only table the
application writes to is `lawyer_applications`.

Concretely, in the running application:

- **Identity is local.** `src/lib/auth.tsx` keeps a `UserAccount[]` array in
  `localStorage` under the users key, and each record carries a `password` field.
  **Those passwords are stored in plaintext.** `getStoredUsers()` seeds a demo user
  and an admin user with literal credentials (`auth.tsx:120-162`), and
  `login(email, password)` compares against that array. There is no hashing, no
  server round-trip and no session token.
- **`isAdmin` is a client-side flag.** It is read straight off the auth context in
  `AdminRoute` (`src/App.tsx:183-187`). Anyone who can set that value in their own
  browser can reach `/admin`. It is a demo affordance, not an authorization
  control.
- **Cases and messages are local.** They are serialised to `localStorage` under the
  cases key. Persistence is debounced: `flushCases()` compares a per-case
  serialisation cache so an unchanged case is never re-stringified and an unchanged
  list is never written at all, the write is deferred by an idle timer while a
  stream is in flight, and it is flushed on `pagehide` and on
  `visibilitychange` → `hidden` (`auth.tsx:274-395`).
- **Only `lawyer_applications` reaches the cloud.** `src/lib/lawyerApplications.ts`
  owns that path.

### 9.3 The one cloud table

`public.lawyer_applications` holds applicant PII: full name, email, phone, Bar
Council enrolment number, city, practice area, years of experience, languages,
courts, fee and bio.

The original migration (`20261210130000_lawyer_applications.sql`) granted `anon`
blanket `select` and `update` with `using (true)`. Because the publishable anon key
is in the browser bundle, any visitor could read every applicant and patch any
row's status or note with no login and no audit trail.

`supabase/migrations/20261211090000_applications_rls_hardening.sql` closes that:

- Drops `applications: read` and `applications: review`.
- Adds `applications: admin read` and `applications: admin review`, both
  `authenticated`-only and gated on `public.is_admin()` (the update policy gates
  both `using` and `with check`, and still constrains the status enum).
- Leaves `applications: public apply` untouched, because the public signup form has
  no login and must keep inserting `status = 'NEW'` rows.
- Revokes `update` from `anon` entirely.
- Adds an `application_token uuid not null default gen_random_uuid()` column with a
  unique index, and an `applications: applicant read own` policy that matches a row
  only when the caller presents the matching `x-application-token` request header.
  The comparison is done as text so a malformed header cannot raise a cast error
  that would abort the insert being evaluated.
- Re-grants `select` to `anon` deliberately and narrowly: PostgreSQL requires
  `SELECT` privilege for `INSERT ... RETURNING`, and `cloudInsert()` always sends
  `Prefer: return=representation`, so revoking the privilege outright would turn
  every public signup into an HTTP 403 and silently drop the submission. The
  privilege alone grants nothing, because RLS is on and the only anon `SELECT`
  policy matches a row solely on a presented token.

**This migration is written but has not been applied to any database.** Until an
operator runs it, the open policies are still live. Applying it is an operator
step, tracked in [09-prioritized-action-list.md](./09-prioritized-action-list.md)
action 1.

### 9.4 Two consequences of the hardening, stated plainly

Both are recorded in the migration header itself and both are real:

1. **The browser-only admin dashboard loses its cloud rows.** `/admin`
   authenticates against a hard-coded credential in `src/lib/auth.tsx`, not
   Supabase Auth, and it reads and writes `lawyer_applications` with the
   publishable anon key. Those requests carry no `auth.uid()`, so `is_admin()`
   returns false: `fetchCloudApplications()` returns zero rows and the panel shows
   only this browser's local copy, and `pushStatus()` receives HTTP 403 so the
   review buttons update local state but no longer reach the database. That is the
   intended outcome, not a regression. Real admin access needs a Supabase Auth
   session with a `profiles` row whose `role = 'admin'`.
2. **The migration's own description of the public signup form is now stale.** The
   header says `pushApplication()` returns `null` and the app reports the cloud as
   offline. That was true before the client change. `src/lib/lawyerApplications.ts`
   now generates a v4 UUID from the platform CSPRNG, sends it as `application_token`
   in the POST body, sends the matching `x-application-token` header on the insert
   and on any later read, and persists the token in `localStorage` so a returning
   applicant can re-read their own row. If no CSPRNG is available it stays
   local-only rather than sending a guessable token. The migration file itself has
   not been edited.

---

## 10. Test and verification surface

`npm test` runs `tests/verify-all.mjs` (74 lines). `npm run test:gate1` adds the
build and APK gates. `npm run typecheck` is `tsc --noEmit`.

| Gate | What it does |
|---|---|
| 1. Static hygiene | `tests/static-hygiene.test.mjs` — banned strings in `index.html` and `src/**`, plus the inline raw-colour ratchet against `tests/inline-color-baseline.json`. |
| 2. Legal scope & i18n | `tests/legal-scope.test.mjs` — scope-guard classification and translation shape. |
| 3. Challenger regressions | `tests/challenger-regressions.test.mjs` — MediaStream leaks, native-STT retry, regenerate duplication. |
| 4. Typecheck & build | `--with-build` / `--gate1` only: `tsc --noEmit` then `npm run build`. |
| 5. Playwright E2E | `tests/browser-e2e.test.mjs` against `vite preview` on port **4173**. |
| 6. Playwright smoke | The same suite against a plain static server over `dist/` on port **4174**, with no `/api/*` proxies — this is what proves the offline path. |
| 7. Android APK | `--with-apk` / `--gate1` only: `tests/apk-verify.test.mjs`, which asserts the `appId` and inspects the built APK. |

Playwright is a pinned devDependency at `1.65.2`. `tests/lib/tsLoader.mjs` is a
small helper used to import TypeScript sources from the Node test runner.

There is **no** bundle-size or frame-time gate. `tests/bundle-budget.test.mjs`
does not exist.

---

## 11. Build and deploy

- `npm run build` is `tsc -b && vite build`; output is `dist/`.
- `vite.config.ts` splits chunks by hand: `vendor-react` for
  `react` / `react-dom` / `scheduler`, `vendor-motion` for `framer-motion`, plus
  router and icon vendor chunks. The `vendor-react` regex does **not** match
  `react-reconciler` — this is why the project uses vanilla `three` rather than a
  React reconciler-based 3D library (see `docs/04-qa-and-before-after.md`).
- The dev and preview servers proxy `/api/llm` and `/api/cartesia` to the upstream
  gateways, so the same paths work locally and on Vercel.
- **Vercel is the single deploy source of truth.** The second deploy target
  (`freebuff-sites-build/`, a static build with no `/api` routes) has been deleted
  from the repo. A live Cloudflare Worker may still be serving the old static-only
  build from outside this repository — that is an open operator action and is
  tracked as a risk in
  [08-risks-and-dependencies.md](./08-risks-and-dependencies.md).
- `android/app/src/main/assets/public/` still contains a **stale** built bundle
  (`index-*.js`, `SearchLawPage-*.js` at ~325 KB, and so on). Treat any chunk size
  read from there as a lower bound; a fresh `npm run build` is required before
  finalising budgets.

---

## 12. Corrections to the plan

The approved plan was written against an earlier tree. These are the claims that no
longer hold, and what is true now.

| # | Plan said | The worktree says |
|---|---|---|
| 1 | `src/styles/global.css` holds the tokens (lines 1-80). | `global.css` is deleted. Tokens are in `src/styles/tokens.css` (80 L), with `base.css` (67 L) and `primitives.css` (625 L) alongside; `src/main.tsx` fixes the import order. |
| 2 | `api/**` has no auth, no rate limit, no body-size cap, no validation, no usage logging, no `try/catch` around the stream loop, and a duplicated `readRaw()` helper. | `api/_lib/guard.js` and `api/_lib/proxy.js` now provide all of it, with a single shared `readRaw()`. **Auth is opt-in and off by default** (`REQUIRE_API_AUTH === 'true'`), and the rate limiter is an in-memory per-instance bucket documented as best-effort, not a billing control. |
| 3 | `src/lib/supabaseRest.ts:12-19` hardcodes the project URL and anon key. | Both are read from `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` with no bundled fallback. |
| 4 | The LLM fallback is "a hardcoded Railway fallback in `chatApi.ts`". | `VITE_LLM_FALLBACK_URL` overrides it; the Railway URL is now the built-in default. Model ids are likewise env-first via `VITE_LLM_MODEL_WAKIL*`. |
| 5 | `freebuff-sites-build/` is a second deploy target that silently breaks AI. | The directory is deleted. Vercel is the only source of truth **in the repo**; a live Cloudflare Worker outside the repo may still serve the old static-only build. |
| 6 | `android/app/src/main/assets/debug/native-bridge.js`, ~51 KB injected. | No such file and no `assets/debug/` directory. The bridge is two Java `@JavascriptInterface` classes in `MainActivity.java`: `VakeelNativeSpeech` → `window.__vakeelNativeSpeech` and `VakeelNativeApi` → `window.__vakeelNativeApi`. |
| 7 | The Google Fonts stylesheet has no `display=swap`. | `index.html:16` already carries `&display=swap`. The stylesheet is still render-blocking, not self-hosted and not preloaded, so the font work is only partly done. |
| 8 | Token values such as `--bg: #070706`, `--muted: #b8b5ab`, `--text-display: clamp(42px, 5.6vw, 72px)`. | `tokens.css` has `--bg: #131311`, `--muted: #c8c5bb`, `--text-display: clamp(46px, 6vw, 76px)`, and adds `--lime-a08` / `-a12` / `-a18` / `-a28` / `-a45`. `index.html:11` `theme-color` still carries the old `#070706`. |
| 9 | "Five god-files." | Eight files exceed 1,000 lines — see [§4.1](#41-largest-files-in-the-tree). |
| 10 | No `test` / `typecheck` npm scripts; Playwright undeclared; `challenger-regressions` not wired into `verify-all.mjs`. | All three landed: `test`, `test:gate1`, `typecheck`; `playwright` pinned at `1.65.2`; challenger regressions run as gate 3. |
| 11 | `docs/01-research-and-competitors.md` is a usable reference board. | It still is, but it names the assistant "Astra" and describes a three-language mode set. The shipped assistant is Wakil and `src/lib/i18n.ts:1` allows English and Tamil only. |
| 12 | The `lawyer_applications` RLS hole is open. | The replacement migration exists in the repo but **has not been applied to any database**, so the open policies are still live until an operator runs it. |
| 13 | — (not in the plan) | `src/lib/flags.ts` exists and is correct, but **nothing imports it yet**. The four flagged features are all still unbuilt. |

---

## 13. Where to go next

- Risks, severities, mitigations and external dependencies:
  [08-risks-and-dependencies.md](./08-risks-and-dependencies.md)
- The ranked work list, with what has already landed and what is still open, in
  dependency order: [09-prioritized-action-list.md](./09-prioritized-action-list.md)
