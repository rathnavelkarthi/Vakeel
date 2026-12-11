# Vakeelapp — Design Audit, Brand Strategy, IA & User Journeys

> **Tooling & Audit Methodology Note:** A `better-design` MCP server is not installed in this environment, so no automated `better-design` tool checks were run or claimed. Instead, this audit was performed directly against the live React codebase (`src/pages/LandingPage.tsx`, `src/styles/landing.css`, `src/styles/global.css`, `src/App.tsx`, `src/data/mockData.ts`, `src/pages/AskPage.tsx`, `src/pages/ChatPage.tsx`, `src/pages/AdvocatesPage.tsx`, `src/pages/AuthPage.tsx`), the Framer project (`p5l5HyRzxJpCSa0iZlPr`), the 30 verified Mobbin benchmarks in `docs/01-research-and-competitors.md`, and WCAG 2.1 AA + Bar Council of India Rule 36 standards.

---

## 1. Existing Website Design Audit (React + Framer Baseline)

### 1.1 Element-by-Element Audit

| Element | Current State (React & Framer `p5l5HyRzxJpCSa0iZlPr`) | Assessment |
| :--- | :--- | :--- |
| **Navigation** | React (`LandingPage.tsx:201-342`): Detached floating pill (`max-width: 860px`) with `BrandMark`, 4 anchor links (`Platform`, `Everyday law`, `Advocates`, `FAQs`), `⌘K` button, `Log in`, `Ask Vakeel` CTA, and mobile drawer (`<=768px`). Framer: Top bar hides links at `390px` with no mobile menu. | React navbar structure is clean, but `Ask Vakeel` points to `/login?next=/app` for guests (P0). Framer lacks a mobile navigation drawer at `390px` (P0). |
| **Hero** | React (`LandingPage.tsx:346-416`): Full-bleed dark chambers photo + scrim, `LiveStatusDot`, `SplitTextReveal` H1 `"Legal clarity. / Before the courtroom."`, 3-line lead, primary CTA `"Ask a question"` (`/login`), secondary CTA `"Explore verified counsel"` (`/app/advocates`). Framer: `"Understand your legal problem. / Find the right lawyer."` | Secondary CTA routes straight to a lawyer directory instead of explaining/demoing Astra (`See how it works`). Primary CTA should read `"Ask Vakeel AI"` and enter `/app` directly without a login gate. |
| **Product Preview** | React (`LandingPage.tsx:419-749`): Alabaster paper band + `DotPattern` + `mineral-slab` + `product-window` with 3 static tabs (`Rent deposit`, `Traffic stop`, `Unpaid salary`), prefill chips, and `CASE SNAPSHOT` column. Framer: static `vakeelapp / ask` mockup. | **Critical usability & trust gaps:** Submitting the React form redirects guests to `/login` instead of showing a live in-page Astra response or entering `/app/chat`. Below `960px`, `.window-snapshot-col` is `display: none` (`landing.css:783-785`), hiding structured case metadata on tablet/mobile. No source citation chips or honest `Live AI` vs `Sample Preview` status indicator. |
| **How It Works** | Framer has a 3-step block; React `LandingPage.tsx` omits a dedicated "How it works" section (nesting only a brief 3-step list in `AskPage.tsx:195-211`). | Visitors cannot scan the full 4-step journey (`Ask -> Understand -> Organise -> Take action`) on the main page (P1). |
| **Scenario Selection** | React (`LandingPage.tsx:901-978`): 4 hairline rows (Traffic, Rent, Salary, Notices) calling `launchPrompt()` -> redirects guests to `/login`. | Covers only 4 of 6 everyday domains (missing Consumer disputes and Property matters). Clicking a row blocks guests behind `/login` and lacks inline scenario preview details before jumping to chat. |
| **Astra Capabilities** | React (`LandingPage.tsx:752-898`): Dual pillars (`Speak with Astra Voice`, `Walk in with a brief`). | Omits clear breakdown of all capabilities (Q&A, Voice, Text-file upload scope, Case briefs, Timeline prep, Notice drafting, Statutory extraction) and fails to separate **Live** features from **Roadmap** items. |
| **Lawyer Directory & Cards** | React `LandingPage.tsx:138-163` (`sampleDirectory`: Chennai/Bengaluru/Delhi) contradicts `mockData.ts:190-242` (`ADVOCATES_LIST`: 3 Mumbai property advocates). `AdvocatesPage.tsx:334,468` shows `94% fit` / `94% MATCH`. Framer shows `"Illustrative profile A/B/C"` with `"320 cases*"`. | **Major trust & compliance defect (P0):** `LandingPage` calls profiles `"Verified Counsel"` and `"FEATURED MATCH"`, `AdvocatesPage` displays `"Bar Council ID"` and `"94% fit"` (which conflicts with BCI Rule 36 neutral criteria), while `LANDING_FAQS` calls the cards `"fictional sample"` examples. |
| **Fee Presentation** | `LandingPage.tsx:144` shows `₹1,500 intro consult`; `mockData.ts:198` shows `₹1,500 / 15 min`; `AdvocatesPage.tsx:230` states `"first 15 minutes are free"` and `"Request free 15-min consult"` (`AdvocatesPage.tsx:529`). | Direct financial contradiction destroys user trust (P0). |
| **Trust & Privacy** | Missing dedicated Trust & Privacy section on React `LandingPage.tsx`. Framer includes 3 trust cards (`"Legal help needs a little more care"`). | Visitors have no clear explanation of AI boundaries, local browser storage vs HTTPS API calls, binary PDF upload limits, or urgent legal situations before asking a question (P1). |
| **FAQ** | `LANDING_FAQS` (`mockData.ts:259-280`) claims `"This page is a product preview. It does not offer live chat..."` and explains `"What does the number of cases tell me?"` even though React cards no longer show 320 cases. | Stale prototype FAQ text directly contradicts the live React workspace (P0). Closed `.faq-panel` elements also use `aria-hidden` without `hidden`/visibility protection for keyboard focus (P1). |
| **Closing CTA** | `"A dispute on your mind? Start in your own words."` + `Open workspace` (`/login`) + `Quick actions (⌘K)`. | Should anchor back to `"Start with your question. Understand your next step."` and enter `/app` directly. |
| **Footer** | React (`LandingPage.tsx:1230-1289`): Flat single-row strip of 6 links + 2-line bottom copyright. Framer: **Duplicate Footer** (`fAB63VAM8` in layout + `Kq48D4642` on Home) + unspaced right links. | React footer lacks grouped navigation (`Product`, `Discovery & Account`, `Trust & Support`) and trust anchor links. Framer has a P0 duplicate footer. |

