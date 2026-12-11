import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { toast } from 'sonner'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  AudioLines,
  Check,
  Copy,
  Download,
  FileEdit,
  FileText,
  Mic,
  Paperclip,
  Plus,
  Square,
} from 'lucide-react'
import { useAuth } from '../lib/auth'
import { flagEnabled } from '../lib/flags'
import {
  defaultVoiceForLanguage,
  prepareTranscriptForSpeech,
  speakWithCartesia,
} from '../lib/cartesiaApi'
import {
  getPreparationChecklist,
  readAttachedFiles,
  useVoiceDictation,
} from '../lib/chatHelpers'
import { getTranslations } from '../lib/i18n'
import { AppShell } from '../components/AppShell'
// The voice modal is heavy (audio graph, ~1.5k lines of JSX). It is only needed
// after the user explicitly opens it, so keep it off the chat stream's render
// path — a token arriving must not re-render a closed dialog.
const VoiceAgentModal = lazy(() =>
  import('../features/voice/VoiceAgentModal').then((m) => ({
    default: m.VoiceAgentModal,
  }))
)
import { AnimatedNumber } from '../components/open-source/AnimatedNumber'
import { WakilModeMenu } from '../components/open-source/WakilModeMenu'
import { CitationsPanel } from '../features/chat/CitationsPanel'
import { ComposerSuggestions } from '../features/chat/ComposerSuggestions'
import { MessageRow } from '../features/chat/MessageRow'
import { StreamingMessageRow } from '../features/chat/StreamingMessageRow'
import { VoiceInput } from '../features/chat/VoiceInput'
import type { MessageCallbacks } from '../features/chat/types'

