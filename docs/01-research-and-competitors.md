> **Stale-doc note — 2026-12-11.** The competitor research and the Mobbin screen board below are still the reference of record, but the "How Vakeelapp adapts it" lines are out of date: they name the assistant "Astra" and describe a three-locale mode set, while the shipped assistant is Wakil and the product ships English and Tamil only (`src/lib/i18n.ts:1`). `docs/07-ui-overhaul.md` §1.4 supersedes those adaptation notes and records the same drift against the `cook/stills/r09/` baseline; `docs/05-architecture-map.md` is the current map of the code itself.

# Vakeelapp — Deep UX & Competitive Research Report

**Scope:** Primary interface research on Mobbin (30 visually inspected screens and user flows across AI assistants, legal software, expert marketplaces, and SaaS websites), paired with verified public research on 8 Indian legal-tech platforms and Bar Council of India Rule 36 constraints.

---

## 1. Mobbin Availability Audit & Public Fallbacks

Not every requested product has indexed screens on Mobbin. Instead of guessing what unavailable products look like inside, the table below records exact Mobbin availability observed during research and documents the public alternatives and Mobbin equivalents used in the visual reference board.

| Requested Product | Mobbin Status | Verified Fallback / Public Alternative Used |
| :--- | :--- | :--- |
| **ChatGPT** | Available (Web & iOS) | Inspected directly on Mobbin (`fa37370a`, `e4eaf168`, `0ef48bf9`, `99d5c146`) |
| **Claude** | Available (Web & Flows) | Inspected directly on Mobbin (`72e05bff`, `17a974ca`, flow `0b72f658`) |
| **Perplexity** | Available (Web & iOS) | Inspected directly on Mobbin (`4bb8f8e1`, `02d41e9b`, `005b936c`) |
| **Gemini** | Not returned on Mobbin | Microsoft Copilot (iOS), DeepSeek (iOS), GitHub Copilot (iOS), Sana AI (Web) on Mobbin |
| **Spellbook** | Available (Web) | Inspected directly on Mobbin (`cd80ca53`) |
| **Harvey** | Not on Mobbin | Documented public UX: unified legal OS with Matter Vaults, specialized agents, LexisNexis-backed primary citations, and Word/Outlook add-ins. On Mobbin: Spellbook + Claude split artifact workspace. |
| **Legora (formerly Leya)** | Not on Mobbin | Documented public UX: collaborative workspace with *Tabular Review* matrix extracting clauses across contracts with click-through source text. On Mobbin: Contractbook + Spellbook. |
| **Clio** | Not on Mobbin | Documented public UX: cloud practice management + Clio Work / Manage AI over legal sources and matter files ($49+/user/month base tiers). On Mobbin: Copilot/Assembly (`27a26bef`) + Contractbook. |
| **LegalZoom** | Not on Mobbin | Documented public UX: step-by-step consumer intake wizard + AI business partner routing to network attorneys ($0 + state fees formation; ~$49/mo attorney plans). On Mobbin: Preply, Upwork, Contra for expert routing. |
| **Linear** | Available (Web) | Inspected directly on Mobbin (`b7c17da1`) |
| **Stripe** | Available (Web) | Inspected directly on Mobbin (`fae6f743`, `95c6cd1b`) |
| **Vercel** | Available (Web) | Inspected directly on Mobbin (`23fd83a5`) |
| **Framer** | Available (Web) | Inspected directly on Mobbin (`34f26fbd`, `7209c5ef`) |
| **Notion** | Not returned on query | ElevenLabs (`1ff9832d`) and Navan (`e7ba22e1`) for FAQ accordions; Going (`67511d51`) for structured SaaS footers. |
| **Raycast** | Not returned on query | Langdock (`b3db08cc`), Deel (`f6fae28c`), and Navattic (`b4b404cd`) for interactive product demo heroes. |

---

## 2. Mobbin Visual Reference Board (30 Verified Screens & Flows)

Every reference below was returned by Mobbin and inspected from its rendered preview before analysis.

### A. AI Assistants (Entry Points, Citations, Thinking States, Voice, Empty States, Mobile)

