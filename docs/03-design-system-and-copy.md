> **Stale-doc note — 2026-12-11.** Section 1 documents the design tokens as `src/styles/global.css`; that file has been deleted, and the tokens now live in `src/styles/tokens.css` with `base.css` and `primitives.css` alongside it, imported in a fixed order from `src/main.tsx`. Several values below have also moved — `--bg`, `--muted` and `--text-display` among them — so read `src/styles/tokens.css` as the source of truth and `docs/05-architecture-map.md` §8 for the current stylesheet layout.

# Vakeelapp — Design System, Motion Spec & Revised Website Copy

---

## 1. Design System & Design Tokens (`src/styles/global.css`)

All routes (`LandingPage`, `AskPage`, `ChatPage`, `AdvocatesPage`, `AuthPage`, `OnboardingPage`, `ProfileSetupPage`) and shared components consume these CSS custom properties instead of hardcoded hex values.

### 1.1 Color Tokens & Contrast Ratios

```css
:root {
  /* Dark Chambers / Workspace Surfaces */
  --bg: #070706;
  --bg-elevated: #0b0b09;
  --bg-section-alt: #10100e;
  --surface: #0d0d0b;
  --surface-card: #121210;
  --surface-hover: #171714;
  --surface-chip: #161613;

  /* Daylight Editorial Paper Surfaces (Landing Alternating Bands) */
  --paper: #f4f1e8;
  --paper-stone: #eae5d7;
  --paper-card: #fbf9f3;
  --paper-ink: #11110e;
  --paper-muted: #555249; /* >= 6.4:1 contrast on #f4f1e8, >= 5.7:1 on #eae5d7 */
  --paper-line: rgba(17, 17, 14, 0.14);

  /* Ink & Accents */
  --ink: #f4f1e8;
  --ink-strong: #ffffff;
  --muted: #b8b5ab;     /* >= 9.2:1 on #070706 */
  --muted-dim: #97948b; /* >= 6.2:1 on #070706, >= 5.5:1 on #121210 */
  --lime: #d7f36a;
  --lime-hover: #e2f78a;
  --lime-ink: #0a0a08;  /* >= 15.8:1 on #d7f36a */

  /* Semantic Status */
  --success: #86efac;
  --amber: #e6c77a;
  --coral: #e6a7a7;
  --info: #93c5fd;

  /* Hairline Borders */
  --line: rgba(244, 241, 232, 0.13);
  --line-strong: rgba(244, 241, 232, 0.22);
  --line-subtle: rgba(244, 241, 232, 0.08);
  --line-lime: rgba(215, 243, 106, 0.32);

  /* Typography */
  --font-serif: 'Instrument Serif', Georgia, serif;
  --font-sans: 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;

  /* Type Scale */
  --text-display: clamp(42px, 5.6vw, 72px);
  --text-h2: clamp(32px, 4.2vw, 52px);
  --text-h3: clamp(22px, 2.5vw, 30px);
  --text-lead: clamp(16px, 1.3vw, 18px);
  --text-body: 15px;
  --text-sm: 13.5px;
  --text-xs: 12px;
  --text-mono: 11px;

  /* Spacing & Layout */
  --container-max: 1180px;
  --section-pad-y: clamp(64px, 8vw, 112px);
  --section-pad-x: clamp(16px, 4vw, 48px);

  /* Radii */
  --radius-xs: 8px;
  --radius-sm: 12px;
  --radius-card: 16px;
  --radius-lg: 22px;
  --radius-xl: 28px;
  --radius-pill: 999px;

  /* Motion */
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
  --dur-fast: 150ms;
  --dur-base: 220ms;
  --dur-slow: 360ms;
}
```

### 1.2 Surface Alternation & Editorial Contrast
- **Dark Chambers (`#070706` / `#0B0B09`):** Hero, How It Works, Astra Capabilities, Advocate Directory, FAQs, Final CTA, Footer, and the Astra App Workspace.
- **Daylight Paper (`#F4F1E8` / `#EAE5D7`):** Interactive Product Demo (`#demo`), Legal Scenarios (`#everyday`), and Trust & Privacy (`#trust`). High-contrast `#11110E` ink with `#555249` muted copy ensures effortless reading of dense statutory text without harsh glare.
- **Lime Precision (`#D7F36A`):** Reserved strictly for primary CTAs, active tabs, live indicators, and key readiness metrics—never used as a decorative wash.