---

### 1.2 Prioritized Issue List (Usability / Trust / A11y vs Visual Preferences)

#### P0 — Must Fix (Functional, Trust, or Architectural Blockers)
1. **Forced login gate blocks first-time value** (`src/App.tsx:51-59, 87-110`, `src/pages/LandingPage.tsx:109-131`, `CommandPalette.tsx`): Guests clicking `"Ask a question"`, submitting the preview form, or clicking any scenario are sent to `/login?next=/app`. *Fix:* Allow immediate guest access to `/app` and `/app/chat/:caseId`.
2. **Contradictory trust, directory, fee, and auth copy** (`LandingPage.tsx:138-163`, `mockData.ts:190-280`, `AdvocatesPage.tsx:230,334,468,529`, `AuthPage.tsx:540-583`):
   - `LANDING_FAQS` references `"number of cases"` (`320 cases*`) and says there is no live chat.
   - `LandingPage` shows Chennai/Bengaluru/Delhi advocates while `AdvocatesPage` has only 3 Mumbai property advocates.
   - `AdvocatesPage` states `"first 15 minutes are free"` while showing `₹1,500 / 15 min` and `₹1,500 intro consult`.
   - `AdvocatesPage` renders `"94% fit"` / `"94% MATCH"` commercial ranking badges incompatible with BCI Rule 36.
   - `AuthPage` Google and Apple buttons silently trigger `handleDemoQuickLogin()` as Rahul A. without informing the user.
