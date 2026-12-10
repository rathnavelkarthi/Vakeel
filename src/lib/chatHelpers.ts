import { useEffect, useRef, useState } from 'react'
import { CaseDocument, CaseFile } from '../data/mockData'
import { transcribeWithCartesia } from './cartesiaApi'
import { getSpeechLangCode, LanguageMode } from './i18n'

export const PENDING_PROMPT_KEY = 'vakeel_pending_prompt_v1'

export function isGreetingOnly(text: string): boolean {
  const clean = text.trim().toLowerCase().replace(/[!.,?।]+$/g, '')
  return [
    'hi',
    'hello',
    'hey',
    'hii',
    'helo',
    'vanakkam',
    'வணக்கம்',
    'good morning',
    'good evening',
    'good afternoon',
    'test',
    'yo',
  ].includes(clean)
}

/**
 * A user can ask for a lawyer in plain language — "apply", "need a lawyer",
 * "connect me to an advocate", or Tamil equivalents. We keep this deliberately
 * narrow so ordinary legal questions like "how do I apply for bail?" don't
 * create a request by accident.
 */
export function detectLawyerRequest(text: string): boolean {
  const lower = text.toLowerCase().trim()
  if (!lower) return false

  // Standalone "apply" / "apply now" is the explicit quick request.
  if (/^(apply|apply now|apply please|apply for a lawyer|apply for lawyer)[!. ]*$/.test(lower)) {
    return true
  }

  const person = /\b(lawyer|advocate|vakeel|wakil|counsel|representation)\b/.test(lower)
  const intent = /\b(need|want|require|find|hire|connect|contact|assign|request|reach|speak|talk|get|apply|available|help)\b/.test(
    lower
  )
  if (person && intent) return true

  if (
    /\b(i need (a |an )?(legal|lawyer|advocate)|represent me|legal representation|connect me (with|to) (a |an )?(lawyer|advocate)|speak (to|with) (a |an )?(lawyer|advocate))\b/.test(
      lower
    )
  ) {
    return true
  }

  return /(வக்கீல்\s*(தேவை|வேண்டும்)|வழக்கறிஞர்\s*(தேவை|வேண்டும்))/.test(text)
}

/** True when the whole message is a request for a lawyer, not a legal question. */
export function isLawyerRequestOnly(text: string): boolean {
  const lower = text.toLowerCase().trim()
  if (
    /^(apply|apply now|apply please|lawyer|advocate|need (a |an )?(lawyer|advocate|legal help)|i need (a |an )?(lawyer|advocate)|connect me (to|with) (a |an )?(lawyer|advocate)|speak (to|with) (a |an )?(lawyer|advocate))\s*[!.?]*$/.test(
      lower
    )
  ) {
    return true
  }
  return /^(வக்கீல்\s*(தேவை|வேண்டும்)|வழக்கறிஞர்\s*(தேவை|வேண்டும்))\s*[!.?]*$/.test(
    text.trim()
  )
}