### 1.3 Typography Scale
- **Display Serif (`Instrument Serif`, 400 + italic):** Hero H1 (`--text-display`, `line-height: 0.98`, `letter-spacing: -0.025em`) and section H2s (`--text-h2`, `line-height: 1.04`, `letter-spacing: -0.02em`).
- **UI Sans (`Plus Jakarta Sans` / `Inter` fallback):** Body copy (`15px`, `line-height: 1.62`), buttons (`13.5px`, weight `600`), card titles (`16px–20px`), and dense workspace prose (`14px–15px`).
- **Metadata Monospace (`JetBrains Mono`):** Eyebrow labels (`11px`, uppercase, `letter-spacing: 0.1em`), statutory citations, keyboard hints (`⌘K`), timestamps, and fee units.

### 1.4 Layout Grids & Responsive Breakpoints

| Breakpoint | Width | Grid & Container Behavior |
| :--- | :--- | :--- |
| **Small Phone** | `360px` | 4-col fluid layout, `16px` horizontal padding, single-column cards, stacked `.window-snapshot-col`, `>=44px` tap targets. |
| **Phone** | `390px` | Same single-column structure; floating nav displays `BrandMark`, `Ask Vakeel AI`, and hamburger drawer toggle. |
| **Tablet Portrait** | `768px` | 2-col grids for `#how-it-works` (4 steps in 2x2) and `#trust` (4 cards in 2x2); `#everyday` scenario split stacks cleanly. |
| **Tablet Landscape / Small Laptop** | `1024px` | Full floating nav links visible; `#demo` displays 2-column `.window-body` (`1.35fr` chat / `1fr` snapshot); `#everyday` displays side-by-side split. |
| **Desktop** | `1440px` | Centered `--container-max: 1180px`, `48px` outer horizontal padding, 4-col `#how-it-works`, asymmetric advocate bento. |
| **Wide Desktop** | `1728px` | Content remains anchored to `1180px` max measure for optimal reading line length (`45ch–68ch`). |

---

## 2. Component Specifications

### 2.1 Icon Family
- Standardize exclusively on **`lucide-react`** across the entire codebase (`strokeWidth={1.6}` default). Remove `@phosphor-icons/react` from `package.json`, `LandingPage.tsx`, and `CommandPalette.tsx` so stroke caps and optical weight remain uniform.

### 2.2 Buttons & Touch Targets
- **Primary Lime Pill (`.btn-island`):** `background: var(--lime)`, `color: var(--lime-ink)`, `min-height: 44px`, `border-radius: 999px`, `padding: 6px 8px 6px 20px`, kinetic circle containing `ArrowUpRight`.
- **Primary Ink Pill on Paper (`.btn-ink-island`):** `background: var(--paper-ink)`, `color: var(--paper)`, `min-height: 44px`, `border-radius: 999px`.
- **Secondary Ghost (`.btn-ghost`):** `1px solid var(--line-strong)`, `background: rgba(244, 241, 232, 0.04)`, `color: var(--ink)`, `min-height: 44px`.
- **Editorial Underlined Link (`.editorial-text-cta`):** `min-height: 44px` flex target, `1px` bottom border, shifts to `var(--lime)` on hover.
- **Filter Chips & Demo Tabs:** Minimum `38px` desktop height, expanding to `>=44px` under `@media (pointer: coarse)` so mobile taps never miss.

### 2.3 Cards & Containers
- **Dark Surface Card:** `background: var(--surface-card)`, `border: 1px solid var(--line)`, `border-radius: var(--radius-card)`, `box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05)`.
- **Paper Card:** `background: var(--paper-card)`, `border: 1px solid var(--paper-line)`, `border-radius: var(--radius-card)`.
- **Composer & Inputs:** `min-height: 44px`, `background: var(--surface-chip)`, `border: 1px solid var(--line)`, focus-within `border-color: var(--line-lime)` + `0 0 0 3px rgba(215, 243, 106, 0.1)`.