3. **Framer Duplicate Footer & missing mobile nav (`p5l5HyRzxJpCSa0iZlPr`)**: Remove page-level Footer `Kq48D4642` on Home (keep layout Footer `fAB63VAM8`), add flex gap on footer right links, and add a working mobile navigation menu at `390px`.

#### P1 — High Impact (Product Clarity, UX, Accessibility, Mobile)
1. **Product demo is static on submit & hides snapshot on mobile** (`LandingPage.tsx:480-745`, `landing.css:783-785`): Typing a question on `LandingPage` does not demonstrate live in-page analysis/citations, and `.window-snapshot-col` disappears (`display: none`) below `960px`.
2. **Hero CTA hierarchy** (`LandingPage.tsx:387-399`): Replace `"Ask a question"` / `"Explore verified counsel"` with problem-first `"Ask Vakeel AI"` (`/app`) and `"See how it works"` (`#demo`).
3. **Missing IA sections on `LandingPage`**: Add `#how-it-works` (`Ask -> Understand -> Organise -> Take action`), expand `#everyday` to 6 interactive categories with an inline preview panel, expand `#capabilities` with honest **Live** vs **Roadmap** status badges, and add `#trust` covering AI limitations, data handling, and urgent counsel guidance.
4. **AdvocatesPage empty-filter / topic mismatch & missing consent modal** (`AdvocatesPage.tsx:14, 31-48`): Hardcoded default filter `['Property law']` strands users arriving from Traffic or Salary chats, and `requestConsult()` fires immediately with no consent summary confirmation or `localStorage` persistence.
5. **Icon family mismatch & bundle weight** (`package.json`, `LandingPage.tsx`, `CommandPalette.tsx`): `@phosphor-icons/react` is used alongside `lucide-react`. Standardizing on `lucide-react` eliminates mixed stroke geometry and trims JS bundle size.
6. **Touch targets & accordion/modal accessibility**: `.scenario-tab` (`32px`) and preview chips (`34px`) sit under `44px` mobile targets; closed `.faq-panel` elements need `hidden` / `inert` protection so hidden links/focus do not trap keyboard users.

#### P2 — Refinement (Token Consistency, Route Hygiene, Honest Copy)
1. **Inline hex drift across app pages**: `AskPage.tsx`, `ChatPage.tsx`, `AdvocatesPage.tsx`, `AuthPage.tsx`, `OnboardingPage.tsx`, `ProfileSetupPage.tsx`, and `MarkdownRenderer.tsx` hardcode `#0A0A08`, `#101010`, `#121210`, `#94928A`, `#D7F36A` instead of consuming CSS custom properties from `global.css`.
2. **Standard route aliases**: Add `/ask`, `/chat`, and `/advocates` aliases in `src/App.tsx` so intuitive URLs never fall back to `/`.
3. **Plain-text upload clarity**: `readAttachedFiles` (`chatHelpers.ts`) only reads `.txt`, `.md`, `.csv`, `.json`, `.log` content; binary PDFs/images attach metadata only. Surface a clear non-blocking explanation when users upload files.
4. **Win-probability misinterpretation**: Rename `"Clarity score"` / `"Strength"` UI labels to `"Brief readiness"` so users do not confuse a completeness check with legal win odds.

#### P3 — Optional Polish (Motion & Bundle Craft)
1. **Scope `ClickSpark` & `BorderBeam`**: Restrict `ClickSpark` to primary CTA buttons instead of wrapping the entire `mineral-slab`; pause `BorderBeam` under `prefers-reduced-motion`.
2. **Vendor chunk splitting**: Configure Vite `manualChunks` if the post-Phosphor bundle exceeds `500 kB`.