export function inferCaseMeta(prompt: string): {
  title: string
  city: string
  matter: string
  amountLabel: string
  forum: string
  nextStep: string
  strengthScore: number
  strengthLabel: 'STRONG' | 'MODERATE' | 'EARLY'
  isGenericGreeting: boolean
} {
  if (isGreetingOnly(prompt)) {
    return {
      title: 'New legal chat',
      city: 'India',
      matter: 'Waiting for your question',
      amountLabel: 'General enquiry',
      forum: 'Indian Legal Guide',
      nextStep: 'Describe your situation',
      strengthScore: 50,
      strengthLabel: 'EARLY',
      isGenericGreeting: true,
    }
  }

  const lower = prompt.toLowerCase()
  const cityMatch =
    lower.match(
      /\b(mumbai|delhi|bengaluru|bangalore|chennai|hyderabad|pune|kolkata|ahmedabad|jaipur|noida|gurgaon)\b/i
    )?.[1] || 'India'
  const cleanCity =
    cityMatch.charAt(0).toUpperCase() + cityMatch.slice(1).toLowerCase()
  const amountMatch =
    prompt.match(/₹\s?[\d,]+|rs\.?\s?[\d,]+/i)?.[0] || 'General enquiry'

  if (
    lower.includes('deposit') ||
    lower.includes('landlord') ||
    lower.includes('rent') ||
    prompt.includes('வாடகை') ||
    prompt.includes('முன்பணம்')
  ) {
    return {
      title: 'Security deposit',
      city: cleanCity,
      matter: 'Security deposit recovery',
      amountLabel: amountMatch,
      forum: 'Rent Authority',
      nextStep: 'Review lease & send notice',
      strengthScore: 82,
      strengthLabel: 'STRONG',
      isGenericGreeting: false,
    }
  }
  if (
    lower.includes('challan') ||
    lower.includes('traffic') ||
    lower.includes('police') ||
    lower.includes('car') ||
    prompt.includes('சலான்') ||
    prompt.includes('போக்குவரத்து')
  ) {
    return {
      title: 'Traffic challan dispute',
      city: cleanCity,
      matter: 'Motor Vehicles Act enquiry',
      amountLabel: amountMatch,
      forum: 'Virtual Traffic Court',
      nextStep: 'Check Parivahan & RC records',
      strengthScore: 74,
      strengthLabel: 'MODERATE',
      isGenericGreeting: false,
    }
  }
  if (
    lower.includes('salary') ||
    lower.includes('employer') ||
    lower.includes('hr') ||
    lower.includes('job') ||
    lower.includes('termination') ||
    prompt.includes('சம்பளம்')
  ) {
    return {
      title: 'Employment & salary',
      city: cleanCity,
      matter: 'Workplace & dues enquiry',
      amountLabel: amountMatch,
      forum: 'Labour Commissioner',
      nextStep: 'Gather offer letter & payslips',
      strengthScore: 79,
      strengthLabel: 'STRONG',
      isGenericGreeting: false,
    }
  }
  if (
    lower.includes('rti') ||
    lower.includes('consumer') ||
    lower.includes('refund') ||
    prompt.includes('நுகர்வோர்')
  ) {
    return {
      title: lower.includes('rti') ? 'RTI application' : 'Consumer complaint',
      city: cleanCity,
      matter: lower.includes('rti')
        ? 'Right to Information Act'
        : 'Consumer Protection Act',
      amountLabel: amountMatch,
      forum: lower.includes('rti')
        ? 'PIO / State Info Commission'
        : 'e-Daakhil Consumer Forum',
      nextStep: 'Organize bills & timeline',
      strengthScore: 76,
      strengthLabel: 'MODERATE',
      isGenericGreeting: false,
    }
  }

  const shortTitle =
    prompt.trim().split(/\s+/).slice(0, 5).join(' ').replace(/[?.!,]+$/, '') ||
    'Legal conversation'
  return {
    title: shortTitle.length > 28 ? shortTitle.slice(0, 28) + '…' : shortTitle,
    city: cleanCity,
    matter: shortTitle,
    amountLabel: amountMatch,
    forum: 'Indian Legal Guide',
    nextStep: 'Explore facts & options',
    strengthScore: 68,
    strengthLabel: 'EARLY',
    isGenericGreeting: false,
  }
}

export function isTextReadableFile(file: File): boolean {
  return (
    file.type.startsWith('text/') ||
    /\.(txt|md|csv|json|log)$/i.test(file.name)
  )
}

export function getPreparationChecklist(
  caseFile: Pick<CaseFile, 'city' | 'amountLabel' | 'documents' | 'messages'>
): { label: string; done: boolean }[] {
  const hasSpecificCity = Boolean(caseFile.city && caseFile.city !== 'India')
  const hasAmountOrFact = Boolean(
    caseFile.amountLabel && caseFile.amountLabel !== 'General enquiry'
  )
  const hasReadableDoc = caseFile.documents.some((d) => Boolean(d.contentPreview))
  const hasAnyDoc = caseFile.documents.length > 0
  const hasUserDetails = caseFile.messages.some(
    (m) => m.role === 'user' && m.content.trim().length > 30
  )

  return [
    { label: 'Core situation described in plain language', done: hasUserDetails },
    { label: 'City / jurisdiction identified', done: hasSpecificCity },
    { label: 'Disputed amount or key claim noted', done: hasAmountOrFact },
    {
      label: hasReadableDoc
        ? 'Text record attached & read into brief'
        : 'Supporting notice, agreement, or text pasted',
      done: hasAnyDoc,
    },
  ]
}