### 2.4 Interactive Demo Window (`#demo`)
- Required classes: `.demo-lang-toggle`, `.demo-status-pill`, `.demo-trace-disclosure`, `.demo-citations-row`, `.demo-privacy-note`, `.window-snapshot-col`.
- Top bar houses the 3 scenario tabs (`Rent deposit`, `Traffic e-challan`, `Unpaid salary`), the language selector (`English` / `हिंदी` / `Hinglish`), and an honest status badge (`Sample Preview` before custom submit, `Live Astra AI` or `Offline preview` after submit).
- Below `960px`, `.window-snapshot-col` **stacks below `.window-chat-col`** with a `1px solid var(--line-subtle)` top border—never `display: none`.

### 2.5 Advocate Card & Consent Modal (BCI Rule 36 Compliant)
- Cards display strictly neutral facts: `Name`, `Sample Profile` badge, `PracticeArea`, `City & Courts practiced`, `Languages spoken`, `Years at the Bar`, `Consultation format`, `₹X / 30 min consult`, and `Next availability`.
- Prohibited fields: zero star ratings, zero review counts, zero `"Top Rated"` / `"Best"` / `"Featured Match"` labels, zero `matchPercent` / `"94% fit"`, and zero unverified case counts.
- Requesting a consult opens a consent confirmation view showing the exact `whatTheySee` summary (`Question summary`, `Attached docs`, `"Phone and email stay private until you confirm"`) before recording the preview request locally.

---

## 3. Motion & Animation Specifications

Motion supports comprehension and spatial continuity without slowing down access to legal information.

| Interaction | Implementation | Timing & Curve | Trigger & Stagger | Reduced Motion Fallback (`prefers-reduced-motion: reduce`) |
| :--- | :--- | :--- | :--- | :--- |
| **Hero Headline Entrance** | `SplitTextReveal` (`y: 18 -> 0`, `opacity: 0 -> 1`, no blur) | Spring `stiffness: 110, damping: 20` | Immediate on mount; `55ms` word stagger; `180ms` delay on italic line | Instant static render (`opacity: 1`, `y: 0`, zero stagger) |
| **Scroll Section Entrances** | `motion.div` (`y: 12 -> 0`, `opacity: 0 -> 1`) | Spring `stiffness: 100, damping: 20` | `whileInView`, `once: true, amount: 0.15`; `50ms`–`80ms` sibling stagger | Instant visible (`initial={false}`) |
| **Demo Tab & Scenario Switch** | `AnimatePresence mode="wait"` + shared `layoutId` pill | `220ms`, `cubic-bezier(0.23, 1, 0.32, 1)` | On tab or scenario row click; no stagger | Instant swap (`duration: 0`) |
| **Sticky Nav & Scroll Progress** | Fixed backdrop pill + `ScrollProgressLine` (`scaleX`) | Continuous `useSpring(stiffness: 180, damping: 30)` | Scroll `0 -> 1` document progress | Progress bar omitted (`return null`) |
| **FAQ Accordion** | CSS Grid `grid-template-rows: 0fr -> 1fr` + chevron `45deg` rotation | `240ms`, `--ease-out` | Click on `<button aria-expanded>` | Instant open/close (`transition: none`) |
| **Modals & Drawers** | Origin-aware scale (`0.96 -> 1`) + backdrop fade | `160ms`–`180ms`, `--ease-out` | Trigger click / `Escape` dismissal | Opacity-only `150ms` fade |
| **Button Micro-Feedback** | `.pressable` (`scale(0.97)` on active) + `Magnetic` (`intensity: 0.2`) on primary desktop CTAs only | `150ms`, `--ease-out` | Pointer active / desktop hover (`pointer: fine`) | Zero scale/magnetic transform |
| **AI Streaming & Voice Meter** | `.streaming-dot` pulse + 5-bar `.voice-wave` (`scaleY` reactive to `micLevel`) | `70ms` RAF level polling / `860ms`–`1300ms` CSS pulse | Active streaming or mic capture | Static waveform bars (`scaleY(0.55)`), no pulse |
| **Background & Decorative** | `Marquee` bottom hero strip; scoped `ClickSpark` on primary CTA wrapper only; `BorderBeam` on `#demo` window | `36s` linear marquee (pauses on hover); `10s` beam | Passive | Marquee & `BorderBeam` animations disabled (`animation: none`) |