#### Visual Preferences vs Actual Usability/Trust Defects
- **Visual preferences (subjective):** Choosing `Plus Jakarta Sans` vs `Inter` for secondary UI text, tuning dark-chambers vs warm-paper section alternation, or adjusting hairline border opacity.
- **Usability, accessibility, and trust defects (objective):** Forced `/login` wall blocking first-time value, contradictory fee strings (`free` vs `₹1,500`), `"fictional sample"` FAQ contradictions, hidden mobile `.window-snapshot-col`, `<44px` mobile tap targets, silent fake OAuth buttons, and BCI Rule 36 `"94% fit"` / `"FEATURED MATCH"` ranking badges.

---

## 2. Baseline Inventory (Implemented vs Prototype vs Roadmap)

All copy and UI demos must match this verified ground truth:

| Capability | Current Code Reality | Required UI Label & Behavior |
| :--- | :--- | :--- |
| **Astra Text Chat** (`src/lib/chatApi.ts`) | **Live + Offline Fallback:** Streams SSE from `/api/llm/chat/completions` with Railway fallback (`DeepSeek-V4.1-Flash`) and deterministic `buildOfflineFallback()`. System prompt scopes answers to Indian law. | Live AI workspace. On `LandingPage` `#demo`, badge replies as `"Live Astra AI"` or `"Sample Preview"` / `"Offline preview"` accurately. |
| **Statutory Citations** (`extractIndianCitations`) | **Live (Heuristic Regex):** Extracts up to 4 known Indian Act names from AI text. No live statutory/judgment RAG index yet. | Label as `"Referenced laws (verify text before filing)"`. Live verified statute/case-law database = **Roadmap**. |
| **Astra Voice** (`cartesiaApi.ts`, `VoiceAgentModal.tsx`) | **Live (Proxy + Browser Fallback):** Uses `MediaRecorder` + Cartesia (`ink-whisper` STT / `sonic-3` TTS), falling back to browser Web Speech API and typed input inside the modal. | Label as **Live** (requires mic permission & browser support; text fallback built in). |
| **Document Upload** (`readAttachedFiles`) | **Live for plain text only:** Reads `.txt`, `.md`, `.csv`, `.json`, `.log` (`<=3,000` chars). Binary `.pdf`/images attach filename/size metadata only. | Explicitly state text files read in full; PDF/image OCR = **Roadmap** (advise pasting key clauses). |
| **Brief Readiness** (`inferCaseMeta`) | **Live (Keyword Heuristic):** Extracts matter, city, `₹` amount, forum, next step, and heuristic score (`50–82`, `+4` per attachment). | Label as `"Brief readiness"` / `"Preparation checklist"`—never `"win probability"`. |
| **Draft Canvas** (`ChatPage.tsx`, `MarkdownRenderer.tsx`) | **Live:** Extracts ```` ```draft ```` blocks into an editable canvas with Copy and `.txt` export. | **Live** feature. DOCX/PDF export = **Roadmap**. |
| **Auth & Storage** (`src/lib/auth.tsx`) | **Prototype (`localStorage`):** Guest/demo sessions and case threads saved locally (`vakeel_cases_v2`). No real OAuth server. | Allow immediate Guest entry; remove misleading fake Google/Apple silent demo triggers and label Demo sign-in honestly. |
| **Advocate Discovery** (`mockData.ts`, `AdvocatesPage.tsx`) | **Prototype (Static sample data):** Requests persist locally in `localStorage`; no Bar Council verification API or live payment booking yet. | Use 6 consistent sample profiles across `LandingPage` & `AdvocatesPage`, clearly labeled `"Sample Profile"`, with `₹X / 30 min consult` fees and explicit consent confirmation before sharing any brief. |

---

## 3. Brand & Visual Direction

### 3.1 Brand Personality
Vakeelapp should feel like walking into a calm, well-lit senior chambers office paired with modern software precision: **calm rather than intimidating, editorial, plain-spoken, trustworthy, contemporary, and Indian-market aware.**

- **Visual Metaphor:** Warm legal-editorial chambers paper (`#F4F1E8` / `#EAE5D7`) contrasted against deep obsidian workspace surfaces (`#070706` / `#0B0B09`), punctuated strictly by precision lime (`#D7F36A`) for primary actions and active states.
- **What to Preserve:** Keep `"Legal clarity. Before the courtroom."`, the `Instrument Serif` + `Plus Jakarta Sans` + `JetBrains Mono` typographic hierarchy, the floating island glass navigation, and the high-contrast paper/chambers rhythm.
- **What to Avoid:** Generic purple/blue AI gradients, heavy glassmorphism stacks, neon clutter, gavel or courthouse stock photos, decorative blobs, floating-card noise, unverified stats, and distracting animations over legal text.