export async function readAttachedFiles(files: File[]): Promise<CaseDocument[]> {
  const docs: CaseDocument[] = []
  for (const file of files) {
    const kb = Math.max(1, Math.round(file.size / 1024))
    const sizeLabel = kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`
    let contentPreview: string | undefined
    const readable = isTextReadableFile(file)
    if (readable) {
      try {
        contentPreview = (await file.text()).slice(0, 3000)
      } catch {
        // ignore read error
      }
    }
    docs.push({
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      meta: contentPreview
        ? `${sizeLabel} · Text read (${contentPreview.length.toLocaleString()} chars)`
        : `${sizeLabel} · Filename only (PDF/image OCR on roadmap)`,
      contentPreview,
    })
  }
  return docs
}

export function groupCasesBySection(cases: CaseFile[]): {
  label: string
  items: CaseFile[]
}[] {
  const today: CaseFile[] = []
  const earlier: CaseFile[] = []

  for (const c of cases) {
    const ts = c.messages[c.messages.length - 1]?.timestamp || ''
    if (ts.includes('TODAY') || ts.includes('JUST NOW') || c.id.startsWith('case-')) {
      today.push(c)
    } else {
      earlier.push(c)
    }
  }

  const groups: { label: string; items: CaseFile[] }[] = []
  if (today.length > 0) groups.push({ label: 'Today', items: today })
  if (earlier.length > 0) groups.push({ label: 'Previous', items: earlier })
  return groups
}

interface SpeechRecognitionInstance {
  lang: string
  interimResults: boolean
  onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void
  onend: () => void
  onerror: () => void
  start: () => void
  stop: () => void
}

export function describeMicError(err: unknown): string {
  const name = err instanceof DOMException ? err.name : ''
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    return 'Microphone requires HTTPS or http://localhost. Open on localhost or type your question.'
  }
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Microphone permission is blocked in your browser. Allow mic access or type below.'
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No microphone was found on this device. Connect a mic or type below.'
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Microphone is currently busy in another app or tab. Close it and try again.'
  }
  return 'Could not access the microphone. Check browser mic settings or type below.'
}

export function useVoiceDictation(
  languageMode: LanguageMode,
  onTranscript: (text: string) => void
) {
  const [listening, setListening] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [error, setError] = useState('')
  const recRef = useRef<SpeechRecognitionInstance | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const onTranscriptRef = useRef(onTranscript)
  onTranscriptRef.current = onTranscript

  function cleanupMedia() {
    try {
      recRef.current?.stop()
    } catch {
      // ignore
    }
    recRef.current = null
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop()
      } catch {
        // ignore
      }
    }
    recorderRef.current = null
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }

  useEffect(() => {
    return () => cleanupMedia()
  }, [])

  function hasMediaRecorder(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined'
    )
  }

  function getSpeechRecognitionCtor() {
    if (typeof window === 'undefined') return undefined
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance
    }
    return w.SpeechRecognition || w.webkitSpeechRecognition
  }

  function isSupported(): boolean {
    return hasMediaRecorder() || Boolean(getSpeechRecognitionCtor())
  }

  async function stopAndTranscribe(): Promise<void> {
    const recorder = recorderRef.current
    if (!recorder || recorder.state === 'inactive') {
      cleanupMedia()
      setListening(false)
      return
    }

    setListening(false)
    setTranscribing(true)

    try {
      const audioBlob = await new Promise<Blob>((resolve) => {
        let resolved = false
        const done = () => {
          if (resolved) return
          resolved = true
          const type = recorder.mimeType || 'audio/webm'
          resolve(new Blob(chunksRef.current, { type }))
        }
        recorder.onstop = done
        try {
          recorder.requestData()
        } catch {
          // ignore
        }
        try {
          recorder.stop()
        } catch {
          done()
        }
        window.setTimeout(done, 600)
      })

      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
      recorderRef.current = null

      if (audioBlob.size < 400) {
        setError('Recording was too short. Hold the mic on while speaking.')
        return
      }

      const text = await transcribeWithCartesia(audioBlob, languageMode)
      if (text) {
        setError('')
        onTranscriptRef.current(text)
      } else {
        setError('Could not detect speech clearly. Try speaking closer to the mic.')
      }
    } catch {
      setError('Speech transcription failed. Check your mic or type your question.')
    } finally {
      setTranscribing(false)
    }
  }

  async function start(): Promise<boolean> {
    setError('')
    chunksRef.current = []

    if (hasMediaRecorder()) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        })
        streamRef.current = stream
        const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : ''
        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream)
        recorderRef.current = recorder
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data)
        }
        recorder.start(150)
        setListening(true)
        return true
      } catch (err) {
        setError(describeMicError(err))
        cleanupMedia()
        setListening(false)
        return false
      }
    }

    const SR = getSpeechRecognitionCtor()
    if (!SR) {
      setError('Voice input is not supported in this browser.')
      return false
    }

    try {
      const rec = new SR()
      rec.lang = getSpeechLangCode(languageMode)
      rec.interimResults = false
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || ''
        if (transcript) onTranscriptRef.current(transcript)
      }
      rec.onend = () => setListening(false)
      rec.onerror = () => {
        setListening(false)
        setError('Browser speech recognition was interrupted.')
      }
      recRef.current = rec
      setListening(true)
      rec.start()
      return true
    } catch (err) {
      setError(describeMicError(err))
      setListening(false)
      return false
    }
  }

  function toggle(): boolean {
    if (transcribing) return true
    if (listening) {
      if (recorderRef.current) {
        void stopAndTranscribe()
      } else {
        recRef.current?.stop()
        setListening(false)
      }
      return true
    }
    void start()
    return true
  }

  return { listening, transcribing, error, clearError: () => setError(''), toggle, isSupported }
}