**Mobile Performance Rules:** Animate only `transform` and `opacity`; disable `Magnetic` hover tracking on touch devices (`@media (hover: hover) and (pointer: fine)`); avoid scroll-jacking or heavy parallax on mobile viewports.

---

## 4. Revised Website Copy (Plain Modern English)

All copy below removes AI jargon, exaggerated claims, fake metrics, and contradictory fee or profile statements. Every section preserves the clear boundary between **legal information** and **formal legal representation**.

### Navigation
- **Links:** `Demo` · `How it works` · `Scenarios` · `Advocates` · `Trust` · `FAQs`
- **Actions:** `⌘K` · `Log in` (or user name when signed in) · **`Ask Vakeel AI`**

### Section 01 — Hero
- **Status Badge:** `Indian statutory guidance · English, हिंदी & Hinglish`
- **H1:**
  `Legal clarity.`
  *`Before the courtroom.`*
- **Lead Copy:**
  `Ask an everyday legal question about rent deposits, traffic e-challans, unpaid salary, or legal notices. Astra explains which Indian laws apply, what records to gather, and what to do next.`
- **Primary CTA:** `Ask Vakeel AI` *(routes directly to `/app` with zero signup wall)*
- **Secondary CTA:** `See how it works` *(scrolls to `#demo`)*
- **Hero Marquee Topics:**
  `Traffic & e-Challans` · `Rent & Security Deposits` · `Unpaid Salary & F&F` · `Legal Notices & Replies` · `Consumer Complaints` · `Property & RERA`

### Section 02 — Interactive Product Demo (`#demo`)
- **Eyebrow:** `INTERACTIVE PRODUCT DEMO`
- **H2:** `See how Astra structures your legal problem.`
- **Subcopy:** `Pick a sample scenario or type your own question in plain English, Hindi, or Hinglish. Inspect the statutory references and preparation checklist before opening the full workspace.`
- **Language Toggle:** `English` | `हिंदी` | `Hinglish`
- **Status Pill:** `Sample Preview` *(or `Live Astra AI` / `Offline preview` after custom submit)*
- **Input Placeholder:** `Ask an Indian legal question (e.g. "Landlord kept my deposit")...`
- **Inline Privacy Note (below input):** `Private preview. Chats stay in your browser unless you submit a prompt to Astra.`
- **Snapshot Header:** `BRIEF SNAPSHOT` · `Brief readiness` *(checklist label, never a win percentage)*
- **Snapshot Citation Note:** `Referenced laws — verify exact statutory text before filing.`
- **Action Links:** `Continue in full workspace ->` (`/app/chat/:caseId`) · `Browse sample advocates ->` (`/app/advocates`)

### Section 03 — How Vakeelapp Works (`#how-it-works`)
- **Eyebrow:** `HOW IT WORKS`
- **H2:** `From confusion to a clear next step.`
- **4 Steps:**
  1. `01 · Ask` — Describe what happened in English, Hindi, or Hinglish by typing or speaking with Astra Voice. No account needed to start.
  2. `02 · Understand` — Read a structured breakdown naming relevant Indian Acts, typical limitation windows, and the forum that handles your issue.
  3. `03 · Organise` — Gather key facts, paste clauses or upload plain-text notes, and turn your conversation into a case brief or notice draft.
  4. `04 · Take action` — Export your draft to send yourself, or compare sample advocate profiles when you want formal legal help.

