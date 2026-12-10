import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  AudioLines,
  Check,
  ChevronDown,
  FileText,
  Lock,
  Plus,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { BrandMark } from '../components/BrandMark'
import { openCommandPalette } from '../components/CommandPalette'
import { LivePromptHint } from '../components/MotionPrimitives'
import { SpotlightCard } from '../components/SpotlightCard'
import { AnimatedNumber } from '../components/open-source/AnimatedNumber'
import { BorderBeam } from '../components/open-source/BorderBeam'
import { ClickSpark } from '../components/open-source/ClickSpark'
import { DotPattern } from '../components/open-source/DotPattern'
import { Magnetic } from '../components/open-source/Magnetic'
import { ScrollProgressLine } from '../components/open-source/ScrollProgressLine'
import { SplitTextReveal } from '../components/open-source/SplitTextReveal'
import {
  ADVOCATES_LIST,
  CAPABILITIES_LIST,
  LANDING_FAQS,
  LANDING_SCENARIOS,
  LANDING_TOPICS,
} from '../data/mockData'
import { useAuth } from '../lib/auth'
import { streamVakeelAI } from '../lib/chatApi'
import { inferCaseMeta } from '../lib/chatHelpers'
import { getTranslations, LanguageMode } from '../lib/i18n'
import '../styles/landing.css'

interface LocalizedCopy {
  userMsg: string
  aiMsg: string
  citations: string[]
}

const HERO_SCENARIOS = [
  {
    id: 'rent',
    label: 'Rent deposit',
    snapshotTitle: 'Rent deposit · ₹80,000 claim',
    readiness: 84,
    bullets: [
      'Signed leave & license agreement',
      'Key handover date & zero-damage proof',
      '15-day formal demand notice',
    ],
    nextStep: 'Draft a demand notice or review with counsel.',
    chips: ['Demand notice', 'Handover proof', 'Timeline'],
    chipPrompts: {
      'Demand notice':
        'Draft a formal legal demand notice to my Mumbai landlord for returning my ₹80,000 security deposit.',
      'Handover proof':
        'I have WhatsApp photos of key handover and zero damages — is that strong proof?',
      Timeline: 'How many days notice should I give before filing a rent deposit recovery claim?',
    } as Record<string, string>,
    localized: {
      English: {
        userMsg:
          "My Mumbai landlord hasn't returned my ₹80,000 security deposit 45 days after handover.",
        aiMsg:
          'Under the Model Tenancy Act, 2021 and Maharashtra Rent Control rules, a landlord cannot withhold a deposit beyond handover without itemised, provable damage deductions. Start by sending a 15-day written demand notice with your handover proof.',
        citations: ['Model Tenancy Act, 2021', 'Maharashtra Rent Control Act, 1999'],
      },
      Tamil: {
        userMsg:
          'வீட்டுச் சாவியை ஒப்படைத்து 45 நாட்கள் ஆகியும் என் ₹80,000 வாடகை பாதுகாப்பு முன்பணத்தை வீட்டு உரிமையாளர் திருப்பித் தரவில்லை.',
        aiMsg:
          'Model Tenancy Act, 2021 மற்றும் Maharashtra Rent Control விதிகளின்படி, நிரூபிக்கப்பட்ட சேதத்திற்கான எழுத்துப்பூர்வ கணக்கு இல்லாமல் வாடகை முன்பணத்தைத் தடுத்து வைக்க முடியாது. சாவி ஒப்படைப்பு ஆதாரத்துடன் 15 நாட்கள் கால அவகாசம் கொடுத்து சட்ட அறிவிப்பு அனுப்புங்கள்.',
        citations: ['Model Tenancy Act, 2021', 'Maharashtra Rent Control Act, 1999'],
      },
    } as Record<LanguageMode, LocalizedCopy>,
  },
  {
    id: 'traffic',
    label: 'Traffic e-challan',
    snapshotTitle: 'Traffic e-challan · Contest enquiry',
    readiness: 76,
    bullets: [
      'Parivahan e-challan number & section',
      'Sale receipt / DigiLocker RC record',
      'Virtual Traffic Court or Lok Adalat',
    ],
    nextStep: 'Check Parivahan status or contest in Virtual Court.',
    chips: ['Sold vehicle', 'Notice details', 'DigiLocker RC'],
    chipPrompts: {
      'Sold vehicle':
        'I got a Bengaluru traffic e-challan for a car I sold last year — how do I contest it?',
      'Notice details': 'I got an SMS e-challan photo without my helmet — how do I verify it?',
      'DigiLocker RC':
        'Police asked for original RC at the roadside; can I show DigiLocker instead?',
    } as Record<string, string>,
    localized: {
      English: {
        userMsg: 'I got a traffic e-challan for a car I sold last year. What should I do?',
        aiMsg:
          'Under the Motor Vehicles Act, 1988 (§50), verify whether RTO ownership transfer was completed. Keep your Form 29/30 acknowledgement and sale receipt ready, then file a grievance on the Parivahan portal or appear before Virtual Traffic Court / Lok Adalat.',
        citations: ['Motor Vehicles Act, 1988'],
      },
      Tamil: {
        userMsg: 'நான் கடந்த ஆண்டு விற்ற காருக்கு இப்போது போக்குவரத்து இ-சலான் வந்துள்ளது. நான் என்ன செய்ய வேண்டும்?',
        aiMsg:
          'Motor Vehicles Act, 1988 (§50)-இன் கீழ் RTO உரிமை மாற்றம் முழுமையடைந்துள்ளதா என சரிபார்க்கவும். Form 29/30 ரசீது மற்றும் விற்பனை ஒப்பந்த ஆதாரத்துடன் Parivahan போர்டல் அல்லது Virtual Traffic Court / Lok Adalat-இல் ஆட்சேபனை பதிவு செய்யுங்கள்.',
        citations: ['Motor Vehicles Act, 1988'],
      },
    } as Record<LanguageMode, LocalizedCopy>,
  },
  {
    id: 'salary',
    label: 'Unpaid salary',
    snapshotTitle: 'Employment · F&F settlement',
    readiness: 80,
    bullets: [
      'Offer letter & last 3 payslips',
      'Resignation & exit-clearance emails',
      'Written demand & Labour Commissioner',
    ],
    nextStep: 'Prepare an HR escalation email or consult counsel.',
    chips: ['F&F notice', 'Email trail', 'Labour office'],
    chipPrompts: {
      'F&F notice':
        'Draft a polite but firm legal demand email for my two months unpaid salary and relieving letter.',
      'Email trail': 'My HR acknowledged exit clearance on email — what should I attach next?',
      'Labour office': 'Which authority handles unpaid IT salary complaints in Bengaluru?',
    } as Record<string, string>,
    localized: {
      English: {
        userMsg: 'My employer delayed 2 months of salary after I resigned cleanly.',
        aiMsg:
          'Earned wages after a completed notice period cannot be withheld arbitrarily. Under the Payment of Wages Act and State Shops & Establishments rules, send a formal HR escalation email with your exit clearance, then approach the Labour Commissioner if unpaid.',
        citations: ['Payment of Wages Act, 1936'],
      },
      Tamil: {
        userMsg: 'நான் அறிவிப்பு காலத்தை முடித்து ராஜினாமா செய்த பிறகும் நிறுவனம் 2 மாத சம்பளத்தை நிறுத்தி வைத்துள்ளது.',
        aiMsg:
          'அறிவிப்பு காலத்தை முடித்த பிறகு உழைத்த ஊதியத்தைத் தன்னிச்சையாகத் தடுக்க முடியாது. Payment of Wages Act மற்றும் மாநில Shops & Establishments சட்டத்தின் கீழ் HR-க்கு எழுத்துப்பூர்வ கோரிக்கை மின்னஞ்சல் அனுப்பி, பின்னர் Labour Commissioner-ஐ அணுகலாம்.',
        citations: ['Payment of Wages Act, 1936'],
      },
    } as Record<LanguageMode, LocalizedCopy>,
  },
] as const