---

## 4. Revised Information Architecture

### 4.1 Application Route Map (`src/App.tsx`)
- `/` -> `LandingPage` (Public)
- `/app` and `/ask` -> `AskPage` (**Guest + Authenticated**, zero login wall)
- `/app/chat`, `/app/chat/:caseId`, and `/chat` -> `ChatPage` (**Guest + Authenticated**, zero login wall)
- `/app/advocates` and `/advocates` -> `AdvocatesPage` (Public)
- `/login`, `/signup`, `/forgot-password` -> `AuthPage` (Public, optional account / demo)
- `/onboarding`, `/profile-setup` -> `OnboardingPage`, `ProfileSetupPage` (Public, skippable)

### 4.2 Landing Page Sections (01–10)

| # | Section ID | Purpose & Conversion Role |
| :--- | :--- | :--- |
| **Nav** | Floating Pill | `BrandMark`, 6 anchor links (`Demo`, `How it works`, `Scenarios`, `Advocates`, `Trust`, `FAQs`), `⌘K`, `Log in` / user badge, primary `"Ask Vakeel AI"` (`/app`), and accessible mobile drawer (`<=768px`). |
| **01** | Hero (`chambers-hero`) | Answers What/Who/Why/Next in under 5 seconds: `LiveStatusDot`, `"Legal clarity. / Before the courtroom."`, plain-language lead, Primary CTA **"Ask Vakeel AI"** (`/app`), Secondary CTA **"See how it works"** (`#demo`), bottom domain marquee. |
| **02** | Interactive Demo (`#demo`) | Real interactive Astra preview: 3 scenario tabs, EN/HI/Hinglish toggle, honest Live/Preview status pill, custom question submission calling `streamVakeelAI` (with offline fallback), collapsible retrieval trace, extracted Act chips, lock-icon privacy reassurance, `"Continue in full workspace ->"`, and **mobile-visible** stacked `.window-snapshot-col`. |
| **03** | How It Works (`#how-it-works`) | 4-step editorial progression: `01 Ask -> 02 Understand -> 03 Organise -> 04 Take action`. |
| **04** | Legal Scenarios (`#everyday`) | 6-category interactive split explorer (Traffic & e-Challans, Rent & Deposits, Unpaid Salary, Notices & Letters, Consumer Disputes, Property & RERA) with live inline preview panel (example question, applicable Acts, checklist, forum) and `"Ask Astra about this ->"` guest launch. |
| **05** | Astra Capabilities (`#capabilities`) | Dual featured pillars (`Astra Voice` + `Draft Canvas & Briefs`) plus a 7-row capability matrix explicitly labeled **Live** vs **Roadmap** (including plain-text upload scope vs PDF OCR roadmap). |
| **06** | Find the Right Advocate (`#find-a-lawyer`) | BCI Rule 36 compliant preview drawing 3 cards from the shared 6-advocate `ADVOCATES_LIST`: factual practice area, courts, languages, years at Bar, `Sample Profile` badge, standardized `₹X / 30 min consult` fee—zero ratings, `"94% fit"`, or `"320 cases*"`. |
| **07** | Trust & Privacy (`#trust`) | 4 calm cards covering Information vs Advice, How Sources Work, Local Storage & HTTPS API Data Handling, and Explicit Consent Before Sharing, plus an **Urgent Help** callout (arrest, FIR, court summons, expiring deadlines). |
| **08** | FAQs (`#faqs`) | 6 plain-language FAQs matching actual product capabilities (first item open by default), proper `hidden` panel semantics, and an `"Ask Astra"` fallback link. |
| **09** | Final CTA (`#get-started`) | Returns to core promise: `"Start with your question. Understand your next step."` with `"Ask Vakeel AI"` (`/app`) and `"Browse sample advocates"` (`/app/advocates`). |
| **10** | Footer (`footer`) | Single unified 3-column dark footer (`Product`, `Discovery & Account`, `Trust & Support`) + `BrandMark` + clear Indian-law disclaimer bar. |