### Section 04 — Explore Legal Scenarios (`#everyday`)
- **Eyebrow:** `EVERYDAY INDIAN LAW`
- **H2:** `Pick a scenario to inspect or start in Astra.`
- **Lead:** `Select any dispute category to see typical applicable laws and records to collect, then open it directly in Astra.`
- **6 Categories:**
  1. `01` **Traffic stops & e-Challans** — `Roadside stops, DigiLocker documents, Virtual Traffic Court, and Lok Adalat settlement.` *(Acts: Motor Vehicles Act, 1988 · Forum: Virtual Traffic Court / Lok Adalat)*
  2. `02` **Rent, deposits & eviction** — `Withheld security deposits, unitemized deductions, and notice periods.` *(Acts: Model Tenancy Act, 2021 / State Rent Control · Forum: Rent Authority / Small Causes Court)*
  3. `03` **Unpaid salary & employment** — `Delayed full-and-final settlement, relieving letters, and notice-period disputes.` *(Acts: Payment of Wages Act / State Shops & Establishments Act · Forum: Labour Commissioner)*
  4. `04` **Notices & legal letters** — `Plain-language review of cheque bounce notices, demand letters, and reply timelines.` *(Acts: Negotiable Instruments Act, 1881 §138 / Civil Procedure · Forum: Jurisdictional Magistrate / Civil Court)*
  5. `05` **Consumer disputes** — `Defective goods, refused refunds, service failures, and e-Daakhil filings.` *(Acts: Consumer Protection Act, 2019 · Forum: District Consumer Disputes Redressal Commission)*
  6. `06` **Property matters** — `Delayed builder possession, RERA complaints, society disputes, and title checks.` *(Acts: RERA, 2016 / Transfer of Property Act, 1882 · Forum: State RERA / Civil Court)*
- **Action Button:** `Ask Astra about this ->`

### Section 05 — Astra Capabilities (`#capabilities`)
- **Eyebrow:** `ASTRA CAPABILITIES`
- **H2:** `Built for preparation, not guesswork.`
- **Featured Panel 1:** **Speak with Astra Voice** — `Explain your situation aloud in English, Hindi, or Hinglish. Every spoken turn saves into your written case thread, with typed input always available as fallback.`
- **Featured Panel 2:** **Draft Canvas & Case Briefs** — `Turn answers into an editable notice or complaint inside Draft Canvas and export as text, while keeping a structured brief of dates and facts.`
- **Capability Matrix (Implemented vs Roadmap):**
  - `Natural-language Indian legal Q&A (English, हिंदी, Hinglish)` — **Live**
  - `Two-way Astra Voice conversation (with text fallback)` — **Live**
  - `Notice & reply drafting (editable Draft Canvas + .txt export)` — **Live**
  - `Structured case briefs & preparation checklist` — **Live**
  - `Indian Act reference extraction (verify exact text before filing)` — **Live (AI-assisted)** · `Verified live statute & judgment lookup` — **Roadmap**
  - `Plain-text document reading (.txt, .md, .csv) & pasted clauses` — **Live** · `Scanned PDF & image OCR` — **Roadmap**
  - `Date & limitation summary in chat` — **Live** · `Interactive visual case timeline & DOCX export` — **Roadmap**

### Section 06 — Find the Right Advocate (`#find-a-lawyer`)
- **Eyebrow:** `ADVOCATE DISCOVERY (PREVIEW)`
- **H2:** `The right expertise. Transparent fees upfront.`
- **Subcopy:** `Sample advocate directory preview. Compare neutrally by practice area, courts practiced, languages spoken, and fixed consultation fee. Zero star ratings, paid rankings, or promotional labels (aligned with Bar Council of India Rule 36).`
- **Card Labels:** `Sample Profile` · `Practice Area` · `City & Courts` · `Languages` · `Years at Bar` · `Online video · Chambers` · `₹X / 30 min consult` · `Next availability`
- **Directory Footnote:** `Profiles shown here are sample preview listings. Live Bar Council enrollment verification and online booking are on our roadmap. Advocates never see your brief or contact details without your explicit confirmation.`
- **CTA:** `Browse all sample advocates ->`

### Section 07 — Trust & Privacy (`#trust`)
- **Eyebrow:** `TRUST & LIMITATIONS`
- **H2:** `Legal clarity requires clear boundaries.`
- **4 Cards:**
  1. **Information, not legal advice:** `Astra explains Indian laws, procedures, and common next steps in plain language. It is not an advocate, does not create a lawyer-client relationship, and cannot represent you in court.`
  2. **How legal references work:** `Astra highlights relevant Indian Acts and sections from your prompt. Always verify exact statutory text and local state rules before sending a notice or filing a claim.`
  3. **How your data and files work:** `In this web preview, your case threads and profile settings stay in your browser (localStorage). When you send a message or voice turn, your prompt and plain-text snippets travel over HTTPS to generate a reply. Binary PDFs and images are not uploaded for OCR.`
  4. **Explicit consent before sharing:** `When you preview an advocate consult request, you review the exact summary first. Your phone number and email remain hidden unless you choose to confirm.`
