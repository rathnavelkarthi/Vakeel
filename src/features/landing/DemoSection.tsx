import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  Lock,
  Scale,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { LivePromptHint } from '../../components/MotionPrimitives'
import { AnimatedNumber } from '../../components/open-source/AnimatedNumber'
import { BorderBeam } from '../../components/open-source/BorderBeam'
import { DotPattern } from '../../components/open-source/DotPattern'
import { Magnetic } from '../../components/open-source/Magnetic'
import { useAuth } from '../../lib/auth'
import { streamVakeelAI } from '../../lib/chatApi'
import { inferCaseMeta } from '../../lib/chatHelpers'
import { getTranslations, type LanguageMode } from '../../lib/i18n'
import { SPRING } from './landingMotion'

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

export default function DemoSection() {
  const navigate = useNavigate()
  const reduced = useReducedMotion()
  const {
    languageMode,
    setLanguageMode,
    createCaseFromPrompt,
    appendMessage,
  } = useAuth()

  const [heroPrompt, setHeroPrompt] = useState('')
  const [scenarioId, setScenarioId] = useState<string>('rent')
  const [activeChip, setActiveChip] = useState<string | null>(null)
  const [traceOpen, setTraceOpen] = useState(false)

  const [demoMode, setDemoMode] = useState<'preset' | 'custom'>('preset')
  const [demoStatus, setDemoStatus] = useState<'preset' | 'streaming' | 'live' | 'offline'>(
    'preset'
  )
  const [customQuery, setCustomQuery] = useState('')
  const [customReply, setCustomReply] = useState('')
  const [customCitations, setCustomCitations] = useState<string[]>([])
  const demoAbortRef = useRef<AbortController | null>(null)
  const demoInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    return () => {
      demoAbortRef.current?.abort()
    }
  }, [])

  const t = getTranslations(languageMode).landing

  const activeScenario =
    HERO_SCENARIOS.find((s) => s.id === scenarioId) || HERO_SCENARIOS[0]
  const localizedPreset = activeScenario.localized[languageMode] || activeScenario.localized.English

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
                        background: 'var(--surface-chip)',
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
                                ? 'var(--lime-a12)'
                                : 'var(--surface-chip)',
                              border: selected
                                ? '1px solid var(--line-lime)'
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
                        background: 'var(--line-subtle)',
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
                      border: '1px solid var(--lime-a18)',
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
  )
}