---

## 5. Nine End-to-End User Journey Maps

Every journey transitions cleanly from discovery to workspace without forced signup:

1. **First-time visitor -> Ask a legal question**
   - *Entry:* Hero `"Ask Vakeel AI"`, `#demo` input, or `/app`.
   - *Intent:* Get plain-language Indian statutory clarity immediately without creating an account.
   - *Screens & Actions:* `LandingPage` -> `#demo` or `AskPage` -> type/submit -> `ChatPage` (`/app/chat/:caseId`).
   - *States:* Empty (`AskPage` centered composer + category tabs) -> Loading (`"Reviewing Indian statutory framework..."` + Stop button) -> Error (transparent offline fallback response) -> Success (streamed answer, Act chips, 3 follow-ups, populated Case File).
   - *Trust/Privacy & Exit:* Inline `"Legal information, not legal advice. Chats saved locally in this browser."`; return via sidebar or `/` link.

2. **Visitor -> Select a legal scenario**
   - *Entry:* `#everyday` 6-category explorer on `LandingPage`.
   - *Intent:* Confirm Vakeelapp covers their specific problem before starting a thread.
   - *Screens & Actions:* `LandingPage` `#everyday` -> click any of 6 rows -> inspect right-hand preview -> click `"Ask Astra about this"`.
   - *States:* Instant inline switch (zero latency) -> Loading/Success inside `/app/chat/:caseId` guest session.
   - *Trust/Privacy & Exit:* Applicable Acts shown with `"Verify exact text"` note; switch categories inline or exit to `/app`.

3. **User -> Start an Astra conversation (Text or Voice)**
   - *Entry:* `AskPage` / `ChatPage` composer, `Voice` button (`VoiceAgentModal`), or `⌘K`.
   - *Intent:* Explain a dispute naturally in English, Hindi, or Hinglish by typing or speaking.
   - *Screens & Actions:* `AskPage` -> `VoiceAgentModal` (`listening` -> `thinking` -> `speaking`) -> `ChatPage`.
   - *States:* Empty (voice selector + language toggle) -> Loading (5-bar level meter / thinking state) -> Error (`describeMicError` + inline typed input fallback inside modal) -> Success (spoken turns saved into written thread on modal close).
   - *Trust/Privacy & Exit:* Mic audio used strictly for transcription/reply; close modal to inspect full thread in `ChatPage`.