- **Urgent Help Callout:**
  **When to speak with an advocate immediately:** `If you are facing arrest or police detention, an active FIR, a court summons with an upcoming hearing date, or an expiring statutory deadline, do not rely on AI information alone. Contact a qualified advocate right away.`

### Section 08 — FAQs (`#faqs`)
- **Eyebrow:** `QUESTIONS`
- **H2:** `Plain answers before you start.`
- **6 Questions & Answers:**
  1. **Does Astra give formal legal advice or replace an advocate?**
     `No. Vakeelapp provides plain-language legal information scoped to Indian law to help you understand your options and prepare records. Only an enrolled advocate can give formal legal advice or represent you in court.`
  2. **Do I need an account to ask a question?**
     `No. You can try the interactive demo on this page or open the Astra workspace right away as a guest. Your threads stay saved in your current browser.`
  3. **Can I type or speak in Hindi or Hinglish?**
     `Yes. Switch between English, हिंदी, and Hinglish in the demo or inside the workspace, or use Astra Voice to explain what happened out loud.`
  4. **What files can I upload right now?**
     `Plain-text files (.txt, .md, .csv, .json) are read directly into Astra's context. Scanned PDFs and photos attach as filenames only right now—OCR for PDFs and images is on our roadmap, so paste key clauses directly into chat for review.`
  5. **Are the advocate profiles on this site live for booking?**
     `Not yet. The 6 profiles shown are sample directory previews demonstrating how transparent fees (₹X / 30 min consult), languages, and courts will be displayed under Bar Council of India Rule 36—without star ratings or paid rankings.`
  6. **Where are my chats stored?**
     `In this web preview, case threads and preferences are stored locally in your browser's localStorage. Prompts you submit are sent securely over HTTPS to our AI/voice service strictly to generate your response.`

### Section 09 — Final CTA (`#get-started`)
- **H2:** `Start with your question.` *`Understand your next step.`*
- **Subcopy:** `Ask in English, हिंदी, or Hinglish. No signup required to begin.`
- **Primary CTA:** `Ask Vakeel AI` (`/app`)
- **Secondary CTA:** `Browse sample advocates` (`/app/advocates`)

### Section 10 — Footer
- **Brand Line:** `Legal clarity. Before the courtroom.`
- **Column 1 — Product:** `Ask Vakeel AI` (`/app`) · `Interactive Demo` (`#demo`) · `How it works` (`#how-it-works`) · `Scenarios` (`#everyday`)
- **Column 2 — Discovery & Account:** `Sample Advocates` (`/app/advocates`) · `Log in / Demo Account` (`/login`) · `Onboarding` (`/onboarding`) · `Command Menu (⌘K)`
- **Column 3 — Trust & Support:** `Trust & Privacy` (`#trust`) · `Capabilities & Roadmap` (`#capabilities`) · `FAQs` (`#faqs`) · `Back to top` (`#top`)
- **Bottom Legal Bar:** `© 2026 Vakeelapp · Scoped to Indian law · Legal information only, not formal legal advice or advocate solicitation.`

### Workspace, Advocates & Auth Copy Fixes
- **`AskPage.tsx`:** Replace `"Ask anything like ChatGPT or Gemini"` -> `"Ask in plain language about any Indian legal question — get statutory context, records to gather, or ask Astra to draft a notice."` Replace `"Verified lawyers in your city"` -> `"Sample advocate profiles by practice area and city when you want counsel."` Add file-type helper note (`"Reads .txt, .md, .csv in full · Paste PDF/image text directly"`).
- **`ChatPage.tsx`:** Replace `"Strength"` / `"Case strength"` -> `"Brief readiness"`. Add `"Referenced laws — verify exact text before filing"` beneath citation chips.
- **`AdvocatesPage.tsx`:** Remove `"first 15 minutes are free"` and `"94% fit"` / `"94% MATCH"`. Use `"Sample advocate directory — neutral comparison by practice area, courts, languages, and fixed 30-minute consultation fee."` Add consent confirmation dialog before recording any sample request.
- **`AuthPage.tsx`:** Remove misleading silent Google/Apple demo triggers; label the demo shortcut clearly (`"Continue with Demo Account (Rahul A.)"`) alongside `"Continue as guest without signing in"`.