#### 1. ChatGPT — Prompt Composition with Attachment Chip & Voice Entry
1. **Product name:** ChatGPT (Web)
2. **Screen or flow:** Empty chat canvas with uploaded image chip and template carousel
3. **Reference link:** [ChatGPT Web Prompt & Upload Screen](https://mobbin.com/screens/fa37370a-0355-451d-a3a4-c3d6ba9a90a5?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Reduces blank-page hesitation when users want to analyze an existing file or pick a starting task.
5. **Interaction pattern:** Centered headline ("Ready when you are.") above a rounded composer card. Attached media appears as a removable thumbnail chip inside the top of the textarea, paired with a `+` menu, mode chip, mic button, and black submit arrow, with horizontal starter cards below.
6. **Why it works:** Putting the uploaded file preview inside the composer makes it obvious what the assistant will read before the user hits Send.
7. **How Vakeelapp adapts it:** Let users drop a rental agreement note, legal notice text, or case summary directly into Astra's composer, showing a removable attachment chip alongside quick legal starter cards.
8. **What NOT to copy:** Playful consumer visual cards (plushie/anime styles) that undermine legal seriousness and precision.

#### 2. ChatGPT — Focused Research Mode Switcher
1. **Product name:** ChatGPT (Web)
2. **Screen or flow:** Dedicated Research mode prompt composer
3. **Reference link:** [ChatGPT Web Research Mode Screen](https://mobbin.com/screens/e4eaf168-29b4-4161-be40-8bb97e1d9042?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Distinguishes quick conversational Q&A from deeper, multi-source research that takes longer and needs structured output.
5. **Interaction pattern:** Header copy shifts to "What are you researching?", placeholder updates to "Get a detailed report", and an active `Research` pill anchors inside the composer toolbar next to a waveform voice button.
6. **Why it works:** Sets clear expectations on depth and response time with one toggle instead of hiding modes in Settings.
7. **How Vakeelapp adapts it:** Keep mode selection simple inside Astra (such as English / Hindi / Hinglish plus Quick Clarity vs Notice Drafting) so users know what kind of output to expect.
8. **What NOT to copy:** Generic "Get a detailed report" copy; replace with jurisdiction-specific cues ("Ask about an Indian Act, court notice, or dispute").

#### 3. ChatGPT — Three-Column Structured Task Cards
1. **Product name:** ChatGPT (Web / Codex)
2. **Screen or flow:** First-task onboarding empty state with `Start` CTAs
3. **Reference link:** [ChatGPT Web Structured Starter Tasks](https://mobbin.com/screens/0ef48bf9-722a-48f6-b1b9-fe3f3d23eadf?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Helps first-time users test concrete, multi-sentence prompts without typing from scratch.
5. **Interaction pattern:** Three equal-width cards below a tabbed workspace (`Tasks | Code reviews | Archive`), each summarizing a multi-step job with an explicit `Start` button.
6. **Why it works:** Shows the depth of prompt the assistant can handle, teaching users by example rather than vague one-liners.
7. **How Vakeelapp adapts it:** Below Astra's composer, show three concrete Indian legal scenarios ("Landlord withholding security deposit", "Contested e-challan for a sold car", "Employer delaying full-and-final salary") with one-click start actions.
8. **What NOT to copy:** Developer jargon (`github-slideshow`, `main`, `1x`) or dense 5-line card paragraphs on mobile.

#### 4. ChatGPT — Mobile Document Summary & Floating Voice Bar
1. **Product name:** ChatGPT (iOS)
2. **Screen or flow:** Uploaded PDF conversation thread with structured summary
3. **Reference link:** [ChatGPT iOS PDF Summary Thread](https://mobbin.com/screens/99d5c146-6cad-457d-997d-70c7484d92ed?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Keeps long uploaded-document responses readable on narrow mobile screens while keeping follow-up input reachable.
5. **Interaction pattern:** Right-aligned file card above a compact user prompt bubble; scannable bold section headers and nested bullets in the response; floating bottom pill (`+ Ask`, mic, voice button) with a centered scroll-to-bottom button.
6. **Why it works:** Clear separation between attached evidence, user intent, and structured breakdown prevents wall-of-text fatigue.
7. **How Vakeelapp adapts it:** Render attached files clearly in the thread and organize Astra's reply into readable sections (`Applicable Law`, `Key Deadlines`, `What to Gather`, `Next Steps`).
8. **What NOT to copy:** Uncited claims without referencing which Indian Act or pasted clause supports them.

#### 5. Claude — Split-Pane Document Workspace & Dropzone
1. **Product name:** Claude (Web)
2. **Screen or flow:** Two-pane chat + live document/file preview workspace
3. **Reference link:** [Claude Web Split Artifact Workspace](https://mobbin.com/screens/72e05bff-4ccf-4118-a532-079bbe8eb65f?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Lets users inspect files, reasoning steps, and generated drafts side by side without losing chat context.
5. **Interaction pattern:** Left column shows conversational thread with collapsible gray tool-activity pills and a dropzone; right column shows file list and an instant editable preview pane.
6. **Why it works:** Separating conversation (left) from the living legal artifact (right) makes drafting a notice or building a case brief feel concrete.
7. **How Vakeelapp adapts it:** Keep Astra's Q&A in the center thread and open the structured Case File or editable Draft Canvas in the right panel (and accessible drawer on mobile).
8. **What NOT to copy:** Code-oriented file trees (`styles.css`, `.jsx`) or technical agent labels (`Fork verifier agent`).

#### 6. Claude — Thinking Trace, Structured Table & Legal-Safe Disclaimer
1. **Product name:** Claude (Web)
2. **Screen or flow:** Dark-mode analysis response with thinking summary and structured table
3. **Reference link:** [Claude Web Structured Analysis & Disclaimer](https://mobbin.com/screens/17a974ca-aef7-4859-94fd-031d571f3904?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Shows what the AI examined without flooding the main answer, and reminds users to verify AI outputs.
5. **Interaction pattern:** Collapsed single-line reasoning disclosure (`Examined... >`), clean 2-column comparison table, and persistent muted footer disclaimer directly under the input (`Claude is AI and can make mistakes. Please double-check responses.`).
6. **Why it works:** Collapsible reasoning builds confidence in thoroughness while keeping the primary answer crisp; the persistent footer manages liability expectations.
7. **How Vakeelapp adapts it:** Collapse Astra's retrieval context (`Reviewed Indian statutory framework >`), use tables when comparing forums or obligations, and anchor a clear disclaimer below every composer (`Legal information only, not formal legal advice. Verify statutory text before filing.`).
8. **What NOT to copy:** Dark-only high-contrast prose blocks without breathing room for long reading.

#### 7. Claude — Low-Friction AI Onboarding Flow
1. **Product name:** Claude (Web)
2. **Screen or flow:** Onboarding flow (17 screens; inspected intro, verification, and first-workspace landing)
3. **Reference link:** [Claude Web Onboarding Flow](https://mobbin.com/flows/0b72f658-84df-4d18-88e3-4255d758194f?tab=screens&utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Introduces AI capabilities and guardrails cleanly before dropping a user into the main workspace.
5. **Interaction pattern:** Warm canvas, calm editorial serif greeting, centered composer with attachment controls, and subtle recent-threads strip below.
6. **Why it works:** Feels calm, trustworthy, and unhurried—fitting for high-stakes reading rather than frantic dashboards.
7. **How Vakeelapp adapts it:** Use a warm serif greeting and centered composer in `/app` while keeping onboarding optional so someone with an urgent notice can ask immediately as a guest.
8. **What NOT to copy:** A 17-screen onboarding gate before a citizen in distress can ask their first legal question.

#### 8. Perplexity — Tabbed Answer/Links View, Source Pill & Follow-up Bar
1. **Product name:** Perplexity (Web)
2. **Screen or flow:** Answer page with top tabs (`Answer | Links | Images | Videos`), `1 source` pill, and follow-up bar
3. **Reference link:** [Perplexity Web Answer & Source Citations](https://mobbin.com/screens/4bb8f8e1-be0b-42b4-bc48-f8eab91c0182?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Lets users verify sources immediately without cluttering the prose answer.
5. **Interaction pattern:** Horizontal tab underline separates synthesized `Answer` from `Links` (sources). Below the answer sit compact action icons (copy, rewrite, listen, source count pill) and a persistent follow-up box.
6. **Why it works:** Treating sources as a primary inspectable element turns citations into verifiable evidence rather than decorative footnotes.
7. **How Vakeelapp adapts it:** Display extracted Indian statutory source chips alongside an explicit `"Referenced laws — verify exact text before filing"` note, plus 3 contextual follow-up buttons below each reply.
8. **What NOT to copy:** `Images` and `Videos` media tabs, which add noise to statutory and pre-litigation guidance.

#### 9. Perplexity — Queued Document Upload Table Modal
1. **Product name:** Perplexity (Web)
2. **Screen or flow:** Files modal with filter bar and per-file upload status (`Queued` / progress)
3. **Reference link:** [Perplexity Web File Upload Queue](https://mobbin.com/screens/02d41e9b-745a-4bd4-8e7f-89b0434acdd1?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Manages multi-document uploads and processing status transparently.
5. **Interaction pattern:** Centered modal showing searchable file list (`Name`, `Date`, `Status`), `+` add button, and progress feedback.
6. **Why it works:** Legal matters often involve multiple notices, receipts, and agreements; showing clear file status reassures users what is actually in context.
7. **How Vakeelapp adapts it:** Show attached files inside the Case File panel with transparent status—plain text files (`.txt`, `.md`, `.csv`) read into Astra context, while binary PDFs/images are clearly labeled as filename-only metadata until OCR is shipped.
8. **What NOT to copy:** Hiding file context behind tiny icons without showing which files Astra actually read.

#### 10. Perplexity — Mobile Inline Source Citations & Collapsible Step Trace
1. **Product name:** Perplexity (iOS)
2. **Screen or flow:** Mobile answer screen citing an uploaded attachment inline
3. **Reference link:** [Perplexity iOS Inline Attachment Citations](https://mobbin.com/screens/005b936c-e45c-4d07-b02d-de07d114c2cb?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Grounds claims on mobile without overflowing narrow screens.
5. **Interaction pattern:** Collapsible `1 step completed >` trace sits above crisp typography with compact monospace source badges at the end of grounded claims.
6. **Why it works:** Compact source pills keep narrow viewports scannable while signaling where claims come from.
7. **How Vakeelapp adapts it:** Render compact Act badges (`Model Tenancy Act, 2021`, `Motor Vehicles Act, 1988`) in both the `#demo` preview and `ChatPage` replies.
8. **What NOT to copy:** Unlabelled generic `Attachment` pills when multiple documents exist.

#### 11. Sana AI — Split-Screen Onboarding with Live Workspace Preview
1. **Product name:** Sana AI (Web)
2. **Screen or flow:** Onboarding flow (5 screens; inspected verification step with live product preview)
3. **Reference link:** [Sana AI Web Onboarding Flow](https://mobbin.com/flows/25b7b891-4e05-48de-8f71-5ef8fdc6b737?tab=screens&utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Eliminates dead-time friction during optional sign-in by previewing what awaits inside the workspace.
5. **Interaction pattern:** Left column holds clean sign-in and consent copy; right column displays a crisp product preview.
6. **Why it works:** Reinforces product value during sign-in without distracting marketing fluff.
7. **How Vakeelapp adapts it:** Keep `AuthPage` split-screen calm and functional, with a clear `"Continue as guest"` escape path and transparent demo login labeling.
8. **What NOT to copy:** Heavy dark-mode laptop angles that obscure readability on mobile—collapse the preview cleanly on small screens.

#### 12. Microsoft Copilot — Mobile Empty State with Horizontal Prompt Chips & Voice
1. **Product name:** Microsoft Copilot (iOS)
2. **Screen or flow:** Mobile new-conversation empty state
3. **Reference link:** [Microsoft Copilot iOS Empty State](https://mobbin.com/screens/22fc091d-197d-43d5-a093-a9616321ef05?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Fits greeting, suggested prompts, mode switch, upload, and voice mic comfortably within thumb reach on mobile.
5. **Interaction pattern:** Clean left-aligned greeting, generous breathing room, horizontally scrollable pill suggestions just above the bottom composer (`+`, mic, language).
6. **Why it works:** Puts interactive controls in the lower third where thumbs naturally rest while keeping the top calm.
7. **How Vakeelapp adapts it:** On mobile `/app`, keep Astra's greeting clean at the top and place tappable legal category chips (`Rights & Q&A`, `Draft Notice`, `Challan & Work`) right above the composer.
8. **What NOT to copy:** Casual trivia pills; keep suggestions grounded in real everyday Indian disputes.

#### 13. DeepSeek — Mobile Hold-to-Speak Voice Assistant & Reasoning Toggles
1. **Product name:** DeepSeek (iOS)
2. **Screen or flow:** Mobile voice-first empty state with mode toggles
3. **Reference link:** [DeepSeek iOS Hold-to-Speak Voice Bar](https://mobbin.com/screens/6ed73bb9-6aae-4140-86ee-0d44f6cfe551?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Lowers typing friction for users who prefer explaining a legal situation aloud on mobile.
5. **Interaction pattern:** Minimal centered mark, bottom composer with voice input bar alongside keyboard toggle and concise mode pills.
6. **Why it works:** Crucial for mobile-first Indian users explaining nuanced facts in English, Hindi, or Hinglish.
7. **How Vakeelapp adapts it:** Offer dual affordance in Astra—type directly or tap `Voice` to open `VoiceAgentModal` (powered by Cartesia `sonic-3` / `ink-whisper` with browser speech and typed fallback).
8. **What NOT to copy:** Hiding the keyboard input completely by default.

#### 14. GitHub — Mobile Bottom Tab Bar + Inline AI Trust Disclaimer
1. **Product name:** GitHub (iOS)
2. **Screen or flow:** Mobile AI tab empty state with floating bottom navigation
3. **Reference link:** [GitHub iOS Mobile Navigation & AI Disclaimer](https://mobbin.com/screens/b71b3de4-7408-4b01-a78c-e73a9e38118e?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Integrates an AI assistant cleanly alongside core app sections on mobile without trapping users inside chat.
5. **Interaction pattern:** Persistent mobile navigation paired with a crisp inline trust disclaimer (`Copilot uses AI. Check for mistakes.`).
6. **Why it works:** Users can move cleanly between Astra chat, saved cases, and advocate discovery while keeping AI limitations visible.
7. **How Vakeelapp adapts it:** Keep `AppShell` navigation consistent across `New Chat`, `Cases`, and `Find an Advocate`, with a constant legal-info reminder beneath composers.
8. **What NOT to copy:** Stacking too many floating bars when the mobile keyboard is open.

---

### B. Legal Tech, Document Upload, Document Editors & Expert Discovery

#### 15. Spellbook — Legal AI Workspace with Legal Sources & Privacy Microcopy
1. **Product name:** Spellbook (Web)
2. **Screen or flow:** Legal AI home composer with source selectors, workflow pills, and privacy notice
3. **Reference link:** [Spellbook Web Legal AI Home](https://mobbin.com/screens/cd80ca53-3853-4c7d-8b27-e699e34bf48c?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Bridges blank AI chat and specialized legal workflows while reassuring users on confidentiality.
5. **Interaction pattern:** Centered serif greeting, composer with legal-context controls, an inline lock icon (`Your data is secure and private`) directly beneath the input, and four task pills.
6. **Why it works:** Placing the lock-icon privacy note directly under the prompt box addresses hesitation at the exact moment a user types sensitive details.
7. **How Vakeelapp adapts it:** Place a compact lock-icon privacy line directly below the `#demo` and `/app` prompt boxes explaining how browser storage and HTTPS AI calls work.
8. **What NOT to copy:** Urgent orange `"Trial: 9 hours | Upgrade Now"` countdown banners—pressure tactics erode trust in legal tools.

#### 16. Contractbook — Structured Legal Document Editor with Variable Chips
1. **Product name:** Contractbook (Web)
2. **Screen or flow:** Agreement template editor with inline field chips and right-hand inspector
3. **Reference link:** [Contractbook Web Legal Document Editor](https://mobbin.com/screens/9b7c7f3b-fce3-4919-a7f3-de6c1fa62417?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Makes formal legal drafts editable by non-lawyers without losing structure or missing required placeholders.
5. **Interaction pattern:** Clean centered draft sheet with clearly marked editable fields (`[Recipient Name]`, `[Date]`) and plain-English guidance.
6. **Why it works:** Highlighted placeholders prevent accidental bracket omissions (`[INSERT NAME HERE]`) before sending a notice.
7. **How Vakeelapp adapts it:** In `Draft Canvas`, prompt Astra to output clean notice drafts with clear bracketed placeholders and allow one-click editing, copying, and `.txt` export.
8. **What NOT to copy:** Cluttered word-processor formatting toolbars that invite broken layout.

#### 17. Copilot (Assembly) — Party-Role Contract Review & Date Field Picker
1. **Product name:** Copilot (Assembly) (Web)
2. **Screen or flow:** Contract builder separating `Client inputs` vs `My inputs`
3. **Reference link:** [Copilot Web Contract Party Inputs](https://mobbin.com/screens/27a26bef-deaa-4f5d-b2d6-bbe821b2644d?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Clarifies who is responsible for providing facts, documents, and next steps.
5. **Interaction pattern:** Left navigation, central document sheet, and right-side grouped checklists separating responsibilities and deadlines.
6. **Why it works:** Role-based grouping turns dense legal text into a concrete preparation checklist.
7. **How Vakeelapp adapts it:** In `Case File` and the `#demo` snapshot, separate `Preparation Checklist` (`Documents & facts to gather`), `Limitation / Window`, and `Next Step`.
8. **What NOT to copy:** Top black trial-countdown bars (`You have 14 days left`).

#### 18. Lindy — Drag-and-Drop Document Upload Modal with Size & Type Clarity
1. **Product name:** Lindy (Web)
2. **Screen or flow:** Files upload dialog with drag-and-drop zone and per-file spinner
3. **Reference link:** [Lindy Web Document Upload Modal](https://mobbin.com/screens/7dcd57a7-d2e9-4742-bb0f-9e7b364c139b?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Prevents upload confusion by stating supported file types and constraints upfront.
5. **Interaction pattern:** Clear upload zone stating supported formats and limits, followed by an uploaded file list with explicit status.
6. **Why it works:** Stating format scope before selection avoids silent disappointment when a user attaches a scanned image or binary PDF.
7. **How Vakeelapp adapts it:** Clearly state in `/app` and `/app/chat`: *"Text files (.txt, .md, .csv) are read in full; PDF/image OCR is on our roadmap—paste key clauses directly in chat for review."*
8. **What NOT to copy:** Blocking message submission while waiting on attachment processing.

#### 19. Preply — Expert Discovery Directory with Transparent Session Pricing & Split Preview
1. **Product name:** Preply (Web)
2. **Screen or flow:** Filtered expert marketplace list with transparent session pricing and preview
3. **Reference link:** [Preply Web Expert Discovery Directory](https://mobbin.com/screens/2bc08d44-af44-4514-84e8-23a31de91eeb?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Helps anxious users compare professionals by specialty, language, price, and availability without opening multiple tabs.
5. **Interaction pattern:** Multi-facet top filter bar (`Practice Area`, `Language`, `Fee`, `Availability`), scannable cards with languages spoken, short factual bio, and explicit per-session rate.
6. **Why it works:** Putting transparent session fees and spoken languages right on the card removes fear of hidden retainers.
7. **How Vakeelapp adapts it:** Filter sample advocates by canonical practice area, spoken languages, fee cap, and weekly availability, paired with standardized `₹X / 30 min consult` pricing.
8. **What NOT to copy (CRITICAL BCI RULE 36):** Never copy `4.9 ★`, `"Super Tutor"`, `"Booked 10 times recently"`, or review counts—Bar Council of India Rule 36 prohibits star ratings, popularity counters, and promotional rankings for advocates.

#### 20. Upwork — Slide-Over Expert Profile Drawer with Consultation CTA
1. **Product name:** Upwork (Web)
2. **Screen or flow:** Expert profile slide-over drawer over dimmed search results
3. **Reference link:** [Upwork Web Expert Profile Drawer](https://mobbin.com/screens/3275000c-a6af-4811-b80a-0af0e4d88855?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Lets users inspect full credentials and request a time-boxed consultation while keeping filter context behind the modal.
5. **Interaction pattern:** Focused profile modal over dimmed results showing bio, credentials, consultation format, and a time-boxed consultation button (`30 min consult`).
6. **Why it works:** Separating a fixed-fee 30-minute consultation from open-ended legal representation lowers financial anxiety.
7. **How Vakeelapp adapts it:** Show a clean profile modal with `Courts practiced`, `Languages`, `Years at the Bar`, `Sample Profile` note, and a `"Review & request 30-min consult"` consent step attaching the Astra brief only after user confirmation.
8. **What NOT to copy (CRITICAL BCI RULE 36):** Never copy `"99% Job Success"`, `"Top Rated Plus"`, earnings badges, or `"94% match"` hype.

#### 21. Contra — Progressive Verification Badges & Clean Metadata Sidebar
1. **Product name:** Contra (Web)
2. **Screen or flow:** Minimalist profile with structured verification rows and rate sidebar
3. **Reference link:** [Contra Web Verification Badges & Metadata](https://mobbin.com/screens/5910744c-ea9b-4833-8e31-b05cc8ad6a69?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Explains *what* verification means rather than showing an unexplained checkmark.
5. **Interaction pattern:** Calm editorial bio paired with explicit verification rows and a bordered card listing Fee, Practice Area, City, and Languages.
6. **Why it works:** Honest, calm metadata builds more trust than generic "Verified!" badges—especially when clearly distinguishing live Bar checks from sample preview profiles.
7. **How Vakeelapp adapts it:** Label preview profiles honestly (`Sample Profile · Bar Verification Roadmap`) and show exact criteria (`Practice area`, `Courts`, `Languages`, `Fee`).
8. **What NOT to copy:** Gamified `"56% Complete profile"` nudges on public client views.

---

### C. Premium SaaS Websites (Hero, Demos, Pricing, FAQ Accordions, Footers)

#### 22. Linear — High-Trust Editorial Hero with Live Product Canvas
1. **Product name:** Linear (Web)
2. **Screen or flow:** Landing page hero featuring interactive-looking product window
3. **Reference link:** [Linear Web Landing Page Hero](https://mobbin.com/screens/b7c17da1-eac4-4a8d-b7e9-2b8d6ef30f66?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Communicates precision, speed, and product clarity above the fold without marketing buzzwords.
5. **Interaction pattern:** Minimal single-row navbar, restrained two-line headline, concise subtitle, and a razor-sharp product UI frame.
6. **Why it works:** Typographic restraint and showing real product mechanics signal engineering reliability.
7. **How Vakeelapp adapts it:** Pair `"Legal clarity. Before the courtroom."` with a concise problem-first lead, clean floating navbar, and an immediate interactive Astra demonstration below.
8. **What NOT to copy:** Cold developer-only dark monochrome across the entire page—keep Vakeelapp's warm chambers-and-alabaster-paper contrast.

#### 23. Framer — Dual-CTA Hero + Three-Pane Live Workspace Demo
1. **Product name:** Framer (Web)
2. **Screen or flow:** Marketing hero with dual CTAs and real multi-pane workspace preview
3. **Reference link:** [Framer Web Hero & Workspace Demo](https://mobbin.com/screens/34f26fbd-c019-4744-8556-2b131e691ac0?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Shows the human workspace and AI assistant working together on one structured artifact.
5. **Interaction pattern:** Primary + secondary CTA above a framed multi-pane interface showing conversation alongside a live structured artifact.
6. **Why it works:** Proves how the AI fits into a structured workflow instead of floating as a disconnected chat bubble.
7. **How Vakeelapp adapts it:** Frame Astra's chat column alongside the live `Case Snapshot` column (and stack them cleanly on mobile so snapshot stays visible).
8. **What NOT to copy:** Busy canvas toolbars or multi-user avatar clusters.

#### 24. Vercel — Single-Focus Search/Prompt Hero Entry Point
1. **Product name:** Vercel (Web / Domains)
2. **Screen or flow:** Ultra-minimalist hero centered around a single search/prompt input
3. **Reference link:** [Vercel Web Minimalist Search Hero](https://mobbin.com/screens/23fd83a5-6f8c-40bd-a3fb-7d07fb2ce4d0?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Removes distraction when the visitor's primary intent is describing their question immediately.
5. **Interaction pattern:** Generous breathing room, crisp 2-line display heading, short cadence subline, and direct prompt input.
6. **Why it works:** Respects the visitor's time and lets natural-language queries work right away without gating.
7. **How Vakeelapp adapts it:** Allow immediate question typing inside the `#demo` prompt box (and instant guest entry to `/app`) with zero login redirect.
8. **What NOT to copy:** Stripping out trust anchors—Indian citizens on a legal site need visible privacy and Bar-compliance clarity.

#### 25. Deel — Compliance Trust Bar, Timed Demo & Dual-CTA Hero
1. **Product name:** Deel (Web)
2. **Screen or flow:** Hero with top trust strip and framed product demo
3. **Reference link:** [Deel Web Compliance Hero & Demo](https://mobbin.com/screens/f6fae28c-075b-4878-beb1-63c65c0a3038?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Addresses compliance and data-handling concerns immediately for a regulated domain.
5. **Interaction pattern:** Clear primary + secondary CTAs paired with factual compliance badges and framed product preview.
6. **Why it works:** Leading with honest compliance framing calms anxiety before users share sensitive details.
7. **How Vakeelapp adapts it:** Include an explicit `#trust` section and status cues (`Indian statutory guidance · English, हिंदी & Hinglish`, plus clear `"Legal information, not formal legal advice"` notice).
8. **What NOT to copy:** Heavy enterprise sales CTAs (`Speak to sales`).

#### 26. Navattic — Interactive Demo Mode Toggle Above Product Preview
1. **Product name:** Navattic (Web)
2. **Screen or flow:** Segmented pill tabs directly above an interactive product showcase
3. **Reference link:** [Navattic Web Interactive Demo Tabs](https://mobbin.com/screens/b4b404cd-3704-4d0c-993b-80c86e84fbe7?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Lets visitors test multiple workflows inside the landing page without signing up first.
5. **Interaction pattern:** Pill tab switcher (`Rent deposit | Traffic e-challan | Unpaid salary`) anchored directly atop the framed interactive product window.
6. **Why it works:** Visitors prove to themselves that Astra works before deciding to open the full workspace.
7. **How Vakeelapp adapts it:** Pair the 3 scenario tabs and language toggle (`EN / HI / Hinglish`) directly atop `#demo`, where typing or clicking chips produces a real in-page Astra response, statutory citations, and snapshot update.
8. **What NOT to copy:** Tiny unreadable sub-thumbnails—keep every line in the demo legible on desktop and mobile.

#### 27. Stripe — Transparent Side-by-Side Fee Cards
1. **Product name:** Stripe (Web)
2. **Screen or flow:** Pricing comparison showing exact fee numbers and units
3. **Reference link:** [Stripe Web Transparent Pricing Tiers](https://mobbin.com/screens/fae6f743-87ee-41b7-8be1-197e0e23d874?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Eliminates "call for pricing" ambiguity and contradictory fee labels.
5. **Interaction pattern:** Large clear fee numerals paired with exact unit labels (`₹1,500 / 30 min consult`) and short factual lists.
6. **Why it works:** Clear numerals and consistent units build immediate financial trust.
7. **How Vakeelapp adapts it:** Standardize every fee label across `LandingPage` and `AdvocatesPage` to `₹X / 30 min consult`, removing contradictory `"first 15 minutes are free"` claims.
8. **What NOT to copy:** Dense developer sub-breadcrumbs on consumer views.

#### 28. ElevenLabs — Pricing FAQ Accordion with Direct "Ask" AI Escape Hatch
1. **Product name:** ElevenLabs (Web)
2. **Screen or flow:** FAQ accordion with an inline `Ask` trigger beside the heading
3. **Reference link:** [ElevenLabs Web Pricing FAQ Accordion](https://mobbin.com/screens/1ff9832d-c93b-4cba-b56a-82fc7fbe2ddb?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Keeps FAQs concise while offering an instant AI fallback if a visitor's specific question isn't listed.
5. **Interaction pattern:** Left-aligned FAQ intro paired with clean hairline rows, single expanded answer, and an explicit `"Ask Astra"` trigger.
6. **Why it works:** Prevents bloated 25-item FAQ walls while guiding visitors straight back to the core product.
7. **How Vakeelapp adapts it:** Keep 6 practical FAQs in `#faqs` and link directly to `/app` for any question not covered.
8. **What NOT to copy:** Credit/token rollover jargon.

#### 29. Navan — Scannable FAQ with Pre-Expanded Key Question
1. **Product name:** Navan (Web)
2. **Screen or flow:** Expandable FAQ where the #1 policy concern starts open
3. **Reference link:** [Navan Web Pricing FAQ & Feedback](https://mobbin.com/screens/e7ba22e1-3258-42a7-a6bf-6469e07bdaca?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Resolves the visitor's primary hesitation without requiring an extra click.
5. **Interaction pattern:** First FAQ item starts expanded (`openFaq === 0`) inside clean bordered/hairline rows.
6. **Why it works:** Pre-answering the core boundary question ("Is Astra legal advice or information?") builds credibility immediately.
7. **How Vakeelapp adapts it:** Start FAQ #1 expanded with a clear answer on Indian law scope, legal information vs formal representation, and guest access.
8. **What NOT to copy:** B2B expense-management terminology.

#### 30. Going — High-Contrast Multi-Column Footer with Clean Legal Links
1. **Product name:** Going (Web)
2. **Screen or flow:** Structured multi-column marketing footer with distinct legal bottom bar
3. **Reference link:** [Going Web Structured Footer](https://mobbin.com/screens/67511d51-e3c2-4976-a450-163415f12ca8?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
4. **Problem it solves:** Organizes product, discovery, and trust links cleanly while keeping legal disclaimers visible.
5. **Interaction pattern:** High-contrast dark footer divided into balanced link columns (`Product | Discovery & Account | Trust & Support`), anchored by a crisp legal bottom strip.
6. **Why it works:** Separates navigation utility from compliance disclosures cleanly on both desktop and mobile.
7. **How Vakeelapp adapts it:** Replace the single flat horizontal link row (and fix Framer's duplicate footer) with a 3-column structured footer and explicit Indian-law disclaimer bar.
8. **What NOT to copy:** 14+ SEO-stuffed resource links—keep columns focused and honest.

---

## 3. Indian Legal-Tech Competitor & Market Research

### Verified Competitor Profiles (Public Sources)

1. **Indian Kanoon** (`indiankanoon.org`)
   - **Positioning & Audience:** Free search engine for Indian laws, statutes, and 30M+ court judgments (Supreme Court, High Courts, Tribunals, District Courts, Law Commission reports), used daily by litigating advocates, law students, firms, and self-represented citizens.
   - **AI & Pricing:** Basic search is ₹0. Paid **Prism AI Suite** (Know Your Kanoon, Talk with Doc on IK, DocGen Hub, Case Predict AI, CounterArgument Generator, Upload and Chat, NoteIK, Query Alerts) costs **₹500/month** (~₹5,000/yr + 18% GST) for Premium and **₹1,500/month** (~₹15,000/yr + 18% GST) for Pro, plus usage-based API pricing.
   - **UX & Trust:** Utilitarian, early-2000s text-heavy interface. Very high professional trust as a raw lookup tool, though practitioners note it lacks curated headnotes/parallel citations (unlike SCC Online/Manupatra) and has a cramped mobile reading layout.

2. **LawRato** (`lawrato.com`)
   - **Positioning & Audience:** Consumer and SMB advocate-discovery marketplace across Indian cities, covering Divorce, Property, Criminal, Civil, Cheque Bounce, Corporate, and Supreme Court matters.
   - **Features & Pricing:** Free Q&A forum and directory browsing; **QuickConsult** phone calls, video, email, or in-person consults; dedicated "Case Managers" for routing. Consultation fees are set by individual advocates (often with up to 30% first-consult discounts), alongside fixed-cost standardized filings and notices.
   - **UX & Trust:** Conversion-heavy directory with conversational intake widgets. Moderate-high trust as a directory, though users report variable advocate responsiveness and post-consult fee opacity once independent retainers begin. Faces structural tension with **BCI Rule 36** / Madras HC (*P.N. Vignesh*) restrictions on lawyer ratings and rankings.

3. **Vakilsearch (Zolvit)** (`vakilsearch.com`)
   - **Positioning & Audience:** Digital-first legal, tax, IP, and compliance platform targeting startups, SMEs, freelancers, and consumers (Private Limited/LLP incorporation, GST, ITR, ROC filings, trademarks, agreements).
   - **AI & Pricing:** Uses conversational AI lead-qualification agents on landing pages and automated trademark/document tools. Packaged pricing: Starter incorporations typically ~₹999–₹1,499 (+ govt fees), Pro tiers ₹1,499–₹3,499+; standard 30-min consultations ~₹399 (often promo-discounted to ₹99, or per-minute tiers from ₹2.80/min).
   - **UX & Trust:** Smooth e-commerce checkout storefront, but polarized public reviews citing post-payment delays, unresponsive account managers, unexpected add-on charges, upselling, and refund friction.

4. **LegalKart** (`legalkart.com`)
   - **Positioning & Audience:** Dual-sided platform offering 24/7 instant consumer consultations ("Talk Now" in under 60 seconds across Indian regional languages) plus a SaaS Practice Management app for advocates.
   - **AI & Pricing:** AI-powered multilingual issue-to-lawyer matching, contract/document review, and automated drafting. Per-minute consultation model starting around **₹31/minute** (with ₹199 sign-up credits reported), plus fixed-fee property title verification and startup packages.
   - **UX & Trust:** Utility-focused mobile apps. Users value fast multilingual phone access, while complaints center on offline execution inconsistencies by matched lawyers, refund tracking, and document-loading friction.

5. **LawSikho** (`lawsikho.com`)
   - **Positioning & Audience:** Legal EdTech platform (Addictive Learning Technology Ltd.) serving law students, early/mid-career lawyers, CS/HR professionals, and remote job seekers.
   - **Features & Pricing:** Task-based diploma/certificate bootcamps, drafting evaluation, test prep, and remote job boards. Variable premium pricing (certificate courses to tens of thousands of INR for 1-year diplomas).
   - **UX & Trust:** Praised for practical drafting assignments, though public reviews criticize legacy LMS glitches, aggressive webinar sales funnels, and high upfront cost expectations.

6. **Lucio AI** (`lucioai.com`)
   - **Positioning & Audience:** Bengaluru-founded & NY-present enterprise AI legal workspace adopted by top Indian law firms (such as Trilegal and S&R Associates) and corporate legal teams.
   - **AI & Pricing:** **Lucio for Word / Outlook**, DMS integrations (iManage, NetDocuments, SharePoint, Dropbox), source-cited research, contract review, and redlining; SOC 2 Type II & ISO 27001:2022 certified. Flat **$149/user/month** subscription.

7. **CaseMine** (`casemine.com`)
   - **Positioning & Audience:** Litigating advocates, High Court/Supreme Court practitioners, and law firms needing precedent discovery.
   - **AI & Pricing:** **AMICUS AI** chat assistant, **CaseIQ** (upload a brief/petition to retrieve matching precedents automatically), Parallel Search, and CiteTEXT across SC (since 1950), HCs, and global courts. USD tiers (~$499–$999/yr Essential; ~$99/mo AI Pro; ~$149.99/mo AI Premium).

8. **MikeLegal** (`mikelegal.com`)
   - **Positioning & Audience:** Enterprise in-house teams (Reliance, Pidilite, CRED, BharatPe) and IP/commercial firms.
   - **AI & Pricing:** IP Suite (`MikeTM Search`, `MikeTM Watch`), Contract Suite (`Mike DocReview`, `Mike DocCompare`, `Mike DocChat`, `Mike CLM`), and `Mike Litigator`. Custom quote-based B2B pricing.

---

### Competitor Comparison Matrix (12 Dimensions)

| Dimension | Indian Kanoon | LawRato | Vakilsearch (Zolvit) | LegalKart | LawSikho | Lucio AI | CaseMine | MikeLegal |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Target audience** | Advocates, law students, firms, pro se citizens | Individuals & SMBs seeking local advocates | Startups, SMEs, founders, freelancers, consumers | Consumers needing quick advice + solo/mid advocates | Law students, upskilling lawyers, remote job seekers | Mid-to-large law firms & in-house teams | Litigators, HC/SC counsels, chambers, firms | Enterprise legal depts & IP-heavy firms |
| **Core promise** | Free, instant access to Indian statutes & 30M+ judgments | Find & consult local lawyers quickly | One-stop digital compliance, incorporation & tax filings | 24/7 multilingual legal talk in <60s + lawyer CRM | Practical, task-based legal skills & career prep | Faster drafting, redlining & diligence inside Word/DMS | AI-powered precedent discovery & litigation research | Automated IP protection, CLM & litigation ops |
| **Primary CTA** | Search box + Prism AI upgrade | "Talk to a Lawyer" / QuickConsult / Free Q&A | Package checkout ("Start Business" / ₹99–₹399 consult) | "Talk Now" (per-minute audio/video call) | Register for free webinar / Enroll in course | Book demo / Subscribe ($149/user/mo) | Start free trial / Upload brief to CaseIQ | Request tailored enterprise demo |
| **Product experience** | Utilitarian web search + text pages + Prism tools | Directory + lead-capture widget + Case Managers | E-commerce storefront + compliance dashboard | Mobile-first call routing + Lawyer CRM app | Web LMS + live cohorts + assignment portal | Web workspace + native Word/Outlook add-ins | Research portal + brief visualizer + AMICUS chat | Modular B2B enterprise suites |
| **AI capabilities** | **Prism AI**: KYK, Talk with Doc, DocGen, Case Predict | Conversational intake/routing chatbots | Lead-routing AI + automated TM search | AI multilingual matching, contract scan & drafting | Minimal core AI product; teaches AI/tech law | Cited research, multi-doc review, redlining | **AMICUS AI**, **CaseIQ** contextual matching | `Mike DocChat`, `DocReview`, `DocCompare` |
| **Legal source transparency** | **Very High**: direct primary judgments & "Cited by" | Low (human advice; general Q&A articles only) | Low (service execution focus) | Low-Medium (human counsel + basic doc scan) | Medium (academic/practical material) | **High**: inline citations to external & DMS docs | **Very High**: CiteTEXT quotes & SC/HC data | Medium (internal clause grounding) |
| **Advocate discovery** | None | **Core**: city/practice directory + ratings + Case Manager | Indirect (internal/partner CA/CS/lawyer assignment) | **Core**: instant algorithmic call matching | Job board only (not consumer discovery) | None (B2B tool for lawyers) | None (research tool for lawyers) | None (enterprise workflow tool) |
| **Pricing transparency** | **High**: Free search; ₹500/₹1,500/mo Prism (+GST) | **Medium**: fixed packages clear; retainers vary | **Medium**: low entry promos; add-on complaints | **High for calls**: ~₹31/min upfront; packages vary | **Medium**: upfront course fees | **High**: flat $149/user/month listed | **High**: transparent tiers (~$499–$1,499/yr) | **Low**: custom enterprise quote only |
| **Trust indicators** | 30M+ court docs, decades of practitioner use | "Verified" profiles, bar/city filters, reviews | Brand scale, review volume (polarized reviews) | Encrypted calls, store ratings, verified lawyers | Public founder presence, alumni outcomes | SOC 2 Type II, ISO 27001:2022, zero public training | SC coverage since 1950, institutional users | Major enterprise logos |
| **Design strengths** | Zero-bloat speed; scannable citation hyperlinks | Clear practice-area taxonomy & urgent CTAs | Clean e-commerce comparison before checkout | Fast mobile onboarding & regional languages | Structured task-based curriculum outline | Clean workspace embedded in Word/Outlook | Visual CaseIQ mapping & structured citator | Purpose-built IP & CLM dashboards |
| **UX weaknesses** | Dated UI, cramped mobile reading, no citizen triage | Commercial rating/ranking exposure under BCI Rule 36; cold handoff | Post-payment friction, upselling & support lag | Call-first rush without pre-call document clarity | Clunky legacy LMS UX; aggressive funnels | $149/mo out of reach for citizens & solo juniors | High USD pricing & dense litigator-first UI | Inaccessible to consumers or solo advocates |
| **Differentiation opportunity** | Lacks plain-English pre-courtroom guidance & advocate handoff | Add AI pre-triage & remove BCI-risky star ratings | Replace upsells with clarity + neutral counsel | Let users understand documents *before* paying ₹31/min | Irrelevant to urgent citizen disputes | Consumer/SMB pre-courtroom clarity in INR | Accessible citizen language + advocate bridge | Self-serve consumer & solo advocate access |

---

## 4. BCI Rule 36 & *P.N. Vignesh v. Bar Council* Legal-UX Constraints

Under **Rule 36 of the Bar Council of India (BCI) Rules** (Standards of Professional Conduct and Etiquette) and the Madras High Court's ruling in *P.N. Vignesh v. Bar Council of India & Ors.*, advocates in India are prohibited from soliciting work or advertising directly or indirectly through online platforms.

For Vakeelapp's UI and copy, this sets hard design boundaries:
1. **No star ratings or client reviews:** Never render `4.9 ★`, review counts, or client testimonials on advocate cards or drawers.
2. **No commercial rankings or promotional superlatives:** Strip `"Top Rated"`, `"Best"`, `"Popular"`, `"Featured Match"`, `"94% fit"`, or paid-boost badges.
3. **No unverified case-win counts:** Never show `"320 cases*"` or implied success metrics.
4. **Neutral, factual metadata only:** Display only objective criteria—name, practice focus, cities/courts practiced, spoken languages, years at the Bar, consultation format, fixed transparent consultation fee (`₹X / 30 min consult`), next availability, and explicit sample-profile labeling until live Bar Council verification is integrated.

---

## 5. Vakeelapp's Strategic Positioning Opportunity

The Indian legal-tech market is fragmented across three disconnected poles:
- **Raw Research Engines (Indian Kanoon, CaseMine):** Strong statutory grounding, but dense litigator interfaces unreadable for an ordinary citizen dealing with a withheld rent deposit or traffic challan.
- **Enterprise Legal AI (Lucio AI, MikeLegal):** Modern workspaces and strong security posture, priced ($149/user/month or custom B2B) exclusively for large law firms and corporate legal teams.
- **Consumer Marketplaces & Filing Factories (LawRato, Vakilsearch, LegalKart):** Built around urgent lead capture, per-minute call meters (~₹31/min), or checkout funnels—pushing users to pay before they even understand their own legal position, while relying on ratings that clash with BCI Rule 36.

### Where Vakeelapp + Astra Wins ("Legal clarity. Before the courtroom.")
1. **Clarity before the clock starts ticking:** Let everyday people ask a question in English, Hindi, or Hinglish—as a guest, with zero login wall—to understand which Indian laws apply, check limitation windows, organize evidence into a structured brief, and draft an initial notice before spending a rupee on an advocate call.
2. **BCI Rule 36 compliant advocate discovery:** Replace commercialized star ratings and algorithmic match percentages with India's cleanest neutral directory: factual practice focus, courts, languages, years at the Bar, transparent 30-minute consultation fees, and explicit-consent brief handoff.
3. **Editorial dignity over lead-gen clutter:** Combine calm chambers-and-paper editorial typography (Linear/Framer craft) with Perplexity-style source transparency and Spellbook-style inline privacy reassurance directly beneath the prompt box.