4. **User -> Upload supporting documents**
   - *Entry:* `+` menu in composer or `"Add document"` in `Case File`.
   - *Intent:* Ground Astra's analysis or notice draft in an existing letter, agreement, or timeline note.
   - *Screens & Actions:* `AskPage` / `ChatPage` -> select file(s) -> inspect attachment chip & Case File list.
   - *States:* Empty (helper note explaining `.txt/.md/.csv` full read vs PDF/image metadata) -> Loading (async text slice read up to 3,000 chars) -> Error/Notice (non-blocking toast when attaching binary PDF/image explaining OCR is on roadmap and advising pasting key text) -> Success (chip added to composer/Case File).
   - *Trust/Privacy & Exit:* Files remain in browser state; only text preview snippets are sent during chat. Remove chip anytime before sending.

5. **User -> Receive a sourced legal explanation**
   - *Entry:* Submitting any legal prompt in `#demo`, `AskPage`, or `ChatPage`.
   - *Intent:* Understand rights, applicable Indian Acts, limitation period, and missing facts.
   - *Screens & Actions:* `#demo` or `ChatPage` -> read structured Markdown answer -> inspect Act chips -> click copy, read-aloud, regenerate, or follow-up chip.
   - *States:* Loading (streaming indicator + Stop) -> Error (off-topic polite Indian-law refusal, or offline guide) -> Success (formatted headings, statutory pills with verification note, 3 next-step prompts).
   - *Trust/Privacy & Exit:* Disclaimer anchored beneath composer; continue thread or open `Case File`.

6. **User -> Build a legal brief**
   - *Entry:* `ChatPage` right `Case File` tab (or mobile `File` drawer button).
   - *Intent:* Organize key facts, amount, city, forum, documents, and readiness checklist into one summary.
   - *Screens & Actions:* `ChatPage` (`Case File`) -> review auto-extracted fields (`Matter`, `City`, `Claim`, `Forum`, `Limitation`, `Preparation checklist`, `What advocates see`) -> add missing documents.
   - *States:* Empty (`AskPage` explains what populates once chat begins) -> Dynamic updates after each message -> Success (brief ready to carry to `/app/advocates`).
   - *Trust/Privacy & Exit:* Privacy checklist explicitly highlights `"No phone number until you agree"`.

7. **User -> Prepare a notice draft**
   - *Entry:* `"Draft a formal notice"` follow-up chip, `+` -> `"Start a document draft"`, or typing a draft prompt.
   - *Intent:* Generate an editable demand notice, HR escalation email, or consumer complaint letter.
   - *Screens & Actions:* `ChatPage` -> `DraftBlockCard` (`"Edit in Canvas"`) -> right-panel `Draft Canvas` tab -> edit title/body -> Copy or Download `.txt`.
   - *States:* Empty Draft Canvas offers one-click `"Ask Vakeel to draft one"` -> Loading (streamed draft card) -> Success (editable textarea + toast confirmation on copy/download).
   - *Trust/Privacy & Exit:* Reminder to fill bracketed `[placeholders]` and verify dates before sending or reviewing with an advocate.

8. **User -> Discover an advocate**
   - *Entry:* `ChatPage` `"Find an advocate"`, `AppShell` nav, `LandingPage` `#find-a-lawyer`, or `/app/advocates`.
   - *Intent:* Compare advocates neutrally by practice area, city/courts, spoken languages, and fixed 30-min fee.
   - *Screens & Actions:* `AdvocatesPage` -> filter by `All` or 6 `PracticeArea` chips + language/fee/availability -> `"View profile"` modal -> `"Review & request 30-min consult"` consent step.
   - *States:* Empty (`0` matches shows clear `"Reset all filters"` CTA) -> Consent Modal (displays exact `"What will be shared"` brief summary and keeps contact details private until confirmed) -> Success (persists sample request in `localStorage` with clear preview confirmation).
   - *Trust/Privacy & Exit:* Explicit `Sample Profile` labeling and BCI Rule 36 neutral ordering; return to `ChatPage` via header back link.

