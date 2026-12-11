import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { toast } from 'sonner'
import {
  ArrowUp,
  AudioLines,
  Car,
  FileEdit,
  FileText,
  Mic,
  Paperclip,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Wallet,
  X,
} from 'lucide-react'
import { CaseDocument } from '../data/mockData'
import { useAuth } from '../lib/auth'
import { readAttachedFiles, useVoiceDictation } from '../lib/chatHelpers'
import { getTranslations } from '../lib/i18n'
import { AppShell } from '../components/AppShell'
import { AiPulseOrb } from '../components/AiPulseOrb'
import { VoiceAgentModal } from '../features/voice/VoiceAgentModal'
import { WakilModeMenu } from '../components/open-source/WakilModeMenu'

const STARTER_ICONS = [FileText, Car, Wallet, ShoppingBag] as const

export function AskPage() {
  const navigate = useNavigate()
  const reduced = useReducedMotion()
  const {
    cases,
    createCaseFromPrompt,
    sendUserMessage,
    languageMode,
    toggleLanguage,
  } = useAuth()

  const t = getTranslations(languageMode)

  const [input, setInput] = useState('')
  const [attachedDocs, setAttachedDocs] = useState<CaseDocument[]>([])
  const [plusMenuOpen, setPlusMenuOpen] = useState(false)
  const [voiceAgentOpen, setVoiceAgentOpen] = useState(false)
  const [voiceCaseId, setVoiceCaseId] = useState<string | null>(null)
  const voiceCaseIdRef = useRef<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const activeVoiceCase = voiceCaseId
    ? cases.find((c) => c.id === voiceCaseId)
    : undefined

  async function handleAskVoiceTurn(transcript: string) {
    const clean = transcript.trim()
    if (!voiceCaseIdRef.current) {
      const created = createCaseFromPrompt(clean, attachedDocs)
      voiceCaseIdRef.current = created.id
      setVoiceCaseId(created.id)
      return sendUserMessage(created.id, clean, undefined, { voiceMode: true })
    }
    return sendUserMessage(voiceCaseIdRef.current, clean, undefined, {
      voiceMode: true,
    })
  }

  function handleCloseVoiceAgent() {
    setVoiceAgentOpen(false)
    if (voiceCaseIdRef.current) {
      const target = voiceCaseIdRef.current
      voiceCaseIdRef.current = null
      setVoiceCaseId(null)
      navigate(`/app/chat/${target}`)
    }
  }

  const {
    listening,
    transcribing,
    error: voiceError,
    toggle: toggleVoice,
    isSupported,
  } = useVoiceDictation(
    languageMode,
    (transcript) => setInput((prev) => (prev ? `${prev} ${transcript}` : transcript))
  )

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }, [input])

  useEffect(() => {
    function onEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') setPlusMenuOpen(false)
    }
    window.addEventListener('keydown', onEsc)
    return () => window.removeEventListener('keydown', onEsc)
  }, [])

  function startCase(promptText: string) {
    const clean = promptText.trim()
    if (!clean) return
    const created = createCaseFromPrompt(clean, attachedDocs)
    navigate(`/app/chat/${created.id}`)
    void sendUserMessage(created.id, clean)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    startCase(input)
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return
    const docs = await readAttachedFiles(files)
    setAttachedDocs((prev) => [...prev, ...docs])
    const binaryDocs = docs.filter((d) => !d.contentPreview)
    if (binaryDocs.length > 0) {
      toast.info(
        languageMode === 'Tamil'
          ? `${binaryDocs[0].name} இணைக்கப்பட்டது (கோப்புப் பெயர் மட்டும்). PDF/பட உரைகளை உரையாடலில் ஒட்டவும்.`
          : `Attached ${binaryDocs[0].name} (filename only). PDF/image OCR is on our roadmap — paste key clauses in chat for full review.`
      )
    } else if (docs.length > 0) {
      toast.success(
        languageMode === 'Tamil'
          ? `${docs.length} உரை ஆவணம் படிக்கப்பட்டது`
          : `Read ${docs.length} text file${docs.length > 1 ? 's' : ''} into your brief`
      )
    }
    e.target.value = ''
  }

  const contextPanel = (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: '0.1em',
            color: 'var(--muted-dim)',
          }}
        >
          {t.ask.caseFile}
        </span>
        <span className="chip">{t.ask.emptyChip}</span>
      </div>

      <div
        style={{
          background: 'var(--surface-card)',
          border: '1px solid var(--line-subtle)',
          borderRadius: 14,
          padding: 16,
        }}
      >
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>
          {t.ask.noCaseTitle}
        </div>
        <div style={{ fontSize: 12, lineHeight: 1.55, color: 'var(--muted-dim)' }}>
          {t.ask.noCaseDesc}
        </div>
      </div>

      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: '0.1em',
          color: 'var(--muted-dim)',
          marginTop: 4,
        }}
      >
        {t.ask.howItWorks}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {t.ask.steps.map((s) => (
          <div key={s.num} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--lime)', marginTop: 2 }}>
              {s.num}
            </span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--ink)' }}>
                {s.title}
              </div>
              <div style={{ fontSize: 11, color: 'var(--muted-dim)', marginTop: 2 }}>
                {s.sub}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ flex: 1 }} />

      <div
        style={{
          background: 'var(--surface-card)',
          border: '1px solid var(--line-subtle)',
          borderRadius: 12,
          padding: 14,
          display: 'flex',
          gap: 10,
          alignItems: 'flex-start',
        }}
      >
        <ShieldCheck size={15} color="var(--lime)" style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink)' }}>
            {t.ask.storedLocallyTitle}
          </div>
          <div style={{ fontSize: 11, lineHeight: 1.5, color: 'var(--muted-dim)', marginTop: 2 }}>
            {t.ask.storedLocallyDesc}
          </div>
        </div>
      </div>
    </>
  )

  return (
    <AppShell
      headerTitle={t.ask.headerTitle}
      headerStatus=""
      backTo="/"
      defaultDesktopCollapsed
      backdropActive={listening || transcribing || voiceAgentOpen}
      contextPanel={contextPanel}
    >
      <div
        data-workspace-active={listening || transcribing || voiceAgentOpen ? 'true' : 'false'}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: 'min(13vh, 108px) 24px 20px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 20,
        }}
      >
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{
            opacity: voiceAgentOpen ? 0.72 : 1,
            y: 0,
            scale: voiceAgentOpen && !reduced ? 0.985 : 1,
          }}
          transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
          style={{
            width: '100%',
            maxWidth: 680,
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          {/* Centered editorial greeting */}
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <AiPulseOrb state={listening ? 'listening' : 'idle'} size={40} />
            <h1
              style={{
                margin: 0,
                fontFamily: 'var(--font-serif)',
                fontWeight: 400,
                fontSize: 'clamp(34px, 4.4vw, 46px)',
                lineHeight: 1.08,
                letterSpacing: '-0.02em',
              }}
            >
              {listening ? t.ask.greetingListening : t.ask.greetingIdle}
            </h1>
            <p
              style={{
                margin: 0,
                fontSize: 13.5,
                lineHeight: 1.55,
                color: 'var(--muted)',
                maxWidth: 600,
              }}
            >
              {t.ask.subhead}
            </p>
          </div>

          {/* Centered Composer */}
          <div className="bezel-outer">
            <form
              onSubmit={handleSubmit}
              className="composer-box bezel-inner"
              style={{ margin: 0, borderRadius: 16 }}
            >
              <AnimatePresence initial={false}>
                {attachedDocs.length > 0 && (
                  <motion.div
                    initial={reduced ? false : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={reduced ? undefined : { opacity: 0, height: 0 }}
                    style={{ display: 'flex', flexWrap: 'wrap', gap: 6, overflow: 'hidden' }}
                  >
                    <AnimatePresence initial={false}>
                      {attachedDocs.map((doc) => (
                        <motion.span
                          key={doc.id}
                          layout
                          initial={reduced ? false : { opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={reduced ? undefined : { opacity: 0, scale: 0.88 }}
                          transition={{ duration: 0.16 }}
                          className="chip chip-lime"
                        >
                          <FileText size={11} />
                          <span>{doc.name}</span>
                          <button
                            type="button"
                            aria-label={`Remove ${doc.name}`}
                            onClick={() =>
                              setAttachedDocs((prev) => prev.filter((d) => d.id !== doc.id))
                            }
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--lime)',
                              cursor: 'pointer',
                              padding: 0,
                              display: 'inline-flex',
                            }}
                          >
                            <X size={11} />
                          </button>
                        </motion.span>
                      ))}
                    </AnimatePresence>
                  </motion.div>
                )}
              </AnimatePresence>

              <textarea
                ref={textareaRef}
                rows={2}
                className="composer-textarea"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    startCase(input)
                  }
                }}
                placeholder={t.ask.composerPlaceholder}
                aria-label={t.ask.askAriaLabel}
              />

              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileSelect}
                style={{ display: 'none' }}
              />

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
                  <button
                    type="button"
                    className="composer-icon-btn pressable"
                    onClick={() => setPlusMenuOpen((o) => !o)}
                    aria-label="Add attachment or prompt shortcut"
                    aria-expanded={plusMenuOpen}
                  >
                    <Plus size={16} />
                  </button>

                  {plusMenuOpen && (
                    <div
                      role="menu"
                      className="popover-up"
                      style={{
                        position: 'absolute',
                        bottom: 'calc(100% + 8px)',
                        left: 0,
                        width: 248,
                        background: 'var(--surface-card)',
                        border: '1px solid var(--line-strong)',
                        borderRadius: 12,
                        padding: 6,
                        boxShadow: '0 20px 48px rgba(0,0,0,0.82)',
                        zIndex: 40,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                      }}
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setPlusMenuOpen(false)
                          fileInputRef.current?.click()
                        }}
                        style={{
                          textAlign: 'left',
                          padding: '8px 10px',
                          borderRadius: 8,
                          border: 'none',
                          background: 'transparent',
                          color: 'var(--ink)',
                          fontSize: 12.5,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        <Paperclip size={13} color="var(--lime)" /> {t.ask.attachFile}
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setPlusMenuOpen(false)
                          const prefix =
                            languageMode === 'Tamil'
                              ? 'சட்ட அறிவிப்பு வரைவு தயாரிக்கவும்: '
                              : 'Draft a formal legal notice for: '
                          setInput((v) =>
                            v.startsWith('Draft ') || v.startsWith('சட்ட அறிவிப்பு')
                              ? v
                              : `${prefix}${v}`
                          )
                          textareaRef.current?.focus()
                        }}
                        style={{
                          textAlign: 'left',
                          padding: '8px 10px',
                          borderRadius: 8,
                          border: 'none',
                          background: 'transparent',
                          color: 'var(--ink)',
                          fontSize: 12.5,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        <FileEdit size={13} color="var(--lime)" /> {t.ask.startDraft}
                      </button>
                      {isSupported() && (
                        <button
                          type="button"
                          role="menuitem"
                          disabled={transcribing}
                          onClick={() => {
                            setPlusMenuOpen(false)
                            toggleVoice()
                          }}
                          style={{
                            textAlign: 'left',
                            padding: '8px 10px',
                            borderRadius: 8,
                            border: 'none',
                            background: 'transparent',
                            color: listening ? 'var(--coral)' : 'var(--ink)',
                            fontSize: 12.5,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <Mic size={13} color={listening ? 'var(--coral)' : 'var(--lime)'} />
                          {listening ? t.ask.stopDictation : t.ask.dictatePrompt}
                        </button>
                      )}
                      <div
                        style={{
                          padding: '6px 10px 4px',
                          borderTop: '1px solid var(--line-subtle)',
                          fontSize: 10.5,
                          lineHeight: 1.45,
                          color: 'var(--muted-dim)',
                        }}
                      >
                        {t.ask.attachmentHint}
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    className="composer-voice-btn pressable"
                    onClick={() => setVoiceAgentOpen(true)}
                    aria-label={t.ask.voiceBtnTitle}
                    title={t.ask.voiceBtnTitle}
                  >
                    <AudioLines size={14} color="var(--lime)" />
                    <span>{t.ask.voiceBtn}</span>
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <WakilModeMenu side="bottom" align="end" />

                  <button
                    type="submit"
                    className="composer-send-btn pressable"
                    disabled={!input.trim()}
                    aria-label={t.ask.askAriaLabel}
                    style={{
                      borderRadius: '50%',
                      background: input.trim()
                        ? 'var(--lime)'
                        : 'rgba(244, 241, 232, 0.18)',
                      color: input.trim() ? 'var(--lime-ink)' : 'var(--ink)',
                      opacity: input.trim() ? 1 : 0.92,
                    }}
                  >
                    <ArrowUp size={17} />
                  </button>
                </div>
              </div>
            </form>
          </div>

          {(listening || transcribing || voiceError) && (
            <div
              style={{
                textAlign: 'center',
                fontSize: 11.5,
                color: voiceError ? 'var(--coral)' : 'var(--lime)',
                marginTop: -12,
              }}
            >
              {voiceError
                ? voiceError
                : transcribing
                ? t.ask.transcribingNote
                : t.ask.listeningNote}
            </div>
          )}

          {/* Staggered centered starter pills while input is empty */}
          <AnimatePresence>
            {!input.trim() && (
              <motion.div
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduced ? undefined : { opacity: 0, y: 4 }}
                transition={{ duration: 0.18 }}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  gap: 8,
                  margin: '0 auto',
                }}
              >
                {t.ask.starters.map((item, idx) => {
                  const Icon = STARTER_ICONS[idx % STARTER_ICONS.length]
                  return (
                    <motion.button
                      key={item.label}
                      type="button"
                      className="starter-pill pressable"
                      initial={reduced ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={
                        reduced
                          ? { duration: 0 }
                          : { duration: 0.24, delay: idx * 0.045, ease: [0.23, 1, 0.32, 1] }
                      }
                      onClick={() => startCase(item.prompt)}
                    >
                      <Icon size={13} color="var(--muted-dim)" />
                      <span>{item.label}</span>
                    </motion.button>
                  )
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 11.5,
            color: 'var(--muted-dim)',
            textAlign: 'center',
            paddingTop: 8,
          }}
        >
          <span>{t.ask.footerDisclaimer}</span>
        </div>
      </div>

      <VoiceAgentModal
        open={voiceAgentOpen}
        title={activeVoiceCase?.title || (languageMode === 'Tamil' ? 'புதிய குரல் உரையாடல்' : 'New voice session')}
        languageMode={languageMode}
        onCycleLanguage={toggleLanguage}
        recentMessages={activeVoiceCase?.messages || []}
        onSendVoiceTurn={handleAskVoiceTurn}
        onClose={handleCloseVoiceAgent}
      />
    </AppShell>
  )
}