const HOW_STEPS = [
  {
    num: '01 · Ask',
    title: 'Explain in your own words',
    detail:
      'Type or speak in English or Tamil (தமிழ்). No account or legal jargon required to start.',
  },
  {
    num: '02 · Understand',
    title: 'See which Indian laws apply',
    detail:
      'Read plain-language statutory context, relevant forums, and common limitation deadlines.',
  },
  {
    num: '03 · Organise',
    title: 'Check records & draft a notice',
    detail:
      'Track missing facts, paste key clauses, and edit a demand notice or reply inside Draft Canvas.',
  },
  {
    num: '04 · Take action',
    title: 'Decide your next step',
    detail:
      'Export your .txt draft to send yourself, or review sample advocate profiles with fixed fees upfront.',
  },
]

const TRUST_CARDS = [
  {
    id: 'info-not-advice',
    icon: Scale,
    title: 'Information, not legal advice',
    body: 'Wakil explains Indian statutes, deadlines, and preparation steps. It is not an advocate, creates no lawyer-client relationship, and cannot represent you in court.',
  },
  {
    id: 'sources',
    icon: FileText,
    title: 'How legal sources work',
    body: 'Wakil highlights relevant Acts and sections in plain language. Always verify the exact statutory text and local state rules before filing or sending a notice.',
  },
  {
    id: 'data-files',
    icon: Lock,
    title: 'How your data & files are handled',
    body: 'In this preview, case threads and settings stay locally in your browser (localStorage). Submitted prompts and plain-text snippets are sent over HTTPS to the AI/voice API; binary PDFs and images are not uploaded for OCR.',
  },
  {
    id: 'consent',
    icon: ShieldCheck,
    title: 'Explicit consent before sharing',
    body: 'Our team may review your case and route a lawyer privately if you apply in chat.',
  },
]

const SPRING = { type: 'spring' as const, stiffness: 100, damping: 20 }