9. **User -> Understand limitations and seek professional assistance**
   - *Entry:* `LandingPage` `#trust`, `ChatPage` footer disclaimer, or urgent-matter warnings inside Astra replies.
   - *Intent:* Recognize when AI information is not enough (FIR, arrest, court summons, expiring limitation) and escalate safely.
   - *Screens & Actions:* Read `#trust` urgent-help callout or reply guidance -> click `"Browse sample advocates"` (`/app/advocates`) or return to brief preparation.
   - *States:* Always visible without scrolling traps or hidden modals.

---

## 6. Decision Log

| ID | What Changed | Why It Changed | Research / Audit Support | Target Scope |
| :--- | :--- | :--- | :--- | :--- |
| **D1** | Remove `<RequireAuth>` gate from `/app`, `/app/chat`, `/app/chat/:caseId`; add `/ask`, `/chat`, `/advocates` aliases. | Guests were blocked before testing Astra. | Audit P0 #1; Claude (`0b72f658`) & Navattic (`b4b404cd`) low-friction entry. | Milestones C & D |
| **D2** | Turn `#platform` into interactive `#demo` calling `streamVakeelAI` + offline fallback + language toggle + visible mobile `.window-snapshot-col`. | Static form redirected to `/login`; mobile hid case snapshot completely. | Audit P1 #1; Navattic (`b4b404cd`), Perplexity (`4bb8f8e1`, `005b936c`), Spellbook (`cd80ca53`). | Milestones B & C |
| **D3** | Update Hero CTAs to `"Ask Vakeel AI"` (`/app`) and `"See how it works"` (`#demo`). | Problem-first journey must lead with Astra, not a directory. | Audit P1 #2; Linear (`b7c17da1`), Framer (`34f26fbd`). | Milestone C |
| **D4** | Add `#how-it-works`, expand `#everyday` to 6 interactive scenarios, add `#capabilities` (Live vs Roadmap), and add `#trust`. | Visitors lacked clear mental model, consumer/property scenarios, feature honesty, and privacy/urgent boundaries. | Audit P1 #3; Deel (`f6fae28c`), Spellbook (`cd80ca53`), Copilot (`27a26bef`). | Milestones B & C |
| **D5** | Standardize 6 `AdvocateProfile` records across `LandingPage` & `AdvocatesPage`, unify fees to `₹X / 30 min consult`, strip `"94% fit"` / `"FEATURED MATCH"` / `"first 15 min free"` / `"320 cases*"`, add consent modal. | Eliminates fee/profile contradictions and enforces Bar Council of India Rule 36 / *P.N. Vignesh* neutrality. | Audit P0 #2, P1 #4; Preply (`2bc08d44`), Upwork (`3275000c`), Contra (`5910744c`), Stripe (`fae6f743`). | Milestones C & D |
| **D6** | Rewrite `LANDING_FAQS`, remove fake Google/Apple silent demo triggers on `AuthPage`, label `"Brief readiness"` instead of win odds, clarify plain-text vs PDF OCR. | Eliminates false claims and aligns every copy line with actual code behavior. | Audit P0 #2, P2 #3–4; Lindy (`7dcd57a7`), ElevenLabs (`1ff9832d`), Navan (`e7ba22e1`). | Milestones C & D |
| **D7** | Standardize all icons on `lucide-react` (remove `@phosphor-icons/react`), centralize CSS tokens in `global.css`, fix Framer duplicate footer & `390px` mobile nav. | Consistent stroke geometry, smaller bundle, zero hex drift, working mobile navigation. | Audit P0 #3, P1 #5–6, P2 #1; Going (`67511d51`). | Milestones B, C, D, E |
| **D8** | Delete `freebuff-sites-build/`, the second deploy target (a static Cloudflare Worker build). | It shipped no `/api` routes, so LLM chat, Cartesia TTS and Cartesia STT failed silently on it with no error surfaced, and its stale artifacts made chunk-size measurements a lower bound. Vercel is now the single source of truth. | Plan Section 6, item 25. | Deploy |