export function ChatPage() {
  const { caseId } = useParams<{ caseId?: string }>()
  const reduced = useReducedMotion()
  const {
    cases,
    activeCaseId,
    setActiveCaseId,
    sendUserMessage,
    regenerateLastReply,
    stopGenerating,
    pendingCases,
    addDocumentToCase,
    setMessageReaction,
    languageMode,
    toggleLanguage,
    lawyerRequests,
  } = useAuth()

  const t = getTranslations(languageMode)

  // All four new slices are off by default and hard-disabled under automation,
  // so the established DOM contract stays byte-for-byte unchanged in E2E.
  const showCitations = flagEnabled('chatCitations')
  const showVoiceWaveform = flagEnabled('voiceWaveform')
  const showComposerSuggestions = flagEnabled('composerSuggestions')

  const resolvedCase =
    cases.find((c) => c.id === (caseId || activeCaseId)) || cases[0]

  // Only the route chooses the active case. Reading `cases` through a ref keeps
  // this effect out of the per-token stream path.
  const casesForRouteRef = useRef(cases)
  casesForRouteRef.current = cases
  useEffect(() => {
    if (caseId && casesForRouteRef.current.some((c) => c.id === caseId)) {
      setActiveCaseId(caseId)
    }
  }, [caseId, setActiveCaseId])

  const [input, setInput] = useState('')
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null)
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null)
  const [voiceAgentOpen, setVoiceAgentOpen] = useState(false)
  const [panelTab, setPanelTab] = useState<'case' | 'draft'>('case')
  const [plusMenuOpen, setPlusMenuOpen] = useState(false)
  const [scrolledUp, setScrolledUp] = useState(false)
  const scrolledUpRef = useRef(false)
  const [draftCanvas, setDraftCanvas] = useState<{
    title: string
    content: string
  } | null>(null)
  const [mobilePanelTrigger, setMobilePanelTrigger] = useState<boolean | undefined>(
    undefined
  )

  useEffect(() => {
    setDraftCanvas(null)
    setPanelTab('case')
    scrolledUpRef.current = false
    setScrolledUp(false)
  }, [resolvedCase.id])

  const loading = !!pendingCases[resolvedCase.id]
  const threadContainerRef = useRef<HTMLDivElement>(null)
  const threadEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const msgAudioRef = useRef<HTMLAudioElement | null>(null)
  const msgTtsCancelRef = useRef<(() => void) | null>(null)
  const msgTtsAbortRef = useRef<AbortController | null>(null)

  function stopMessagePlayback() {
    msgTtsAbortRef.current?.abort()
    msgTtsAbortRef.current = null
    msgTtsCancelRef.current?.()
    msgTtsCancelRef.current = null
    if (msgAudioRef.current) {
      msgAudioRef.current.pause()
      msgAudioRef.current.removeAttribute('src')
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // ignore
      }
    }
    setSpeakingMsgId(null)
  }

  useEffect(() => {
    return () => stopMessagePlayback()
  }, [])

  async function toggleReadAloud(msgId: string, content: string) {
    if (speakingMsgId === msgId) {
      stopMessagePlayback()
      return
    }
    stopMessagePlayback()
    const clean = prepareTranscriptForSpeech(content)
    if (!clean) return

    setSpeakingMsgId(msgId)
    const controller = new AbortController()
    msgTtsAbortRef.current = controller

    // Pre-unlock a single Audio element synchronously inside the user gesture
    const unlockedAudio = msgAudioRef.current || new Audio()
    unlockedAudio.muted = true
    unlockedAudio.src =
      'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA='
    unlockedAudio.play().catch(() => {})
    msgAudioRef.current = unlockedAudio

    const voiceId = defaultVoiceForLanguage(languageMode)
    const handle = await speakWithCartesia(content, {
      voiceId,
      language: languageMode,
      signal: controller.signal,
      audioElement: unlockedAudio,
      onEnded: () => {
        if (!controller.signal.aborted) setSpeakingMsgId(null)
      },
      onError: () => {
        if (!controller.signal.aborted) setSpeakingMsgId(null)
      },
    })
    if (controller.signal.aborted) {
      handle.cancel()
      return
    }
    msgTtsCancelRef.current = handle.cancel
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

  // Streaming tokens arrive faster than frames. Scroll directly on the
  // container at most once per frame instead of starting a fresh smooth-scroll
  // animation on every token — smooth scroll forces layout and compositing work
  // during exactly the window the frame budget measures.
  const scrollFrameRef = useRef<number | null>(null)
  useEffect(() => {
    return () => {
      if (scrollFrameRef.current !== null) {
        window.cancelAnimationFrame(scrollFrameRef.current)
        scrollFrameRef.current = null
      }
    }
  }, [])
  useEffect(() => {
    if (scrolledUp || scrollFrameRef.current !== null) return
    scrollFrameRef.current = window.requestAnimationFrame(() => {
      scrollFrameRef.current = null
      const el = threadContainerRef.current
      if (el) el.scrollTop = el.scrollHeight
    })
  }, [
    resolvedCase?.messages.length,
    resolvedCase?.messages[resolvedCase.messages.length - 1]?.content,
    loading,
    scrolledUp,
  ])

  useEffect(() => {
    function onEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') setPlusMenuOpen(false)
    }
    window.addEventListener('keydown', onEsc)
    return () => window.removeEventListener('keydown', onEsc)
  }, [])

  async function sendText(rawText: string) {
    const text = rawText.trim()
    if (!text || loading || !resolvedCase) return
    setInput('')
    await sendUserMessage(resolvedCase.id, text)
  }

  function handleOpenDraft(title: string, content: string) {
    setDraftCanvas({ title, content })
    setPanelTab('draft')
    setMobilePanelTrigger(true)
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || [])
    if (files.length === 0 || !resolvedCase) return
    const docs = await readAttachedFiles(files)
    docs.forEach((doc) => addDocumentToCase(resolvedCase.id, doc))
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
          ? `${docs.length} உரை ஆவணம் வழக்குக் கோப்பில் சேர்க்கப்பட்டது`
          : `Read ${docs.length} text file${docs.length > 1 ? 's' : ''} into case file`
      )
    }
    e.target.value = ''
  }

  function copyMessage(id: string, text: string) {
    navigator.clipboard?.writeText(text)
    setCopiedMsgId(id)
    toast.success(
      languageMode === 'Tamil' ? 'பதில் நகலெடுக்கப்பட்டது' : 'Copied reply to clipboard'
    )
    window.setTimeout(() => setCopiedMsgId(null), 1600)
  }

  function handleReaction(msgId: string, nextReaction: 'up' | 'down', current?: 'up' | 'down') {
    setMessageReaction(resolvedCase.id, msgId, nextReaction)
    if (current !== nextReaction) {
      toast.success(t.chat.actions.feedbackSaved)
    }
  }

  // Rows receive one stable callbacks object. Refs keep the latest closures
  // without invalidating memoisation on every composer keystroke.
  const actionHandlersRef = useRef({
    copyMessage,
    toggleReadAloud,
    handleReaction,
    handleOpenDraft,
    sendText,
  })
  actionHandlersRef.current = {
    copyMessage,
    toggleReadAloud,
    handleReaction,
    handleOpenDraft,
    sendText,
  }

  const messageCallbacks = useMemo<MessageCallbacks>(
    () => ({
      onCopy: (message) =>
        actionHandlersRef.current.copyMessage(message.id, message.content),
      onListen: (message) => {
        void actionHandlersRef.current.toggleReadAloud(
          message.id,
          message.content
        )
      },
      onRegenerate: () => regenerateLastReply(resolvedCase.id),
      onReaction: (id, reaction, current) =>
        actionHandlersRef.current.handleReaction(id, reaction, current),
      onOpenDraft: (title, content) =>
        actionHandlersRef.current.handleOpenDraft(title, content),
      onFollowUp: (text) => {
        void actionHandlersRef.current.sendText(text)
      },
    }),
    [regenerateLastReply, resolvedCase.id]
  )

  function downloadCanvasDraft() {
    if (!draftCanvas) return
    const blob = new Blob([draftCanvas.content], {
      type: 'text/plain;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${
      draftCanvas.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'vakeel-draft'
    }.txt`
    a.click()
    URL.revokeObjectURL(url)
    toast.success(languageMode === 'Tamil' ? '.txt வரைவு பதிவிறக்கப்பட்டது' : 'Downloaded .txt draft')
  }

  const rawChecklist = getPreparationChecklist(resolvedCase)
  const hasReadableDoc = resolvedCase.documents.some((d) => Boolean(d.contentPreview))
  const localizedChecklistLabels = [
    t.chat.checklist.described,
    t.chat.checklist.cityIdentified,
    t.chat.checklist.amountNoted,
    hasReadableDoc
      ? t.chat.checklist.readableDocAttached
      : t.chat.checklist.supportingDocAttached,
  ]
  const checklist = rawChecklist.map((item, idx) => ({
    label: localizedChecklistLabels[idx] || item.label,
    done: item.done,
  }))

  let lastStandardAssistantId: string | null = null
  for (let i = resolvedCase.messages.length - 1; i >= 0; i--) {
    const candidate = resolvedCase.messages[i]
    if (candidate.role === 'assistant' && candidate.kind !== 'lawyer-request') {
      lastStandardAssistantId = candidate.id
      break
    }
  }

  const followUpSuggestions = useMemo(
    () =>
      languageMode === 'Tamil'
        ? [
            'என்னென்ன ஆவணங்களைத் தயாராக வைத்திருக்க வேண்டும்?',
            'இதற்கான சட்ட அறிவிப்பு வரைவு தயாரிக்கவும்',
          ]
        : [
            'What documents should I keep ready?',
            'Draft a formal notice for this',
          ],
    [languageMode]
  )

  const contextPanel = (
    <>
      <div
        role="tablist"
        aria-label="Case panel sections"
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 4,
          padding: 4,
          borderRadius: 10,
          background: 'var(--surface-card)',
          border: '1px solid var(--line-subtle)',
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={panelTab === 'case'}
          onClick={() => setPanelTab('case')}
          style={{
            position: 'relative',
            height: 30,
            borderRadius: 7,
            border: 'none',
            background: 'transparent',
            color: panelTab === 'case' ? 'var(--muted)' : 'var(--muted-dim)',
            fontSize: 11,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {panelTab === 'case' && (
            <motion.span
              layoutId="panel-tab-bg"
              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: 7,
                background: 'rgba(244, 241, 232, 0.06)',
                border: 'none',
                zIndex: 0,
              }}
            />
          )}
          <span style={{ position: 'relative', zIndex: 1 }}>{t.chat.caseFileTab}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={panelTab === 'draft'}
          onClick={() => setPanelTab('draft')}
          style={{
            position: 'relative',
            height: 30,
            borderRadius: 7,
            border: 'none',
            background: 'transparent',
            color: panelTab === 'draft' ? 'var(--muted)' : 'var(--muted-dim)',
            fontSize: 11,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
          }}
        >
          {panelTab === 'draft' && (
            <motion.span
              layoutId="panel-tab-bg"
              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: 7,
                background: 'rgba(244, 241, 232, 0.06)',
                border: 'none',
                zIndex: 0,
              }}
            />
          )}
          <span
            style={{
              position: 'relative',
              zIndex: 1,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <FileEdit size={11} />
            <span>{t.chat.draftCanvasTab}</span>
          </span>
        </button>
      </div>

      {panelTab === 'draft' ? (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            flex: 1,
            minHeight: 0,
          }}
        >
          {draftCanvas ? (
            <>
              <input
                value={draftCanvas.title}
                onChange={(e) =>
                  setDraftCanvas((d) => (d ? { ...d, title: e.target.value } : d))
                }
                aria-label="Draft document title"
                style={{
                  height: 36,
                  borderRadius: 8,
                  border: '1px solid var(--line)',
                  background: 'var(--surface-card)',
                  color: 'var(--ink)',
                  padding: '0 10px',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              />
              <textarea
                value={draftCanvas.content}
                onChange={(e) =>
                  setDraftCanvas((d) => (d ? { ...d, content: e.target.value } : d))
                }
                aria-label="Draft document editor"
                style={{
                  flex: 1,
                  minHeight: 320,
                  borderRadius: 10,
                  border: '1px solid var(--line)',
                  background: 'var(--bg)',
                  color: 'var(--ink)',
                  padding: 12,
                  fontSize: 12.5,
                  lineHeight: 1.6,
                  resize: 'none',
                }}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="pressable"
                  onClick={() => {
                    navigator.clipboard?.writeText(draftCanvas.content)
                    toast.success(
                      languageMode === 'Tamil' ? 'வரைவு நகலெடுக்கப்பட்டது' : 'Copied draft text'
                    )
                  }}
                  style={{
                    flex: 1,
                    height: 36,
                    borderRadius: 8,
                    border: '1px solid var(--line-strong)',
                    background: 'var(--surface-hover)',
                    color: 'var(--ink)',
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                  }}
                >
                  <Copy size={12} /> {t.chat.copy}
                </button>
                <button
                  type="button"
                  className="pressable"
                  onClick={downloadCanvasDraft}
                  style={{
                    flex: 1,
                    height: 36,
                    borderRadius: 8,
                    border: 'none',
                    background: 'var(--lime)',
                    color: 'var(--lime-ink)',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                  }}
                >
                  <Download size={12} /> {t.chat.downloadTxt}
                </button>
              </div>
            </>
          ) : (
            <div
              style={{
                background: 'var(--surface-card)',
                border: '1px solid var(--line-subtle)',
                borderRadius: 12,
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 600 }}>
                {t.chat.noDraftTitle}
              </div>
              <div style={{ fontSize: 12, lineHeight: 1.55, color: 'var(--muted-dim)' }}>
                {t.chat.noDraftDesc}
              </div>
              <button
                type="button"
                className="pressable"
                disabled={loading}
                onClick={() =>
                  sendText(
                    languageMode === 'Tamil'
                      ? `${resolvedCase.city} பகுதியில் உள்ள என் "${resolvedCase.matter}" வழக்கிற்கு முறையான சட்ட அறிவிப்பு வரைவு தயாரிக்கவும்.`
                      : `Draft a formal legal notice for my "${resolvedCase.matter}" case in ${resolvedCase.city}.`
                  )
                }
                style={{
                  height: 38,
                  borderRadius: 8,
                  border: 'none',
                  background: 'var(--lime)',
                  color: 'var(--lime-ink)',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {t.chat.askToDraftBtn}
              </button>
            </div>
          )}
        </div>
      ) : (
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
              {t.chat.caseFileHeading}
            </span>
            <span className="chip chip-lime">{resolvedCase.status}</span>
          </div>

          <div
            style={{
              background: 'rgba(244, 241, 232, 0.035)',
              border: 'none',
              borderRadius: 14,
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div
              style={{
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: '0.1em',
                color: 'var(--muted-dim)',
              }}
            >
              {t.chat.matterLabel}
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{resolvedCase.matter}</div>
              <div style={{ fontSize: 12, color: 'var(--muted-dim)', marginTop: 2 }}>
                {resolvedCase.locationLabel} · {resolvedCase.amountLabel}
              </div>
            </div>

            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  fontSize: 10.5,
                  color: 'var(--muted-dim)',
                  marginBottom: 7,
                }}
              >
                <span>{t.chat.briefReadiness}</span>
                <span style={{ color: 'var(--lime)', fontWeight: 600 }}>
                  <AnimatedNumber value={resolvedCase.strengthScore} suffix="/100" /> · {resolvedCase.strengthLabel}
                </span>
              </div>
              <div className="progress-bar-track">
                <div
                  className="progress-bar-fill"
                  style={{
                    transform: `scaleX(${Math.max(0, Math.min(1, resolvedCase.strengthScore / 100))})`,
                  }}
                />
              </div>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  marginTop: 10,
                }}
              >
                {checklist.map((item) => (
                  <div
                    key={item.label}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 7,
                      fontSize: 11,
                      color: item.done ? 'var(--muted)' : 'var(--muted-dim)',
                    }}
                  >
                    <Check
                      size={11}
                      color={item.done ? 'var(--lime)' : 'var(--muted-dim)'}
                      style={{ opacity: item.done ? 1 : 0.45, flexShrink: 0 }}
                    />
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              [t.chat.limitationLabel, resolvedCase.limitation],
              [t.chat.nextStepLabel, resolvedCase.nextStep],
              [t.chat.forumLabel, resolvedCase.forum],
            ].map(([k, v]) => (
              <div
                key={k}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 12,
                  paddingBottom: 8,
                  borderBottom: '1px solid var(--line-subtle)',
                }}
              >
                <span style={{ color: 'var(--muted-dim)' }}>{k}</span>
                <span style={{ color: 'var(--ink)', fontWeight: 500 }}>{v}</span>
              </div>
            ))}
          </div>

          <div>
            <div
              style={{
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: '0.1em',
                color: 'var(--muted-dim)',
                marginBottom: 8,
              }}
            >
              {t.chat.documentsHeading}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {resolvedCase.documents.map((doc) => (
                <div
                  key={doc.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '7px 2px',
                    borderBottom: '1px solid var(--line-subtle)',
                  }}
                >
                  <FileText size={13} color="var(--muted)" style={{ flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 500,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {doc.name}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--muted-dim)' }}>{doc.meta}</div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                className="pressable"
                onClick={() => fileInputRef.current?.click()}
                style={{
                  width: '100%',
                  height: 36,
                  borderRadius: 10,
                  border: 'none',
                  background: 'rgba(244, 241, 232, 0.05)',
                  color: 'var(--muted)',
                  fontSize: 12,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  cursor: 'pointer',
                }}
              >
                <Plus size={13} /> {t.chat.addDocument}
              </button>
              <div style={{ fontSize: 10.5, lineHeight: 1.45, color: 'var(--muted-dim)' }}>
                {t.chat.docsHint}
              </div>
            </div>
          </div>

          <div
            style={{
              marginTop: 'auto',
              paddingTop: 14,
              borderTop: '1px solid var(--line-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 12.5, fontWeight: 600 }}>{t.chat.counselTitle}</div>
            <div style={{ fontSize: 11, color: 'var(--muted-dim)', lineHeight: 1.5 }}>
              {t.chat.counselDesc}
            </div>
            <Link
              to="/app/advocates"
              className="pressable"
              style={{
                height: 36,
                borderRadius: 999,
                border: '1px solid var(--line-strong)',
                background: 'rgba(244, 241, 232, 0.03)',
                color: 'var(--ink)',
                fontSize: 12,
                fontWeight: 500,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              {t.chat.browseAdvocates} <ArrowRight size={13} />
            </Link>
          </div>
        </>
      )}

      {showCitations && <CitationsPanel messages={resolvedCase.messages} />}
    </>
  )

  return (
    <AppShell
      headerTitle={t.chat.headerTitle}
      headerStatus=""
      backTo="/app"
      onShare={() => navigator.clipboard?.writeText(window.location.href)}
      backdropActive={loading || listening || transcribing || voiceAgentOpen}
      contextPanel={contextPanel}
      forceContextOpen={mobilePanelTrigger}
      onContextToggle={(open) => setMobilePanelTrigger(open)}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleFileSelected}
        style={{ display: 'none' }}
      />

      {/* Thread */}
      <div
        ref={threadContainerRef}
        data-workspace-active={loading || listening || transcribing || voiceAgentOpen ? 'true' : 'false'}
        role="log"
        aria-live="polite"
        aria-busy={loading}
        onScroll={(e) => {
          const el = e.currentTarget
          const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
          const next = distanceFromBottom > 160
          // Auto-scroll fires a scroll event on every frame; only a real change
          // in the user's position should schedule a React render.
          if (next !== scrolledUpRef.current) {
            scrolledUpRef.current = next
            setScrolledUp(next)
          }
        }}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '22px 20px',
          position: 'relative',
        }}
      >
        <div
          style={{
            maxWidth: 720,
            margin: '0 auto',
            paddingBottom: 24,
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          <div
            style={{
              paddingBottom: 14,
              borderBottom: '1px solid var(--line-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <h1
              style={{
                margin: 0,
                fontFamily: 'var(--font-serif)',
                fontSize: 'clamp(22px, 2.6vw, 28px)',
                fontWeight: 400,
                lineHeight: 1.18,
                letterSpacing: '-0.01em',
                color: 'var(--ink)',
              }}
            >
              {resolvedCase.title}
            </h1>
          </div>

          <div
            style={{
              textAlign: 'center',
              fontSize: 11,
              letterSpacing: '0.1em',
              color: 'var(--muted-dim)',
            }}
          >
            {resolvedCase.messages[0]?.timestamp || 'TODAY'}
          </div>

          {resolvedCase.messages.map((m, idx) => {
            const isLast = idx === resolvedCase.messages.length - 1
            const isStreamingThis = isLast && m.role === 'assistant' && loading
            const isLatestStandardAssistant = m.id === lastStandardAssistantId
            const linkedRequest =
              m.kind === 'lawyer-request' && m.requestId
                ? lawyerRequests.find((r) => r.id === m.requestId)
                : undefined

            const rowProps = {
              message: m,
              languageMode,
              t,
              listening,
              busy: loading,
              reduced,
              copiedMsgId,
              speakingMsgId,
              linkedRequest,
              isLatestStandardAssistant,
              followUpSuggestions,
              callbacks: messageCallbacks,
            }

            // Only the live row is allowed to re-render on every token.
            if (isStreamingThis) {
              return <StreamingMessageRow key={m.id} {...rowProps} />
            }
            return <MessageRow key={m.id} {...rowProps} />
          })}

          <div ref={threadEndRef} />
        </div>
      </div>

      {/* Multi-line Bottom Composer with Centered Scroll-to-Bottom Pill */}
      <div style={{ position: 'relative', padding: '10px 20px 14px' }}>
        <div className="scroll-bottom-anchor">
          <AnimatePresence>
            {scrolledUp && (
              <motion.button
                type="button"
                className="scroll-bottom-pill pressable"
                aria-label={t.chat.scrollToBottom}
                initial={reduced ? false : { opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, y: 8, scale: 0.95 }}
                transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                onClick={() => threadEndRef.current?.scrollIntoView({ behavior: 'smooth' })}
              >
                <ArrowDown size={14} />
                <span>{t.chat.scrollToBottom}</span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {showComposerSuggestions && (
          <ComposerSuggestions
            languageMode={languageMode}
            extraPrompts={followUpSuggestions}
            onPick={(text) => {
              setInput((prev) => (prev ? `${prev} ${text}` : text))
              textareaRef.current?.focus()
            }}
          />
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault()
            sendText(input)
          }}
          className="composer-box"
          style={{
            maxWidth: 720,
            margin: '0 auto',
            opacity: voiceAgentOpen ? 0.72 : 1,
            transform: voiceAgentOpen && !reduced ? 'scale(0.99)' : 'scale(1)',
            transition: 'opacity 180ms ease, transform 200ms var(--ease-out), border-color 180ms var(--ease-out), box-shadow 180ms var(--ease-out)',
          }}
        >
          <textarea
            ref={textareaRef}
            rows={1}
            className="composer-textarea"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                sendText(input)
              }
            }}
            placeholder={t.chat.composerPlaceholder}
            aria-label={t.chat.composerPlaceholder}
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
                aria-label="Add attachment or draft prompt"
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
                    boxShadow: '0 16px 40px rgba(0,0,0,0.75)',
                    zIndex: 30,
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
                onClick={() => {
                  stopMessagePlayback()
                  setVoiceAgentOpen(true)
                }}
                aria-label={t.ask.voiceBtnTitle}
                title={t.ask.voiceBtnTitle}
              >
                <AudioLines size={14} color="var(--lime)" />
                <span>{t.ask.voiceBtn}</span>
              </button>

              {showVoiceWaveform && (
                <VoiceInput
                  active={listening}
                  disabled={transcribing}
                  onToggle={() => {
                    stopMessagePlayback()
                    void toggleVoice()
                  }}
                />
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <WakilModeMenu side="top" align="end" />

              <AnimatePresence mode="wait" initial={false}>
                {loading ? (
                  <motion.button
                    key="stop-btn"
                    type="button"
                    initial={reduced ? false : { scale: 0.85, opacity: 0.6 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={reduced ? undefined : { scale: 0.85, opacity: 0.6 }}
                    transition={{ duration: 0.14 }}
                    className="composer-send-btn stop pressable"
                    onClick={() => stopGenerating(resolvedCase.id)}
                    aria-label={t.chat.stopGenerating}
                    title={t.chat.stopGenerating}
                    style={{
                      borderRadius: '50%',
                      borderColor: 'var(--line-lime)',
                      background: 'var(--surface-hover)',
                      color: 'var(--lime)',
                    }}
                  >
                    <Square size={14} fill="var(--lime)" />
                  </motion.button>
                ) : (
                  <motion.button
                    key="send-btn"
                    type="submit"
                    initial={reduced ? false : { scale: 0.85, opacity: 0.6 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={reduced ? undefined : { scale: 0.85, opacity: 0.6 }}
                    transition={{ duration: 0.14 }}
                    className="composer-send-btn pressable"
                    disabled={!input.trim() || loading}
                    aria-label={t.chat.sendLabel}
                    style={{
                      borderRadius: '50%',
                      background: input.trim()
                        ? 'var(--lime)'
                        : 'rgba(244, 241, 232, 0.14)',
                      color: input.trim() ? 'var(--lime-ink)' : 'var(--ink)',
                      opacity: input.trim() ? 1 : 0.72,
                    }}
                  >
                    <ArrowUp size={17} />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          </div>
        </form>
        {(listening || transcribing || voiceError) && (
          <div
            style={{
              textAlign: 'center',
              fontSize: 11.5,
              color: voiceError ? 'var(--coral)' : 'var(--lime)',
              marginTop: 6,
            }}
          >
            {voiceError
              ? voiceError
              : transcribing
              ? t.ask.transcribingNote
              : t.ask.listeningNote}
          </div>
        )}
        <div
          style={{
            textAlign: 'center',
            fontSize: 11,
            color: 'var(--muted-dim)',
            marginTop: 8,
          }}
        >
          {t.chat.footerDisclaimer}
        </div>
      </div>

      {voiceAgentOpen && (
        <Suspense fallback={null}>
          <VoiceAgentModal
            open
            title={resolvedCase.title}
            languageMode={languageMode}
            onCycleLanguage={toggleLanguage}
            recentMessages={resolvedCase.messages}
            onSendVoiceTurn={(transcript) =>
              sendUserMessage(resolvedCase.id, transcript, undefined, { voiceMode: true })
            }
            onClose={() => setVoiceAgentOpen(false)}
          />
        </Suspense>
      )}
    </AppShell>
  )
}