export function LandingPage() {
  const navigate = useNavigate()
  const reduced = useReducedMotion()
  const {
    user,
    languageMode,
    setLanguageMode,
    createCaseFromPrompt,
    appendMessage,
    sendUserMessage,
  } = useAuth()

  const [heroPrompt, setHeroPrompt] = useState('')
  const [scenarioId, setScenarioId] = useState<string>('rent')
  const [activeChip, setActiveChip] = useState<string | null>(null)
  const [traceOpen, setTraceOpen] = useState(false)

  // Live custom demo state
  const [demoMode, setDemoMode] = useState<'preset' | 'custom'>('preset')
  const [demoStatus, setDemoStatus] = useState<'preset' | 'streaming' | 'live' | 'offline'>(
    'preset'
  )
  const [customQuery, setCustomQuery] = useState('')
  const [customReply, setCustomReply] = useState('')
  const [customCitations, setCustomCitations] = useState<string[]>([])
  const demoAbortRef = useRef<AbortController | null>(null)
  const demoInputRef = useRef<HTMLInputElement>(null)

  // Section 04 active category
  const [activeEverydayId, setActiveEverydayId] = useState<string>(LANDING_SCENARIOS[0].id)

  // Section 08 FAQ accordion
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const mobileToggleRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    return () => {
      demoAbortRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (!mobileNavOpen) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMobileNavOpen(false)
        mobileToggleRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileNavOpen])

  const t = getTranslations(languageMode).landing

  const activeScenario =
    HERO_SCENARIOS.find((s) => s.id === scenarioId) || HERO_SCENARIOS[0]
  const localizedPreset = activeScenario.localized[languageMode] || activeScenario.localized.English

  const activeEveryday =
    LANDING_SCENARIOS.find((s) => s.id === activeEverydayId) || LANDING_SCENARIOS[0]

  // Guest-first workspace destination (no forced login gate)
  const askTarget = '/app'

  function launchPrompt(text: string) {
    const trimmed = text.trim()
    if (!trimmed) {
      navigate('/app')
      return
    }
    const created = createCaseFromPrompt(trimmed)
    navigate(`/app/chat/${created.id}`)
    void sendUserMessage(created.id, trimmed)
  }

  async function runDemoQuery(rawText: string) {
    const query = rawText.trim()
    if (!query) return

    demoAbortRef.current?.abort()
    const controller = new AbortController()
    demoAbortRef.current = controller

    setDemoMode('custom')
    setDemoStatus('streaming')
    setCustomQuery(query)
    setCustomReply('')
    setCustomCitations([])
    setHeroPrompt('')

    const result = await streamVakeelAI([{ role: 'user', content: query }], {
      language: languageMode,
      callbacks: {
        signal: controller.signal,
        onToken: (partial) => {
          setCustomReply(partial)
        },
      },
    })

    if (result.aborted) return

    setCustomReply(result.reply)
    setCustomCitations(result.citations)
    setDemoStatus(result.fromLiveApi ? 'live' : 'offline')
  }

  function handleDemoSubmit(e: React.FormEvent) {
    e.preventDefault()
    const text = heroPrompt.trim() || localizedPreset.userMsg
    void runDemoQuery(text)
  }

  function handlePrefillChip(promptText: string, tagLabel: string) {
    setActiveChip(tagLabel)
    setHeroPrompt(promptText)
    demoInputRef.current?.focus()
  }

  function continueDemoInWorkspace() {
    const promptToSave =
      demoMode === 'custom' && customQuery.trim()
        ? customQuery.trim()
        : localizedPreset.userMsg
    const replyToSave =
      demoMode === 'custom' && customReply.trim()
        ? customReply.trim()
        : localizedPreset.aiMsg
    const citationsToSave =
      demoMode === 'custom' ? customCitations : localizedPreset.citations

    const created = createCaseFromPrompt(promptToSave)
    if (replyToSave) {
      const nowTime = new Date().toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })
      appendMessage(created.id, {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        content: replyToSave,
        timestamp: `TODAY · ${nowTime.toUpperCase()}`,
        citations: citationsToSave,
        modelUsed:
          demoStatus === 'live'
            ? 'wakil-normal'
            : demoStatus === 'offline'
              ? 'offline-fallback'
              : 'sample-preview',
        isInitialAnalysis: true,
      })
    }
    navigate(`/app/chat/${created.id}`)
  }

  // Derive live snapshot metadata when in custom query mode
  const customMeta =
    demoMode === 'custom' && customQuery.trim() ? inferCaseMeta(customQuery) : null
  const displayedUserMsg =
    demoMode === 'custom' ? customQuery : localizedPreset.userMsg
  const displayedAiMsg =
    demoMode === 'custom'
      ? customReply || 'Reviewing Indian statutory framework…'
      : localizedPreset.aiMsg
  const displayedCitations =
    demoMode === 'custom' ? customCitations : localizedPreset.citations

  const snapshotTitle = customMeta
    ? `${customMeta.title}${customMeta.amountLabel !== 'General enquiry' ? ` · ${customMeta.amountLabel}` : ''}`
    : activeScenario.snapshotTitle
  const snapshotReadiness = customMeta ? customMeta.strengthScore : activeScenario.readiness
  const snapshotChecklist = customMeta
    ? [
        `Jurisdiction: ${customMeta.city}`,
        `Forum: ${customMeta.forum}`,
        customMeta.nextStep,
      ]
    : activeScenario.bullets
  const snapshotNextStep = customMeta ? customMeta.nextStep : activeScenario.nextStep

  const statusPillLabel =
    demoStatus === 'streaming'
      ? t.statusStreaming
      : demoStatus === 'live'
      ? t.statusLive
      : demoStatus === 'offline'
      ? t.statusOffline
      : t.statusPreset

  return (
    <div id="top" className="landing-page">
      <ScrollProgressLine />

      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      {/* Sticky Floating Pill Navigation */}
      <div className="floating-nav-wrap">
        <nav className="floating-nav" aria-label="Main navigation">
          <BrandMark to="/" />

          <div className="floating-nav-links">
            <a href="#demo">Demo</a>
            <a href="#how-it-works">How it works</a>
            <a href="#everyday">Scenarios</a>
            <a href="#find-a-lawyer">Advocates</a>
            <Link to="/advocates/join">For lawyers</Link>
            <a href="#trust">Trust</a>
            <a href="#faqs">FAQs</a>
          </div>

          <div className="floating-nav-actions">
            <button
              type="button"
              onClick={openCommandPalette}
              className="nav-login-link nav-cmd-btn"
              title="Open command search (Ctrl/Cmd + K)"
              aria-label="Search commands and cases"
              style={{
                border: '1px solid rgba(244,241,232,0.12)',
                background: 'rgba(244,241,232,0.03)',
                cursor: 'pointer',
                alignItems: 'center',
                gap: 6,
                padding: '6px 10px',
              }}
            >
              <Search size={13} strokeWidth={1.75} aria-hidden="true" />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5 }}>⌘K</span>
            </button>

            <Link to={user ? '/app' : '/login'} className="nav-login-link">
              {user ? user.name : 'Log in'}
            </Link>

            <Magnetic intensity={0.2}>
              <Link to={askTarget} className="btn-island btn-island-sm">
                <span>Ask Vakeel AI</span>
                <span className="btn-island-circle" aria-hidden="true">
                  <ArrowUpRight size={13} strokeWidth={1.75} />
                </span>
              </Link>
            </Magnetic>

            <button
              ref={mobileToggleRef}
              type="button"
              className="nav-mobile-toggle"
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileNavOpen}
              aria-controls="landing-mobile-drawer"
              onClick={() => setMobileNavOpen((o) => !o)}
            >
              <span
                className="ham-line"
                style={{
                  transform: mobileNavOpen
                    ? 'translateY(0) rotate(45deg)'
                    : 'translateY(-3.5px)',
                }}
              />
              <span
                className="ham-line"
                style={{
                  transform: mobileNavOpen
                    ? 'translateY(0) rotate(-45deg)'
                    : 'translateY(3.5px)',
                }}
              />
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              id="landing-mobile-drawer"
              initial={reduced ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -8 }}
              transition={SPRING}
              style={{
                pointerEvents: 'auto',
                maxWidth: 860,
                margin: '10px auto 0',
                borderRadius: 20,
                background: 'rgba(14, 14, 12, 0.96)',
                backdropFilter: 'blur(20px)',
                border: '1px solid var(--line-strong)',
                padding: '16px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              {[
                { label: 'Demo', href: '#demo' },
                { label: 'How it works', href: '#how-it-works' },
                { label: 'Scenarios', href: '#everyday' },
                { label: 'Advocates', href: '#find-a-lawyer' },
                { label: 'Trust', href: '#trust' },
                { label: 'FAQs', href: '#faqs' },
              ].map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileNavOpen(false)}
                  style={{
                    fontSize: 15,
                    color: 'var(--ink)',
                    fontWeight: 500,
                    minHeight: 44,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {item.label}
                </a>
              ))}
              <Link
                to="/advocates/join"
                onClick={() => setMobileNavOpen(false)}
                style={{
                  fontSize: 15,
                  color: 'var(--ink)',
                  fontWeight: 500,
                  minHeight: 44,
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                For lawyers
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false)
                  openCommandPalette()
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  minHeight: 44,
                  textAlign: 'left',
                  fontSize: 14,
                  color: 'var(--muted)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                Quick search & commands (⌘K)
              </button>
              <Link
                to={user ? '/app' : '/login'}
                onClick={() => setMobileNavOpen(false)}
                style={{
                  fontSize: 14,
                  color: 'var(--lime)',
                  paddingTop: 10,
                  minHeight: 44,
                  display: 'flex',
                  alignItems: 'center',
                  borderTop: '1px solid var(--line-subtle)',
                }}
              >
                {user ? `Open workspace (${user.name})` : 'Log in / Demo account'}
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <main id="main-content">
        {/* 01. Hero */}
        <section className="chambers-hero">
          <div
            className="chambers-hero-media"
            style={{ backgroundImage: "url('/images/hero-chambers.jpg')" }}
            aria-hidden="true"
          />
          <div className="chambers-hero-scrim" aria-hidden="true" />

          <div className="chambers-hero-inner">
            <motion.div
              className="chambers-hero-copy"
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING}
            >
              <div className="chambers-eyebrow" style={{ marginBottom: 0 }}>
                {t.eyebrow}
              </div>

              <h1 className="hero-display">
                <SplitTextReveal key={`${languageMode}-top`} text={t.heroTop} />
                <span className="hero-display-italic">
                  <SplitTextReveal key={`${languageMode}-italic`} text={t.heroItalic} delay={0.18} />
                </span>
              </h1>

              <p className="hero-lead">
                {t.heroLead}
              </p>

              <ClickSpark sparkColor="#D7F36A">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 24,
                    flexWrap: 'wrap',
                    marginTop: 6,
                  }}
                >
                  <Magnetic intensity={0.25}>
                    <Link to={askTarget} className="btn-island">
                      <span>{t.askBtn}</span>
                      <span className="btn-island-circle" aria-hidden="true">
                        <ArrowUpRight size={15} strokeWidth={1.75} />
                      </span>
                    </Link>
                  </Magnetic>

                  <a href="#demo" className="editorial-text-cta">
                    <span>{t.seeHowBtn}</span>
                    <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
                  </a>
                </div>
              </ClickSpark>
            </motion.div>
          </div>

          <div className="hero-bottom-strip">
            <div className="hero-bottom-inner">
              {LANDING_TOPICS.slice(0, 4).map((topic) => (
                <span key={topic} className="hero-statute-item">
                  {topic}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* 02. Interactive Product Demo */}
        <section
          id="demo"
          className="paper-section"
          style={{ position: 'relative', overflow: 'hidden' }}
        >
          <DotPattern width={24} height={24} cr={1} color="rgba(17, 17, 14, 0.14)" />

          <div className="section-inner" style={{ position: 'relative', zIndex: 1 }}>
            <div className="paper-header-split">
              <div>
                <div className="paper-eyebrow">{t.demoEyebrow}</div>
                <h2 className="editorial-h2">
                  {t.demoTitleTop}{' '}
                  <br />
                  <span className="accent-italic">{t.demoTitleItalic}</span>
                </h2>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 18,
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontSize: 15,
                    lineHeight: 1.62,
                    color: 'var(--paper-muted)',
                    maxWidth: '42ch',
                  }}
                >
                  {t.demoSub}
                </p>
                <Magnetic intensity={0.22}>
                  <button
                    type="button"
                    onClick={continueDemoInWorkspace}
                    className="btn-ink-island"
                  >
                    <span>{t.openWorkspaceBtn}</span>
                    <span className="btn-island-circle" aria-hidden="true">
                      <ArrowUpRight size={14} strokeWidth={1.75} />
                    </span>
                  </button>
                </Magnetic>
              </div>
            </div>

            <motion.div
              className="mineral-slab"
              style={{ backgroundImage: "url('/images/mineral-slate.jpg')" }}
              initial={reduced ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={SPRING}
            >
              <div className="mineral-slab-scrim" aria-hidden="true" />

              <div className="product-window" style={{ position: 'relative' }}>
                <BorderBeam
                  duration={12}
                  borderRadius={18}
                  colorFrom="rgba(244, 241, 232, 0.28)"
                  colorTo="rgba(244, 241, 232, 0.06)"
                />

                <div className="window-topbar">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div className="scenario-bar" role="tablist" aria-label="Example scenarios">
                      {HERO_SCENARIOS.map((sc) => {
                        const isActive = demoMode === 'preset' && sc.id === activeScenario.id
                        return (
                          <button
                            key={sc.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            className={`scenario-tab ${isActive ? 'active' : ''}`}
                            onClick={() => {
                              demoAbortRef.current?.abort()
                              setDemoMode('preset')
                              setDemoStatus('preset')
                              setScenarioId(sc.id)
                              setActiveChip(null)
                            }}
                          >
                            {isActive && (
                              <motion.span
                                layoutId="hero-scenario-pill"
                                className="scenario-tab-bg"
                                transition={SPRING}
                              />
                            )}
                            <span style={{ position: 'relative', zIndex: 1 }}>{sc.label}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div className="demo-lang-toggle" role="group" aria-label="Response language">
                      {(
                        [
                          { id: 'English', label: t.englishLabel },
                          { id: 'Tamil', label: t.tamilLabel },
                        ] as const
                      ).map((lang) => {
                        const selected = languageMode === lang.id
                        return (
                          <button
                            key={lang.id}
                            type="button"
                            data-testid={`demo-lang-${lang.id.toLowerCase()}`}
                            aria-pressed={selected}
                            className={selected ? 'active' : ''}
                            onClick={() => setLanguageMode(lang.id)}
                          >
                            {lang.label}
                          </button>
                        )
                      })}
                    </div>

                    <span
                      className={
                        demoStatus === 'live'
                          ? 'demo-status-pill demo-status-pill--live'
                          : 'demo-status-pill'
                      }
                      aria-live="polite"
                    >
                      {statusPillLabel}
                    </span>
                  </div>
                </div>

                <div className="window-body">
                  <div className="window-chat-col">
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        fontSize: 11,
                        color: 'var(--muted-dim)',
                      }}
                    >
                      <span>Wakil Legal Research</span>
                      <span>Scoped to Indian law</span>
                    </div>

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={demoMode === 'custom' ? `custom-${customQuery}` : `${activeScenario.id}-${languageMode}`}
                        initial={reduced ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduced ? undefined : { opacity: 0, y: -4 }}
                        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                        style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
                      >
                        <div
                          style={{
                            alignSelf: 'flex-end',
                            maxWidth: '88%',
                            background: 'rgba(244, 241, 232, 0.075)',
                            border: 'none',
                            borderRadius: 12,
                            padding: '10px 14px',
                            fontSize: 13.5,
                            lineHeight: 1.5,
                            color: 'var(--ink)',
                          }}
                        >
                          {displayedUserMsg}
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 10,
                              flexWrap: 'wrap',
                            }}
                          >
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                fontSize: 12,
                                fontWeight: 600,
                                color: 'var(--ink)',
                              }}
                            >
                              <Scale size={14} strokeWidth={1.75} color="var(--muted)" aria-hidden="true" />
                              <span>Wakil</span>
                            </span>

                            <button
                              type="button"
                              className="demo-trace-disclosure"
                              aria-expanded={traceOpen}
                              aria-controls="demo-trace-panel"
                              onClick={() => setTraceOpen((o) => !o)}
                            >
                              <span>
                                {demoStatus === 'streaming'
                                  ? 'Reviewing Indian statutory framework…'
                                  : 'Reviewed Indian statutory context'}
                              </span>
                              <ChevronDown
                                size={13}
                                strokeWidth={1.75}
                                aria-hidden="true"
                                style={{
                                  transform: traceOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                  transition: 'transform 160ms var(--ease-out)',
                                }}
                              />
                            </button>
                          </div>

                          <div
                            id="demo-trace-panel"
                            hidden={!traceOpen}
                            style={{
                              background: 'var(--surface)',
                              border: '1px solid var(--line-subtle)',
                              borderRadius: 10,
                              padding: '10px 12px',
                              fontSize: 11.5,
                              lineHeight: 1.55,
                              color: 'var(--muted)',
                            }}
                          >
                            1. Matched Indian legal domain & jurisdiction · 2. Highlighted
                            applicable Acts & deadlines · 3. Organised records & next steps.
                          </div>

                          <p
                            style={{
                              margin: 0,
                              fontSize: 13.5,
                              lineHeight: 1.6,
                              color: 'var(--ink)',
                              whiteSpace: 'pre-wrap',
                            }}
                          >
                            {displayedAiMsg}
                          </p>

                          {demoStatus === 'offline' && (
                            <div className="demo-offline-note" role="status">
                              Offline preview — AI endpoint unreachable right now; showing general Indian statutory guidance.
                            </div>
                          )}

                          {displayedCitations.length > 0 && (
                            <div
                              style={{
                                fontSize: 11.5,
                                color: 'var(--muted-dim)',
                                lineHeight: 1.45,
                              }}
                            >
                              Statutes: {displayedCitations.join(' · ')} · Verify exact text before filing
                            </div>
                          )}
                        </div>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                          {activeScenario.chips.map((tag) => {
                            const selected = activeChip === tag
                            return (
                              <button
                                key={tag}
                                type="button"
                                onClick={() =>
                                  handlePrefillChip(
                                    activeScenario.chipPrompts[tag] || tag,
                                    tag
                                  )
                                }
                                className="pressable"
                                style={{
                                  background: selected
                                    ? 'rgba(215,243,106,0.12)'
                                    : 'rgba(244,241,232,0.06)',
                                  border: selected
                                    ? '1px solid rgba(215,243,106,0.4)'
                                    : 'none',
                                  borderRadius: 8,
                                  padding: '8px 12px',
                                  minHeight: 40,
                                  fontSize: 12,
                                  color: selected ? 'var(--lime)' : 'var(--muted)',
                                  cursor: 'pointer',
                                }}
                              >
                                {tag}
                              </button>
                            )
                          })}
                        </div>
                      </motion.div>
                    </AnimatePresence>

                    <form onSubmit={handleDemoSubmit} className="hero-preview-form">
                      <input
                        ref={demoInputRef}
                        value={heroPrompt}
                        onChange={(e) => setHeroPrompt(e.target.value)}
                        placeholder={t.inputPlaceholder}
                        aria-label={t.inputPlaceholder}
                        className="hero-preview-input"
                      />
                      <button
                        type="submit"
                        aria-label={t.askBtnShort}
                        disabled={demoStatus === 'streaming'}
                        className="hero-submit-btn pressable"
                      >
                        <ArrowUp size={16} strokeWidth={2} aria-hidden="true" />
                      </button>
                    </form>
                    <LivePromptHint />

                    <div className="demo-privacy-note">
                      <Lock size={12} strokeWidth={1.75} aria-hidden="true" />
                      <span>
                        {t.disclaimer}
                      </span>
                    </div>
                  </div>

                  {/* Always-accessible snapshot column (stacks below chat on mobile/tablet) */}
                  <div className="window-snapshot-col">
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 10.5,
                        letterSpacing: '0.08em',
                        color: 'var(--muted-dim)',
                      }}
                    >
                      CASE BRIEF SNAPSHOT
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>
                      <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>
                        {snapshotTitle}
                      </div>

                      <div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: 11.5,
                            color: 'var(--muted-dim)',
                            marginBottom: 6,
                          }}
                        >
                          <span>Brief readiness</span>
                          <span
                            style={{
                              color: 'var(--lime)',
                              fontWeight: 600,
                              fontFamily: 'var(--font-sans)',
                            }}
                          >
                            <AnimatedNumber value={snapshotReadiness} suffix="/100" />
                          </span>
                        </div>
                        <div
                          style={{
                            height: 4,
                            borderRadius: 999,
                            background: 'rgba(244,241,232,0.08)',
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              width: '100%',
                              height: '100%',
                              background: 'var(--lime)',
                              transformOrigin: 'left',
                              transform: `scaleX(${snapshotReadiness / 100})`,
                              transition: 'transform 360ms var(--ease-out)',
                            }}
                          />
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 9,
                          fontSize: 12.5,
                          color: 'var(--muted)',
                          paddingBottom: 12,
                          borderBottom: '1px solid var(--line-subtle)',
                        }}
                      >
                        <div
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: 10,
                            letterSpacing: '0.08em',
                            color: 'var(--muted-dim)',
                          }}
                        >
                          PREPARATION CHECKLIST
                        </div>
                        {snapshotChecklist.map((item) => (
                          <span
                            key={item}
                            style={{ display: 'inline-flex', alignItems: 'flex-start', gap: 8 }}
                          >
                            <Check
                              size={14}
                              strokeWidth={2}
                              color="var(--muted)"
                              style={{ flexShrink: 0, marginTop: 2 }}
                              aria-hidden="true"
                            />
                            <span>{item}</span>
                          </span>
                        ))}
                      </div>

                      {displayedCitations.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <div
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: 10,
                              letterSpacing: '0.08em',
                              color: 'var(--muted-dim)',
                            }}
                          >
                            REFERENCED LAWS (VERIFY BEFORE FILING)
                          </div>
                          <div className="demo-citations-row">
                            {displayedCitations.map((cite) => (
                              <button
                                key={`snap-${cite}`}
                                type="button"
                                onClick={() =>
                                  handlePrefillChip(
                                    `Explain how ${cite} applies to my situation.`,
                                    cite
                                  )
                                }
                              >
                                {cite}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div
                        style={{
                          background: 'var(--surface-card)',
                          border: '1px solid rgba(215,243,106,0.18)',
                          borderRadius: 12,
                          padding: 14,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                          marginTop: 'auto',
                        }}
                      >
                        <span style={{ fontSize: 11, color: 'var(--muted-dim)' }}>Next step</span>
                        <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--ink)' }}>
                          {snapshotNextStep}
                        </span>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            flexWrap: 'wrap',
                            marginTop: 2,
                          }}
                        >
                          <Link
                            to="/app/advocates"
                            className="arrow-link"
                            style={{
                              fontSize: 12,
                              color: 'var(--muted)',
                              padding: '4px 0',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                            }}
                          >
                            <span>Browse sample advocates</span>
                            <ArrowRight size={13} strokeWidth={1.75} className="arrow-icon" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* 03. How Vakeelapp Works */}
        <section id="how-it-works" className="chambers-alt">
          <div className="section-inner">
            <div style={{ maxWidth: 640, marginBottom: 44 }}>
              <div className="chambers-eyebrow">HOW IT WORKS</div>
              <h2 className="editorial-h2">
                From confusion to{' '}
                <span className="accent-italic" style={{ color: 'var(--lime)' }}>
                  a clear next step.
                </span>
              </h2>
            </div>

            <div className="how-grid">
              {HOW_STEPS.map((step, idx) => (
                <motion.div
                  key={step.num}
                  className="how-step-card"
                  initial={reduced ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ ...SPRING, delay: idx * 0.05 }}
                >
                  <div
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 11,
                      letterSpacing: '0.08em',
                      color: 'var(--lime)',
                      marginBottom: 12,
                    }}
                  >
                    {step.num}
                  </div>
                  <h3 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 600, color: 'var(--ink)' }}>
                    {step.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--muted)' }}>
                    {step.detail}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* 04. Explore Legal Scenarios (6 Indian categories) */}
        <section id="everyday" className="stone-section">
          <div className="section-inner">
            <motion.p
              className="statement-lead"
              initial={reduced ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={SPRING}
            >
              Vakeelapp turns everyday legal confusion into structured Indian statutory facts.{' '}
              <span className="statement-lead-muted">
                Start with a question in plain language, inspect what records matter, and decide
                whether you want a draft notice or an advocate consultation.
              </span>
            </motion.p>

            <div style={{ marginTop: 64, marginBottom: 32 }}>
              <div className="paper-eyebrow">EVERYDAY INDIAN LAW</div>
              <h2 className="editorial-h2">
                Pick a scenario to inspect{' '}
                <br />
                <span className="accent-italic">or start in Wakil.</span>
              </h2>
            </div>

            <div className="scenario-split">
              <div className="scenario-list" role="tablist" aria-label="Indian legal scenarios">
                {LANDING_SCENARIOS.map((sc) => {
                  const selected = sc.id === activeEveryday.id
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      className={`paper-row ${selected ? 'active' : ''}`}
                      onClick={() => setActiveEverydayId(sc.id)}
                    >
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: 11,
                            color: selected ? 'var(--paper-ink)' : 'var(--paper-muted)',
                            fontWeight: selected ? 700 : 400,
                          }}
                        >
                          {sc.num}
                        </span>
                        <div>
                          <div style={{ fontSize: 16.5, fontWeight: 600, marginBottom: 4 }}>
                            {sc.title}
                          </div>
                          <div style={{ fontSize: 13.5, lineHeight: 1.5, color: 'var(--paper-muted)' }}>
                            {sc.shortDesc}
                          </div>
                        </div>
                      </div>
                      <ArrowRight
                        size={16}
                        strokeWidth={1.75}
                        color="var(--paper-muted)"
                        className="arrow-icon"
                        style={{ flexShrink: 0 }}
                        aria-hidden="true"
                      />
                    </button>
                  )
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeEveryday.id}
                  role="tabpanel"
                  className="scenario-detail-panel"
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 11,
                        letterSpacing: '0.08em',
                        color: 'var(--lime)',
                      }}
                    >
                      {activeEveryday.num} · {activeEveryday.practiceArea.toUpperCase()}
                    </span>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 11,
                        color: 'var(--muted-dim)',
                      }}
                    >
                      {activeEveryday.typicalForum}
                    </span>
                  </div>

                  <h3 style={{ margin: 0, fontSize: 22, fontWeight: 600, color: 'var(--ink)' }}>
                    {activeEveryday.title}
                  </h3>

                  <div
                    style={{
                      background: 'var(--surface-hover)',
                      border: '1px solid var(--line)',
                      borderRadius: 12,
                      padding: '12px 14px',
                      fontSize: 13.5,
                      lineHeight: 1.55,
                      color: 'var(--ink)',
                    }}
                  >
                    “{activeEveryday.prompt}”
                  </div>

                  <div>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 10.5,
                        letterSpacing: '0.08em',
                        color: 'var(--muted-dim)',
                        marginBottom: 8,
                      }}
                    >
                      RELEVANT INDIAN LAWS (VERIFY TEXT)
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {activeEveryday.statutes.map((st) => (
                        <span
                          key={st}
                          style={{
                            border: '1px solid var(--line)',
                            background: 'var(--surface-chip)',
                            borderRadius: 999,
                            padding: '5px 11px',
                            fontSize: 12,
                            color: 'var(--ink)',
                          }}
                        >
                          {st}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 10.5,
                        letterSpacing: '0.08em',
                        color: 'var(--muted-dim)',
                        marginBottom: 8,
                      }}
                    >
                      RECORDS TO GATHER
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {activeEveryday.evidenceChecklist.map((item) => (
                        <div
                          key={item}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 8,
                            fontSize: 13,
                            color: 'var(--muted)',
                            lineHeight: 1.5,
                          }}
                        >
                          <Check
                            size={14}
                            strokeWidth={2}
                            color="var(--lime)"
                            style={{ flexShrink: 0, marginTop: 3 }}
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ fontSize: 12.5, color: 'var(--muted-dim)', lineHeight: 1.5 }}>
                    {activeEveryday.limitationNote}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      flexWrap: 'wrap',
                      paddingTop: 8,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => launchPrompt(activeEveryday.prompt)}
                      className="btn-island"
                    >
                      <span>Ask Wakil about this</span>
                      <span className="btn-island-circle" aria-hidden="true">
                        <ArrowUpRight size={14} strokeWidth={1.75} />
                      </span>
                    </button>
                    <Link
                      to="/app/advocates"
                      className="arrow-link scenario-advocates-link"
                      style={{
                        fontSize: 13,
                        color: 'var(--muted)',
                        fontWeight: 500,
                        minHeight: 44,
                        display: 'inline-flex',
                        alignItems: 'center',
                      }}
                    >
                      Browse sample advocates →
                    </Link>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* 05. Wakil Capabilities (2 featured pillars + 7-item Live vs Roadmap matrix) */}
        <section id="capabilities" className="chambers-section">
          <div className="section-inner">
            <div className="paper-header-split" style={{ marginBottom: 44 }}>
              <div>
                <div className="chambers-eyebrow">WAKIL CAPABILITIES</div>
                <h2 className="editorial-h2">
                  Built for preparation,{' '}
                  <span className="accent-italic" style={{ color: 'var(--lime)' }}>
                    not guesswork.
                  </span>
                </h2>
              </div>
              <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.6, color: 'var(--muted)', maxWidth: '42ch' }}>
                Every feature below is clearly marked Live when running in the workspace today, or
                Roadmap when still planned.
              </p>
            </div>

            <div className="dual-pillars" style={{ marginBottom: 44 }}>
              <motion.div
                className="pillar-panel pillar-panel-slate"
                style={{ backgroundImage: "url('/images/mineral-slate.jpg')" }}
                initial={reduced ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={SPRING}
              >
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 14 }}>
                  <span className="status-badge--live">Live · Mic & text fallback</span>
                  <h3 className="editorial-h2" style={{ fontSize: 'clamp(28px, 3vw, 36px)' }}>
                    Speak with Wakil Voice
                  </h3>
                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--muted)', maxWidth: '38ch' }}>
                    Explain your dispute out loud in English or Tamil (தமிழ்). Every spoken
                    turn saves straight into your written case thread, with typed input always
                    available.
                  </p>
                  <Link to={askTarget} className="pillar-outline-btn">
                    <AudioLines size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>Open voice workspace</span>
                  </Link>
                </div>

                <div className="pillar-ui-frame">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontFamily: 'var(--font-mono)',
                      fontSize: 10.5,
                      color: 'var(--lime)',
                      marginBottom: 14,
                    }}
                  >
                    <span>WAKIL VOICE · ACTIVE THREAD</span>
                    <span>TA / EN</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                    <div className="voice-wave voice-wave--speaking" style={{ height: 34 }}>
                      <span className="voice-bar" style={{ height: 24 }} />
                      <span className="voice-bar" style={{ height: 24 }} />
                      <span className="voice-bar" style={{ height: 24 }} />
                      <span className="voice-bar" style={{ height: 24 }} />
                      <span className="voice-bar" style={{ height: 24 }} />
                    </div>
                    <span style={{ fontSize: 13, color: 'var(--ink)' }}>
                      “My Mumbai landlord hasn’t returned my ₹80,000 deposit.”
                    </span>
                  </div>
                  <div
                    style={{
                      borderTop: '1px solid var(--line-subtle)',
                      paddingTop: 12,
                      fontSize: 12.5,
                      color: 'var(--muted)',
                      lineHeight: 1.55,
                    }}
                  >
                    Under Maharashtra Rent Control rules, request itemised deductions in writing
                    and issue a 15-day formal demand notice before approaching the Rent Authority.
                  </div>
                </div>
              </motion.div>

              <motion.div
                className="pillar-panel pillar-panel-umber"
                initial={reduced ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ ...SPRING, delay: 0.08 }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 14 }}>
                  <span className="status-badge--live">Live · .txt export</span>
                  <h3 className="editorial-h2" style={{ fontSize: 'clamp(28px, 3vw, 36px)' }}>
                    Draft Canvas & Briefs
                  </h3>
                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--muted)', maxWidth: '38ch' }}>
                    Generate clean demand notices, HR escalations, or consumer letters, edit them
                    side by side, and choose whether to send yourself or share a brief with counsel.
                  </p>
                  <Link to={askTarget} className="pillar-outline-btn">
                    <FileText size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>Open Draft Canvas</span>
                  </Link>
                </div>

                <div className="pillar-ui-frame">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontFamily: 'var(--font-mono)',
                      fontSize: 10.5,
                      color: 'var(--muted-dim)',
                      marginBottom: 12,
                    }}
                  >
                    <span>DEMAND NOTICE DRAFT · CASE BRIEF</span>
                    <span style={{ color: 'var(--lime)' }}>EDITABLE</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                    <div
                      style={{
                        border: '1px solid var(--line-subtle)',
                        borderRadius: 10,
                        padding: '10px 12px',
                      }}
                    >
                      <div style={{ fontSize: 10.5, color: 'var(--muted-dim)' }}>Statute</div>
                      <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 2 }}>
                        Model Tenancy Act
                      </div>
                    </div>
                    <div
                      style={{
                        border: '1px solid var(--line-subtle)',
                        borderRadius: 10,
                        padding: '10px 12px',
                      }}
                    >
                      <div style={{ fontSize: 10.5, color: 'var(--muted-dim)' }}>Forum</div>
                      <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 2 }}>
                        Rent Authority
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    <span>No contact details shared without consent</span>
                    <span style={{ color: 'var(--lime)' }}>Export .txt</span>
                  </div>
                </div>
              </motion.div>
            </div>

            <div className="capabilities-matrix" role="list" aria-label="Wakil capabilities status">
              {CAPABILITIES_LIST.map((cap) => (
                <div key={cap.id} className="capability-row" role="listitem">
                  <div>
                    <div style={{ fontSize: 15.5, fontWeight: 600, color: 'var(--ink)', marginBottom: 4 }}>
                      {cap.title}
                    </div>
                    <div style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--muted)' }}>
                      {cap.detail}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    {cap.badges.map((badge) => (
                      <span
                        key={badge.label}
                        className={
                          badge.kind === 'live' ? 'status-badge--live' : 'status-badge--roadmap'
                        }
                      >
                        {badge.label}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 06. Advocate Discovery (Preview) */}
        <section id="find-a-lawyer" className="chambers-alt">
          <div className="section-inner">
            <div className="paper-header-split" style={{ marginBottom: 40 }}>
              <div>
                <div className="chambers-eyebrow">ADVOCATE DISCOVERY (PREVIEW)</div>
                <h2 className="editorial-h2">
                  The right expertise.{' '}
                  <br />
                  <span className="accent-italic" style={{ color: 'var(--lime)' }}>
                    Transparent fees upfront.
                  </span>
                </h2>
              </div>

              <p
                style={{
                  margin: 0,
                  fontSize: 14.5,
                  lineHeight: 1.6,
                  color: 'var(--muted)',
                  maxWidth: '44ch',
                }}
              >
                Neutral sample advocate profiles with fixed consultation fees shown upfront —
                no star ratings, promotional tags, or paid rankings.
              </p>
            </div>

            <div className="advocate-bento">
              {ADVOCATES_LIST.slice(0, 3).map((adv, idx) => (
                <SpotlightCard
                  key={adv.id}
                  className="advocate-card"
                  interactive
                  delay={idx * 0.05}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 10.5,
                        color: 'var(--lime)',
                        letterSpacing: '0.08em',
                      }}
                    >
                      PRACTICE FOCUS · {adv.city.toUpperCase()}
                    </span>
                    <span className="sample-badge">Sample Profile</span>
                  </div>

                  <div>
                    <h3 style={{ margin: 0, fontSize: 20, fontWeight: 600, color: 'var(--ink)' }}>
                      {adv.name}
                    </h3>
                    <div
                      style={{
                        fontSize: 13,
                        color: 'var(--lime)',
                        fontWeight: 500,
                        marginTop: 4,
                      }}
                    >
                      {adv.practiceArea}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 7,
                      fontSize: 13,
                      color: 'var(--muted)',
                      paddingTop: 12,
                      borderTop: '1px solid var(--line-subtle)',
                    }}
                  >
                    <div>{adv.experienceYears} years at the Bar</div>
                    <div>Courts: {adv.courts.join(' · ')}</div>
                    <div>Languages: {adv.languages}</div>
                    <div>Format: {adv.consultationFormat}</div>
                    <div>Next slot: {adv.nextAvailable}</div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      flexWrap: 'wrap',
                      paddingTop: 12,
                      marginTop: 'auto',
                      borderTop: '1px solid var(--line-subtle)',
                      fontSize: 13,
                      fontWeight: 600,
                      color: 'var(--ink)',
                    }}
                  >
                    <span>{adv.fee}</span>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 10.5,
                        fontWeight: 400,
                        color: 'var(--muted-dim)',
                      }}
                    >
                      {adv.barCouncilId}
                    </span>
                  </div>
                </SpotlightCard>
              ))}
            </div>

            <div
              style={{
                marginTop: 28,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 16,
              }}
            >
              <p style={{ margin: 0, fontSize: 12, color: 'var(--muted-dim)', maxWidth: '64ch' }}>
                Sample profiles for directory preview only. Live Bar Council verification and
                explicit consent checks apply before any brief is shared.
              </p>

              <Link to="/app/advocates" className="btn-ghost">
                <span>Browse all sample advocates</span>
                <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* 07. Trust & Privacy */}
        <section id="trust" className="paper-section">
          <div className="section-inner">
            <div style={{ maxWidth: 640, marginBottom: 44 }}>
              <div className="paper-eyebrow">TRUST & LIMITATIONS</div>
              <h2 className="editorial-h2">
                Legal clarity requires{' '}
                <span className="accent-italic">clear boundaries.</span>
              </h2>
            </div>

            <div className="trust-grid">
              {TRUST_CARDS.map((card) => {
                const Icon = card.icon
                return (
                  <div key={card.id} className="trust-card">
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 10,
                        border: '1px solid var(--paper-line)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 14,
                        color: 'var(--paper-ink)',
                      }}
                    >
                      <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
                    </div>
                    <h3 style={{ margin: '0 0 8px', fontSize: 17.5, fontWeight: 600 }}>
                      {card.title}
                    </h3>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 14,
                        lineHeight: 1.6,
                        color: 'var(--paper-muted)',
                      }}
                    >
                      {card.body}
                    </p>
                  </div>
                )
              })}
            </div>

            <div className="urgent-callout" role="note" aria-label="Urgent legal situations">
              <ShieldAlert
                size={20}
                strokeWidth={1.75}
                style={{ flexShrink: 0, marginTop: 2 }}
                aria-hidden="true"
              />
              <div>
                <div style={{ fontSize: 14.5, fontWeight: 600, marginBottom: 4 }}>
                  When to contact an advocate immediately
                </div>
                <div style={{ fontSize: 13.5, lineHeight: 1.55 }}>
                  Do not rely on AI legal information alone for arrest or police custody, an FIR
                  registered against you, a court summons with an approaching hearing date, or
                  expiring statutory limitation deadlines.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 08. FAQs & 09. Final CTA */}
        <section id="faqs" className="chambers-section">
          <div className="section-inner">
            <div className="split-2">
              <div>
                <div className="chambers-eyebrow">QUESTIONS</div>
                <h2 className="editorial-h2">A few things worth knowing.</h2>
                <p
                  style={{
                    marginTop: 14,
                    fontSize: 14,
                    lineHeight: 1.6,
                    color: 'var(--muted-dim)',
                    maxWidth: '34ch',
                  }}
                >
                  Plain answers about guest access, statutory sources, document limits, and sample
                  advocate profiles.
                </p>
                <div style={{ marginTop: 20 }}>
                  <Link to={askTarget} className="editorial-text-cta">
                    <span>Ask Wakil directly</span>
                    <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div>
                {LANDING_FAQS.map((item, idx) => {
                  const isOpen = openFaq === idx
                  const panelId = `faq-panel-${idx}`
                  return (
                    <div key={item.q} className="faq-item">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        className="faq-trigger"
                      >
                        <span>{item.q}</span>
                        <span
                          className="faq-chevron"
                          aria-hidden="true"
                          style={{
                            transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)',
                            color: isOpen ? 'var(--lime)' : 'var(--muted)',
                          }}
                        >
                          <Plus size={18} strokeWidth={1.75} />
                        </span>
                      </button>
                      <div
                        id={panelId}
                        className={`faq-panel ${isOpen ? 'open' : ''}`}
                        hidden={!isOpen}
                      >
                        <div className="faq-panel-inner">
                          <div
                            style={{
                              padding: '0 4px 20px',
                              fontSize: 14,
                              lineHeight: 1.62,
                              color: 'var(--muted)',
                            }}
                          >
                            {item.a}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* 09. Final CTA */}
            <div id="get-started" className="cta-panel" style={{ marginTop: 88 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <h2 className="editorial-h2">
                  Start with your question.{' '}
                  <span className="accent-italic" style={{ color: 'var(--lime)' }}>
                    Understand your next step.
                  </span>
                </h2>
                <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>
                  Ask in English or Tamil (தமிழ்)—no signup required to start.
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                <Magnetic intensity={0.22}>
                  <Link to={askTarget} className="btn-island">
                    <span>Ask Vakeel AI</span>
                    <span className="btn-island-circle" aria-hidden="true">
                      <ArrowUpRight size={15} strokeWidth={1.75} />
                    </span>
                  </Link>
                </Magnetic>
                <Link to="/app/advocates" className="btn-ghost pressable">
                  <span>Browse sample advocates</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 10. Footer */}
      <footer
        style={{
          background: 'var(--bg-elevated)',
          borderTop: '1px solid var(--line-subtle)',
          padding: '56px 24px 32px',
        }}
      >
        <div className="section-inner">
          <div className="footer-grid">
            <div>
              <BrandMark to="/" />
              <p style={{ margin: '10px 0 0', fontSize: 13, color: 'var(--muted-dim)', maxWidth: '30ch' }}>
                Legal clarity. Before the courtroom.
              </p>
            </div>

            <div className="footer-col">
              <div className="chambers-eyebrow" style={{ marginBottom: 10 }}>
                PRODUCT
              </div>
              <Link to="/app">Ask Vakeel AI</Link>
              <a href="#demo">Interactive Demo</a>
              <a href="#how-it-works">How it works</a>
              <a href="#everyday">Scenarios</a>
            </div>

            <div className="footer-col">
              <div className="chambers-eyebrow" style={{ marginBottom: 10 }}>
                DISCOVERY & ACCOUNT
              </div>
              <Link to="/app/advocates">Sample Advocates</Link>
              <Link to="/advocates/join">Advocate Signup</Link>
              <Link to="/login">Log in / Demo Account</Link>
              <Link to="/onboarding">Onboarding</Link>
              <button
                type="button"
                onClick={openCommandPalette}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  color: 'inherit',
                  font: 'inherit',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                Command Menu (⌘K)
              </button>
            </div>

            <div className="footer-col">
              <div className="chambers-eyebrow" style={{ marginBottom: 10 }}>
                TRUST & SUPPORT
              </div>
              <a href="#trust">Trust & Privacy</a>
              <a href="#trust">Limitations & Disclaimers</a>
              <a href="#faqs">FAQs</a>
              <a href="#top">Back to top</a>
            </div>
          </div>

          <div className="footer-bottom">
            <span>
              © 2026 Vakeelapp · {t.disclaimer}
            </span>
          </div>
        </div>
      </footer>
    </div>
  )
}
