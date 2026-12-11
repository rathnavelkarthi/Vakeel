import React, { useEffect, useRef, useState } from 'react'
import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import { ArrowUp, Mic, Radio, Square, Volume2, VolumeX, X } from 'lucide-react'
import { ChatMessage } from '../../data/mockData'
import {
  ASTRA_VOICES,
  defaultVoiceForLanguage,
  prepareTranscriptForSpeech,
  speakWithCartesia,
  transcribeWithCartesia,
} from '../../lib/cartesiaApi'
import { describeMicError } from '../../lib/chatHelpers'
import { getSpeechLangCode, getTranslations, LanguageMode } from '../../lib/i18n'

type VoicePhase = 'idle' | 'listening' | 'thinking' | 'speaking'

interface VoiceAgentModalProps {
  open: boolean
  title: string
  languageMode: LanguageMode
  onCycleLanguage: () => void
  recentMessages: ChatMessage[]
  onSendVoiceTurn: (
    transcript: string
  ) => Promise<{ reply: string; aborted?: boolean }>
  onClose: () => void
}

interface SpeechRecLike {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((e: SpeechRecognitionResultEventLike) => void) | null
  onerror: ((e?: { error?: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort?: () => void
}

interface SpeechRecognitionResultEventLike {
  resultIndex: number
  results: ArrayLike<{
    isFinal: boolean
    0: { transcript: string }
  }>
}

interface NativeSpeechDetail {
  type: 'partial' | 'final' | 'error' | 'end'
  text?: string
}

interface VakeelNativeSpeechBridge {
  start: (langTag: string) => void
  stop: () => void
  cancel?: () => void
}

// Tiny silent WAV used purely to unlock HTMLAudioElement inside a user gesture
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA='

const VAD_INTERVAL_MS = 50
const CALIBRATION_MS = 250
const SPEECH_MIN_HOLD_MS = 120
const SILENCE_END_MS = 1300
const MAX_UTTERANCE_MS = 25000
const IDLE_BUFFER_RESET_MS = 15000
const ECHO_COOLDOWN_MS = 350
// Hands-free barge-in: while Wakil speaks we keep a separate echo-cancelled mic
// stream open and stop playback as soon as the user talks over it.
const BARGE_IN_CALIBRATION_MS = 320
const BARGE_IN_INTERVAL_MS = 60
const BARGE_IN_RMS = 0.075
const BARGE_IN_HOLD_MS = 380
const MAX_NATIVE_TRANSIENT_RETRIES = 3
const TRANSIENT_NATIVE_SPEECH_ERRORS = new Set([
  'No speech match',
  'No speech input',
  'Recognizer busy',
])

function getNativeSpeechBridge(): VakeelNativeSpeechBridge | undefined {
  if (typeof window === 'undefined') return undefined
  return (
    window as unknown as { __vakeelNativeSpeech?: VakeelNativeSpeechBridge }
  ).__vakeelNativeSpeech
}

function getSpeechRecognitionCtor(): (new () => SpeechRecLike) | undefined {
  if (typeof window === 'undefined') return undefined
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecLike
    webkitSpeechRecognition?: new () => SpeechRecLike
  }
  return w.SpeechRecognition || w.webkitSpeechRecognition
}

function isProxyUnavailableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase()
  return (
    msg.includes('404') ||
    msg.includes('html') ||
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('load failed') ||
    msg.includes('http 5') ||
    msg.includes('aborterror') ||
    msg.includes('timed out')
  )
}

export function VoiceAgentModal({
  open,
  title,
  languageMode,
  onCycleLanguage,
  recentMessages,
  onSendVoiceTurn,
  onClose,
}: VoiceAgentModalProps) {
  const t = getTranslations(languageMode)

  const [phase, setPhase] = useState<VoicePhase>('idle')
  const [handsFree, setHandsFree] = useState(true)
  const [micGated, setMicGated] = useState(false)
  const [voiceId, setVoiceId] = useState<string>(() =>
    defaultVoiceForLanguage(languageMode)
  )
  const [muted, setMuted] = useState(false)
  const [liveTranscript, setLiveTranscript] = useState('')
  const [spokenReply, setSpokenReply] = useState('')
  const [lastRawReply, setLastRawReply] = useState('')
  const [errorNote, setErrorNote] = useState('')
  const [fallbackText, setFallbackText] = useState('')
  const [micLevel, setMicLevel] = useState(0)
  const [elapsedSec, setElapsedSec] = useState(0)
  const [bargeArmed, setBargeArmed] = useState(false)

  const openRef = useRef(open)
  openRef.current = open
  const phaseRef = useRef<VoicePhase>('idle')
  const handsFreeRef = useRef(handsFree)
  handsFreeRef.current = handsFree
  const micGatedRef = useRef(micGated)
  micGatedRef.current = micGated
  const mutedRef = useRef(muted)
  mutedRef.current = muted
  const languageModeRef = useRef<LanguageMode>(languageMode)
  languageModeRef.current = languageMode
  const voiceIdRef = useRef(voiceId)
  voiceIdRef.current = voiceId
  const prevLangRef = useRef<LanguageMode>(languageMode)
  const listenSeqRef = useRef(0)
  const nativeTransientRetryRef = useRef(0)

  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const onSendVoiceTurnRef = useRef(onSendVoiceTurn)
  onSendVoiceTurnRef.current = onSendVoiceTurn

  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recRef = useRef<SpeechRecLike | null>(null)
  const nativeListenerRef = useRef<((e: Event) => void) | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const transcriptRef = useRef('')
  const proxySttUnavailableRef = useRef(false)
  const finalizingTurnRef = useRef(false)

  const audioElRef = useRef<HTMLAudioElement | null>(null)
  const audioUrlRef = useRef<string | null>(null)
  const ttsAbortRef = useRef<AbortController | null>(null)
  const ttsCancelRef = useRef<(() => void) | null>(null)
  const ttsUserStoppedRef = useRef(false)
  const ttsWatchdogRef = useRef<number | null>(null)
  const echoCooldownTimerRef = useRef<number | null>(null)
  const bargeStreamRef = useRef<MediaStream | null>(null)
  const bargeCtxRef = useRef<AudioContext | null>(null)
  const bargeIntervalRef = useRef<number | null>(null)
  const srSilenceTimerRef = useRef<number | null>(null)
  const srRestartTimerRef = useRef<number | null>(null)

  // Single AudioContext reused across turns for the lifetime of the open modal
  const analyserCtxRef = useRef<AudioContext | null>(null)
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const analyserNodeRef = useRef<AnalyserNode | null>(null)
  const vadIntervalRef = useRef<number | null>(null)
  const timerRef = useRef<number | null>(null)

  function setPhaseSafe(next: VoicePhase) {
    phaseRef.current = next
    setPhase(next)
  }

  function setMicGatedSafe(next: boolean) {
    micGatedRef.current = next
    setMicGated(next)
  }

  function clearEchoCooldownTimer() {
    if (echoCooldownTimerRef.current !== null) {
      window.clearTimeout(echoCooldownTimerRef.current)
      echoCooldownTimerRef.current = null
    }
  }

  function clearTtsWatchdog() {
    if (ttsWatchdogRef.current !== null) {
      window.clearTimeout(ttsWatchdogRef.current)
      ttsWatchdogRef.current = null
    }
  }

  function clearSrTimers() {
    if (srSilenceTimerRef.current !== null) {
      window.clearTimeout(srSilenceTimerRef.current)
      srSilenceTimerRef.current = null
    }
    if (srRestartTimerRef.current !== null) {
      window.clearTimeout(srRestartTimerRef.current)
      srRestartTimerRef.current = null
    }
  }

  function ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null
    if (!audioElRef.current) {
      audioElRef.current = new Audio()
      audioElRef.current.preload = 'auto'
    }
    return audioElRef.current
  }

  async function ensureAudioContext(): Promise<AudioContext | null> {
    if (typeof window === 'undefined') return null
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!Ctx) return null
    if (!analyserCtxRef.current || analyserCtxRef.current.state === 'closed') {
      analyserCtxRef.current = new Ctx()
    }
    if (analyserCtxRef.current.state === 'suspended') {
      await analyserCtxRef.current.resume().catch(() => {})
    }
    return analyserCtxRef.current
  }

  function closeAudioContext() {
    if (analyserCtxRef.current) {
      analyserCtxRef.current.close().catch(() => {})
      analyserCtxRef.current = null
    }
  }

  function unlockAudioOutput() {
    const audio = ensureAudioElement()
    if (!audio) return
    try {
      audio.src = SILENT_WAV_DATA_URI
      audio.muted = true
      const p = audio.play()
      if (p) {
        p.then(() => {
          audio.pause()
          audio.muted = false
        }).catch(() => {
          audio.muted = false
        })
      }
    } catch {
      // ignore
    }
  }

  function stopVadAndMeter() {
    if (vadIntervalRef.current !== null) {
      window.clearInterval(vadIntervalRef.current)
      vadIntervalRef.current = null
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    try {
      sourceNodeRef.current?.disconnect()
    } catch {
      // ignore
    }
    sourceNodeRef.current = null
    try {
      analyserNodeRef.current?.disconnect()
    } catch {
      // ignore
    }
    analyserNodeRef.current = null
    setMicLevel(0)
    setElapsedSec(0)
  }

  function detachNativeSpeech() {
    if (nativeListenerRef.current && typeof window !== 'undefined') {
      window.removeEventListener('vakeel:native-stt', nativeListenerRef.current)
      nativeListenerRef.current = null
    }
    try {
      const bridge = getNativeSpeechBridge()
      if (bridge?.cancel) bridge.cancel()
      else bridge?.stop()
    } catch {
      // ignore
    }
  }

  function stopBargeInMonitor() {
    if (bargeIntervalRef.current !== null) {
      window.clearInterval(bargeIntervalRef.current)
      bargeIntervalRef.current = null
    }
    if (bargeStreamRef.current) {
      bargeStreamRef.current.getTracks().forEach((track) => {
        track.enabled = false
        track.stop()
      })
      bargeStreamRef.current = null
    }
    if (bargeCtxRef.current) {
      bargeCtxRef.current.close().catch(() => {})
      bargeCtxRef.current = null
    }
    setBargeArmed(false)
  }

  /**
   * Listen for the user's voice during playback. Echo cancellation keeps the
   * spoken reply out of the signal; a sustained loud level means barge-in.
   */
  async function startBargeInMonitor() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return
    if (!handsFreeRef.current || mutedRef.current) return
    if (!navigator.mediaDevices?.getUserMedia) return
    if (bargeStreamRef.current) return
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!Ctx) return
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      })
      if (
        !openRef.current ||
        phaseRef.current !== 'speaking' ||
        mutedRef.current ||
        !handsFreeRef.current
      ) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      const ctx = new Ctx()
      await ctx.resume().catch(() => {})
      const src = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 512
      src.connect(analyser)
      bargeStreamRef.current = stream
      bargeCtxRef.current = ctx
      setBargeArmed(true)

      const bins = new Uint8Array(analyser.fftSize)
      const startedAt = performance.now()
      let floor = 0.02
      let loudSince: number | null = null

      bargeIntervalRef.current = window.setInterval(() => {
        if (!openRef.current || phaseRef.current !== 'speaking' || mutedRef.current) {
          return
        }
        analyser.getByteTimeDomainData(bins)
        let sumSq = 0
        for (let i = 0; i < bins.length; i++) {
          const norm = (bins[i] - 128) / 128
          sumSq += norm * norm
        }
        const rms = Math.sqrt(sumSq / bins.length)
        const now = performance.now()
        if (now - startedAt < BARGE_IN_CALIBRATION_MS) {
          // Learn the playback/room floor, but never let it climb too high.
          floor = Math.min(0.05, Math.max(floor, rms))
          return
        }
        const threshold = Math.max(BARGE_IN_RMS, floor * 2.2)
        if (rms >= threshold) {
          loudSince = loudSince ?? now
          if (now - loudSince >= BARGE_IN_HOLD_MS) triggerBargeIn()
        } else {
          loudSince = null
        }
      }, BARGE_IN_INTERVAL_MS)
    } catch {
      stopBargeInMonitor()
    }
  }

  /** Stop the spoken reply and start listening immediately. */
  function triggerBargeIn() {
    if (!openRef.current) return
    stopBargeInMonitor()
    ttsUserStoppedRef.current = true
    stopAudioPlayback()
    clearEchoCooldownTimer()
    setMicGatedSafe(false)
    setLiveTranscript('')
    setErrorNote('')
    setPhaseSafe('idle')
    void startListening()
  }

  function stopAudioPlayback() {
    stopBargeInMonitor()
    clearTtsWatchdog()
    clearEchoCooldownTimer()
    if (ttsAbortRef.current) {
      ttsUserStoppedRef.current = true
      ttsAbortRef.current.abort()
    }
    ttsAbortRef.current = null
    if (ttsCancelRef.current) {
      try {
        ttsCancelRef.current()
      } catch {
        // ignore
      }
      ttsCancelRef.current = null
    }
    const audio = audioElRef.current
    if (audio) {
      audio.onended = null
      audio.onerror = null
      audio.pause()
      audio.removeAttribute('src')
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current)
      audioUrlRef.current = null
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // ignore
      }
    }
  }

  function stopCaptureHandles() {
    listenSeqRef.current += 1
    stopVadAndMeter()
    clearSrTimers()
    detachNativeSpeech()

    if (recRef.current) {
      recRef.current.onresult = null
      recRef.current.onerror = null
      recRef.current.onend = null
      try {
        if (recRef.current.abort) recRef.current.abort()
        else recRef.current.stop()
      } catch {
        // ignore
      }
      recRef.current = null
    }

    if (recorderRef.current) {
      recorderRef.current.ondataavailable = null
      recorderRef.current.onstop = null
      if (recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop()
        } catch {
          // ignore
        }
      }
      recorderRef.current = null
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.enabled = false
        track.stop()
      })
      streamRef.current = null
    }
  }

  useEffect(() => {
    const nextVoice = defaultVoiceForLanguage(languageMode)
    voiceIdRef.current = nextVoice
    setVoiceId(nextVoice)
    const prevLang = prevLangRef.current
    prevLangRef.current = languageMode
    if (
      prevLang !== languageMode &&
      openRef.current &&
      phaseRef.current === 'listening' &&
      !finalizingTurnRef.current &&
      !micGatedRef.current
    ) {
      void startListening()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [languageMode])

  useEffect(() => {
    if (!open) {
      finalizingTurnRef.current = false
      stopAudioPlayback()
      stopCaptureHandles()
      closeAudioContext()
      setMicGatedSafe(false)
      setPhaseSafe('idle')
      setLiveTranscript('')
      setSpokenReply('')
      setLastRawReply('')
      setErrorNote('')
      return
    }

    unlockAudioOutput()
    void ensureAudioContext()
    if (handsFreeRef.current && !mutedRef.current) {
      void startListening()
    }

    return () => {
      finalizingTurnRef.current = false
      stopAudioPlayback()
      stopCaptureHandles()
      closeAudioContext()
      setMicGatedSafe(false)
    }
    // Intentionally scoped to modal open lifecycle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  function startRecorderOnStream(stream: MediaStream) {
    chunksRef.current = []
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
  }

  function resetIdleRecorderBuffer() {
    const stream = streamRef.current
    const rec = recorderRef.current
    if (!stream || !rec || phaseRef.current !== 'listening' || finalizingTurnRef.current) {
      return
    }
    rec.ondataavailable = null
    rec.onstop = null
    if (rec.state !== 'inactive') {
      try {
        rec.stop()
      } catch {
        // ignore
      }
    }
    try {
      startRecorderOnStream(stream)
    } catch {
      chunksRef.current = []
    }
  }

  function startVadAndMeter(stream: MediaStream) {
    stopVadAndMeter()
    setElapsedSec(0)
    timerRef.current = window.setInterval(() => {
      setElapsedSec((s) => s + 1)
    }, 1000)

    void ensureAudioContext().then((ctx) => {
      if (!ctx || !openRef.current || phaseRef.current !== 'listening' || micGatedRef.current) {
        return
      }
      try {
        const src = ctx.createMediaStreamSource(stream)
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 512
        src.connect(analyser)
        sourceNodeRef.current = src
        analyserNodeRef.current = analyser

        const bins = new Uint8Array(analyser.fftSize)
        const listenStartedAt = performance.now()
        let lastResetAt = listenStartedAt
        let calibrated = false
        let calSum = 0
        let calCount = 0
        let ambientFloor = 0.02
        let speechThreshold = 0.044
        let silenceThreshold = 0.027

        let speechActive = false
        let speechCandidateStart: number | null = null
        let speechStartedAt = 0
        let silenceStartedAt: number | null = null

        vadIntervalRef.current = window.setInterval(() => {
          if (
            !openRef.current ||
            phaseRef.current !== 'listening' ||
            micGatedRef.current ||
            finalizingTurnRef.current
          ) {
            return
          }

          analyser.getByteTimeDomainData(bins)
          let sumSq = 0
          for (let i = 0; i < bins.length; i++) {
            const norm = (bins[i] - 128) / 128
            sumSq += norm * norm
          }
          const rms = Math.sqrt(sumSq / bins.length)
          setMicLevel(Math.min(1, rms * 5.2))

          const now = performance.now()

          if (!calibrated) {
            calSum += rms
            calCount += 1
            if (now - listenStartedAt >= CALIBRATION_MS) {
              const avgRms = calCount > 0 ? calSum / calCount : 0.02
              ambientFloor = Math.min(0.055, Math.max(0.015, avgRms))
              speechThreshold = Math.max(0.035, ambientFloor * 2.2)
              silenceThreshold = Math.max(0.02, ambientFloor * 1.35)
              calibrated = true
            }
            return
          }

          if (!handsFreeRef.current) {
            return
          }

          if (!speechActive) {
            if (rms >= speechThreshold) {
              if (speechCandidateStart === null) {
                speechCandidateStart = now
              }
              if (now - speechCandidateStart >= SPEECH_MIN_HOLD_MS) {
                speechActive = true
                speechStartedAt = speechCandidateStart
                silenceStartedAt = null
              }
            } else {
              speechCandidateStart = null
              if (now - lastResetAt >= IDLE_BUFFER_RESET_MS) {
                lastResetAt = now
                resetIdleRecorderBuffer()
              }
            }
            return
          }

          // Active speech in progress
          if (now - speechStartedAt >= MAX_UTTERANCE_MS) {
            void finishListening()
            return
          }

          if (rms < silenceThreshold) {
            if (silenceStartedAt === null) {
              silenceStartedAt = now
            } else if (now - silenceStartedAt >= SILENCE_END_MS) {
              void finishListening()
            }
          } else {
            silenceStartedAt = null
          }
        }, VAD_INTERVAL_MS)
      } catch {
        // Waveform CSS animation still runs gracefully if AudioContext node fails
      }
    })
  }

  function scheduleResumeAfterEchoCooldown() {
    clearEchoCooldownTimer()
    echoCooldownTimerRef.current = window.setTimeout(() => {
      echoCooldownTimerRef.current = null
      if (!openRef.current) return
      setMicGatedSafe(false)
      if (handsFreeRef.current && !mutedRef.current) {
        void startListening()
      } else {
        setPhaseSafe('idle')
      }
    }, ECHO_COOLDOWN_MS)
  }

  async function speakText(rawReply: string) {
    const readable = prepareTranscriptForSpeech(rawReply)
    const activeT = getTranslations(languageModeRef.current).voice

    if (!readable || !openRef.current) {
      setMicGatedSafe(false)
      setPhaseSafe('idle')
      return
    }
    if (mutedRef.current) {
      setMicGatedSafe(false)
      setPhaseSafe('idle')
      return
    }

    // Strict Playback Mic-Gating BEFORE audio.play() / speechSynthesis.speak()
    setMicGatedSafe(true)
    stopCaptureHandles()
    stopAudioPlayback()
    setPhaseSafe('speaking')
    void startBargeInMonitor()

    const ctrl = new AbortController()
    ttsUserStoppedRef.current = false
    ttsAbortRef.current = ctrl

    let settled = false
    const onPlaybackFinished = () => {
      if (settled) return
      settled = true
      clearTtsWatchdog()
      ttsCancelRef.current = null
      if (!openRef.current || ttsUserStoppedRef.current) return
      scheduleResumeAfterEchoCooldown()
    }

    const watchdogMs = Math.max(14000, readable.length * 100)
    ttsWatchdogRef.current = window.setTimeout(() => {
      if (settled) return
      try {
        ttsCancelRef.current?.()
      } catch {
        // ignore
      }
      onPlaybackFinished()
    }, watchdogMs)

    try {
      const result = await speakWithCartesia(rawReply, {
        voiceId: voiceIdRef.current,
        language: languageModeRef.current,
        signal: ctrl.signal,
        audioElement: ensureAudioElement(),
        onBlobUrl: (url) => {
          if (audioUrlRef.current && audioUrlRef.current !== url) {
            URL.revokeObjectURL(audioUrlRef.current)
          }
          audioUrlRef.current = url
        },
        onEnded: onPlaybackFinished,
        onError: (err) => {
          if (settled) return
          settled = true
          clearTtsWatchdog()
          ttsCancelRef.current = null
          if (!openRef.current || ttsUserStoppedRef.current) return
          setMicGatedSafe(false)
          setPhaseSafe('idle')
          const errName = err instanceof DOMException ? err.name : ''
          setErrorNote(
            errName === 'NotAllowedError'
              ? activeT.autoplayBlocked
              : activeT.playbackFailed
          )
        },
      })
      if (settled || ctrl.signal.aborted || !openRef.current || ttsUserStoppedRef.current) {
        result.cancel()
        return
      }
      ttsCancelRef.current = result.cancel
    } catch {
      if (settled) return
      settled = true
      clearTtsWatchdog()
      if (!openRef.current || ttsUserStoppedRef.current) return
      setMicGatedSafe(false)
      setPhaseSafe('idle')
      setErrorNote(activeT.playbackFailed)
    }
  }

  async function processTurn(text: string) {
    const activeT = getTranslations(languageModeRef.current).voice
    const clean = text.trim()
    if (!clean) {
      finalizingTurnRef.current = false
      if (handsFreeRef.current && openRef.current && !mutedRef.current && !micGatedRef.current) {
        void startListening()
        return
      }
      setPhaseSafe('idle')
      setErrorNote(activeT.noSpeechCaptured)
      return
    }

    setErrorNote('')
    setLiveTranscript(clean)
    setPhaseSafe('thinking')

    try {
      const res = await onSendVoiceTurnRef.current(clean)
      finalizingTurnRef.current = false
      if (!openRef.current) return
      if (res.aborted || !res.reply.trim()) {
        if (handsFreeRef.current && !mutedRef.current) {
          void startListening()
        } else {
          setPhaseSafe('idle')
        }
        return
      }
      const readable = prepareTranscriptForSpeech(res.reply)
      setSpokenReply(readable)
      setLastRawReply(res.reply)
      await speakText(res.reply)
    } catch {
      finalizingTurnRef.current = false
      if (!openRef.current) return
      setMicGatedSafe(false)
      setPhaseSafe('idle')
      setErrorNote(activeT.unableToReach)
    }
  }

  function startSpeechRecognitionPath(): boolean {
    const activeT = getTranslations(languageModeRef.current).voice
    const Rec = getSpeechRecognitionCtor()
    if (!Rec) {
      setErrorNote(
        typeof window !== 'undefined' && !window.isSecureContext
          ? 'Microphone requires HTTPS or http://localhost. Open on localhost or type below.'
          : 'Your browser does not support speech input here. Type below to talk with Wakil.'
      )
      setPhaseSafe('idle')
      return false
    }

    try {
      const rec = new Rec()
      rec.lang = getSpeechLangCode(languageModeRef.current)
      rec.interimResults = true
      rec.continuous = false

      rec.onresult = (evt) => {
        if (
          !openRef.current ||
          phaseRef.current !== 'listening' ||
          micGatedRef.current ||
          finalizingTurnRef.current
        ) {
          return
        }
        let combined = ''
        let hasFinal = false
        for (let i = 0; i < evt.results.length; i++) {
          const r = evt.results[i]
          combined += r[0].transcript + ' '
          if (r.isFinal) hasFinal = true
        }
        transcriptRef.current = combined.trim()
        setLiveTranscript(transcriptRef.current)

        if (srSilenceTimerRef.current !== null) {
          window.clearTimeout(srSilenceTimerRef.current)
          srSilenceTimerRef.current = null
        }

        if (hasFinal && handsFreeRef.current && transcriptRef.current) {
          srSilenceTimerRef.current = window.setTimeout(() => {
            srSilenceTimerRef.current = null
            if (
              openRef.current &&
              phaseRef.current === 'listening' &&
              !finalizingTurnRef.current &&
              !micGatedRef.current
            ) {
              void finishListening()
            }
          }, SILENCE_END_MS)
        }
      }

      rec.onerror = (evt) => {
        clearSrTimers()
        const code = evt?.error || ''
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          recRef.current = null
          setErrorNote(
            describeMicError(new DOMException('Permission denied', 'NotAllowedError'))
          )
          setPhaseSafe('idle')
          return
        }
        if (code === 'audio-capture') {
          recRef.current = null
          setErrorNote(
            describeMicError(new DOMException('No mic', 'NotFoundError'))
          )
          setPhaseSafe('idle')
          return
        }
        // Transient 'no-speech' / 'aborted' in hands-free mode is handled via onend
        if (!handsFreeRef.current) {
          setErrorNote(activeT.noSpeechCaptured)
          setPhaseSafe('idle')
        }
      }

      rec.onend = () => {
        clearSrTimers()
        if (recRef.current === rec) {
          recRef.current = null
        }
        if (
          !openRef.current ||
          finalizingTurnRef.current ||
          micGatedRef.current ||
          phaseRef.current !== 'listening'
        ) {
          return
        }
        const captured = transcriptRef.current.trim()
        if (captured) {
          void finishListening()
          return
        }
        if (handsFreeRef.current && !mutedRef.current) {
          srRestartTimerRef.current = window.setTimeout(() => {
            srRestartTimerRef.current = null
            if (
              openRef.current &&
              handsFreeRef.current &&
              !mutedRef.current &&
              !micGatedRef.current &&
              phaseRef.current === 'listening' &&
              !finalizingTurnRef.current
            ) {
              startSpeechRecognitionPath()
            }
          }, 160)
        } else {
          setPhaseSafe('idle')
        }
      }

      recRef.current = rec
      setPhaseSafe('listening')
      rec.start()
      return true
    } catch (err) {
      setErrorNote(describeMicError(err))
      setPhaseSafe('idle')
      return false
    }
  }

  function startNativeSpeechPath(bridge: VakeelNativeSpeechBridge): boolean {
    const activeT = getTranslations(languageModeRef.current).voice
    detachNativeSpeech()

    const onNativeEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<NativeSpeechDetail>).detail
      if (!detail || !openRef.current || micGatedRef.current) return

      if (detail.type === 'partial') {
        nativeTransientRetryRef.current = 0
        const text = (detail.text || '').trim()
        transcriptRef.current = text
        setLiveTranscript(text)
        return
      }

      if (detail.type === 'final') {
        nativeTransientRetryRef.current = 0
        const text = (detail.text || transcriptRef.current || '').trim()
        transcriptRef.current = text
        setLiveTranscript(text)
        if (
          !finalizingTurnRef.current &&
          phaseRef.current === 'listening' &&
          text
        ) {
          finalizingTurnRef.current = true
          phaseRef.current = 'thinking'
          setPhase('thinking')
          detachNativeSpeech()
          void processTurn(text)
        }
        return
      }

      if (detail.type === 'end') {
        if (
          !finalizingTurnRef.current &&
          phaseRef.current === 'listening' &&
          openRef.current &&
          !micGatedRef.current
        ) {
          const text = transcriptRef.current.trim()
          if (text) {
            finalizingTurnRef.current = true
            phaseRef.current = 'thinking'
            setPhase('thinking')
            detachNativeSpeech()
            void processTurn(text)
          } else if (handsFreeRef.current && !mutedRef.current) {
            try {
              bridge.start(getSpeechLangCode(languageModeRef.current))
            } catch {
              setPhaseSafe('idle')
            }
          } else {
            setPhaseSafe('idle')
          }
        }
        return
      }

      if (detail.type === 'error') {
        const errText = (detail.text || '').trim()
        const isTransient = TRANSIENT_NATIVE_SPEECH_ERRORS.has(errText)
        if (
          isTransient &&
          handsFreeRef.current &&
          openRef.current &&
          !mutedRef.current &&
          !micGatedRef.current &&
          phaseRef.current === 'listening' &&
          nativeTransientRetryRef.current < MAX_NATIVE_TRANSIENT_RETRIES
        ) {
          nativeTransientRetryRef.current += 1
          clearSrTimers()
          srRestartTimerRef.current = window.setTimeout(() => {
            srRestartTimerRef.current = null
            if (
              openRef.current &&
              handsFreeRef.current &&
              !mutedRef.current &&
              !micGatedRef.current &&
              phaseRef.current === 'listening'
            ) {
              try {
                bridge.start(getSpeechLangCode(languageModeRef.current))
              } catch {
                detachNativeSpeech()
                setErrorNote(activeT.noSpeechCaptured)
                setPhaseSafe('idle')
              }
            }
          }, 250)
        } else {
          clearSrTimers()
          detachNativeSpeech()
          setErrorNote(
            !isTransient && errText ? errText : activeT.noSpeechCaptured
          )
          setPhaseSafe('idle')
        }
      }
    }

    nativeListenerRef.current = onNativeEvent
    window.addEventListener('vakeel:native-stt', onNativeEvent)
    try {
      setPhaseSafe('listening')
      bridge.start(getSpeechLangCode(languageModeRef.current))
      return true
    } catch {
      detachNativeSpeech()
      setPhaseSafe('idle')
      return false
    }
  }

  async function startListening() {
    unlockAudioOutput()
    clearEchoCooldownTimer()
    stopAudioPlayback()
    stopCaptureHandles()
    const seq = ++listenSeqRef.current
    nativeTransientRetryRef.current = 0

    finalizingTurnRef.current = false
    setMicGatedSafe(false)
    setErrorNote('')
    setLiveTranscript('')
    transcriptRef.current = ''
    chunksRef.current = []

    // Path A: Android APK Native Speech Bridge (non-contending)
    const nativeBridge = getNativeSpeechBridge()
    if (nativeBridge) {
      startNativeSpeechPath(nativeBridge)
      return
    }

    // Path B: Web Proxy (MediaRecorder + VAD + /api/cartesia/stt)
    const hasMedia =
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined'

    if (hasMedia && !proxySttUnavailableRef.current) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1,
          },
        })
        if (
          seq !== listenSeqRef.current ||
          !openRef.current ||
          micGatedRef.current
        ) {
          stream.getTracks().forEach((track) => {
            track.enabled = false
            track.stop()
          })
          return
        }
        streamRef.current = stream
        startRecorderOnStream(stream)
        setPhaseSafe('listening')
        startVadAndMeter(stream)
        return
      } catch (err) {
        if (seq !== listenSeqRef.current || !openRef.current) return
        // Fall through cleanly to Path C only if not an explicit permission denial
        const errName = err instanceof DOMException ? err.name : ''
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          setErrorNote(describeMicError(err))
          setPhaseSafe('idle')
          return
        }
      }
    }

    if (seq !== listenSeqRef.current || !openRef.current || micGatedRef.current) {
      return
    }
    // Path C: Browser Web Speech API (SpeechRecognition / webkitSpeechRecognition)
    startSpeechRecognitionPath()
  }

  async function finishListening() {
    // Atomic guard + synchronous phase transition BEFORE stopping MediaRecorder
    if (finalizingTurnRef.current || phaseRef.current !== 'listening') return
    finalizingTurnRef.current = true
    phaseRef.current = 'thinking'
    setPhase('thinking')

    const activeT = getTranslations(languageModeRef.current).voice
    unlockAudioOutput()
    stopVadAndMeter()
    clearSrTimers()
    detachNativeSpeech()

    if (recRef.current) {
      recRef.current.onresult = null
      recRef.current.onerror = null
      recRef.current.onend = null
      try {
        recRef.current.stop()
      } catch {
        // ignore
      }
      recRef.current = null
    }

    const recorder = recorderRef.current
    let audioBlob: Blob | null = null
    if (recorder && recorder.state !== 'inactive') {
      audioBlob = await new Promise<Blob>((resolve) => {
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
        window.setTimeout(done, 220)
      })
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.enabled = false
        track.stop()
      })
      streamRef.current = null
    }
    recorderRef.current = null

    if (audioBlob && audioBlob.size >= 400) {
      try {
        const spoken = await transcribeWithCartesia(
          audioBlob,
          languageModeRef.current
        )
        if (!openRef.current) {
          finalizingTurnRef.current = false
          return
        }
        if (!spoken) {
          finalizingTurnRef.current = false
          if (handsFreeRef.current && !mutedRef.current) {
            void startListening()
            return
          }
          setPhaseSafe('idle')
          setErrorNote(activeT.noSpeechCaptured)
          return
        }
        await processTurn(spoken)
        return
      } catch (err) {
        if (!openRef.current) {
          finalizingTurnRef.current = false
          return
        }
        if (isProxyUnavailableError(err)) {
          proxySttUnavailableRef.current = true
          finalizingTurnRef.current = false
          // Tracks are already stopped above; transition cleanly to Path C
          if (getSpeechRecognitionCtor()) {
            startSpeechRecognitionPath()
            return
          }
        }
        finalizingTurnRef.current = false
        setPhaseSafe('idle')
        setErrorNote(activeT.unableToReach)
        return
      }
    }

    await processTurn(transcriptRef.current.trim())
  }

  function handlePrimaryAction() {
    unlockAudioOutput()
    if (phaseRef.current === 'idle') {
      void startListening()
    } else if (phaseRef.current === 'listening') {
      void finishListening()
    } else if (phaseRef.current === 'speaking') {
      // Manual barge-in: stop TTS, clear cooldown, un-gate mic, and listen.
      triggerBargeIn()
    }
  }

  function handleToggleHandsFree() {
    const next = !handsFreeRef.current
    handsFreeRef.current = next
    setHandsFree(next)
    if (next && openRef.current && phaseRef.current === 'idle' && !mutedRef.current && !micGatedRef.current) {
      unlockAudioOutput()
      void startListening()
    }
  }

  function submitTypedVoice(e: React.FormEvent) {
    e.preventDefault()
    if (!fallbackText.trim() || phaseRef.current === 'thinking') return
    unlockAudioOutput()
    clearEchoCooldownTimer()
    stopCaptureHandles()
    stopAudioPlayback()
    setMicGatedSafe(false)
    finalizingTurnRef.current = true
    const q = fallbackText.trim()
    setFallbackText('')
    void processTurn(q)
  }

  const lastTwo = recentMessages.slice(-2)
  const barFactors = [0.55, 0.85, 1, 0.8, 0.5]
  const userPrefix = languageMode === 'Tamil' ? 'நீங்கள்: ' : 'You: '
  const assistantPrefix = languageMode === 'Tamil' ? 'வக்கீல்: ' : 'Wakil: '

  return (
    <BaseDialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onCloseRef.current()
        }
      }}
    >
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="base-dialog-backdrop" style={{ zIndex: 78 }} />
        <BaseDialog.Popup
          className="base-voice-popup"
          aria-label={t.voice.dialogAria}
          data-testid="voice-agent-modal"
          data-voice-phase={phase}
          data-hands-free={String(handsFree)}
          data-mic-gated={String(micGated)}
          data-voice-lang={languageMode}
        >
          {/* Subtle bottom atmospheric mist during active voice turns */}
          <div
            aria-hidden="true"
            style={{
              pointerEvents: 'none',
              position: 'absolute',
              inset: 0,
              background:
                phase === 'listening'
                  ? 'radial-gradient(75% 40% at 50% 100%, rgba(215, 243, 106, 0.14) 0%, transparent 72%)'
                  : phase === 'speaking'
                  ? 'radial-gradient(75% 42% at 50% 100%, rgba(244, 241, 232, 0.1) 0%, transparent 72%)'
                  : 'none',
              transition: 'opacity 300ms ease',
            }}
          />

          {/* Top Bar */}
          <div
            style={{
              position: 'relative',
              zIndex: 1,
              maxWidth: 720,
              width: '100%',
              margin: '0 auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontStyle: 'italic',
                  fontSize: 18,
                  color: 'var(--lime)',
                }}
              >
                {t.voice.brandTitle}
              </span>
              <span
                style={{
                  fontSize: 12,
                  color: 'var(--muted-dim)',
                  maxWidth: 180,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {title}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="pressable"
                data-testid="voice-handsfree-toggle"
                aria-pressed={handsFree}
                onClick={handleToggleHandsFree}
                style={{
                  minHeight: 40,
                  borderRadius: 999,
                  border: handsFree
                    ? '1px solid var(--line-lime)'
                    : '1px solid var(--line)',
                  background: handsFree
                    ? 'rgba(215, 243, 106, 0.12)'
                    : 'var(--surface-card)',
                  color: handsFree ? 'var(--lime)' : 'var(--muted)',
                  padding: '0 12px',
                  fontSize: 11.5,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  cursor: 'pointer',
                }}
              >
                <Radio size={12} aria-hidden="true" />
                <span>{handsFree ? t.voice.handsFreeOn : t.voice.handsFreeOff}</span>
              </button>

              <select
                aria-label={t.voice.chooseVoiceAria}
                value={voiceId}
                onChange={(e) => {
                  const nextVoice = e.target.value
                  voiceIdRef.current = nextVoice
                  setVoiceId(nextVoice)
                }}
                style={{
                  minHeight: 40,
                  borderRadius: 999,
                  border: '1px solid var(--line)',
                  background: 'var(--surface-card)',
                  color: 'var(--ink)',
                  padding: '0 12px',
                  fontSize: 12,
                }}
              >
                {ASTRA_VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} · {v.tag}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="pressable"
                data-testid="voice-language-toggle"
                onClick={onCycleLanguage}
                style={{
                  minHeight: 40,
                  borderRadius: 999,
                  border:
                    languageMode === 'Tamil'
                      ? '1px solid var(--line-lime)'
                      : '1px solid var(--line)',
                  background: 'var(--surface-card)',
                  color: languageMode === 'Tamil' ? 'var(--lime)' : 'var(--muted)',
                  padding: '0 14px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {t.voice.langBtnLabel}
              </button>
            </div>
          </div>

          {/* Center Minimalist Waveform & Live Context */}
          <div
            style={{
              position: 'relative',
              zIndex: 1,
              maxWidth: 580,
              width: '100%',
              margin: '0 auto',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 24,
            }}
          >
            {/* 5-bar waveform (live reactive scaleY while listening) */}
            <div
              className={`voice-wave ${
                phase === 'listening' && micLevel > 0.04 ? '' : `voice-wave--${phase}`
              }`}
              aria-hidden="true"
            >
              {barFactors.map((factor, i) => (
                <span
                  key={i}
                  className="voice-bar"
                  style={
                    phase === 'listening' && micLevel > 0.04
                      ? {
                          animation: 'none',
                          opacity: 0.95,
                          transform: `scaleY(${Math.min(
                            1,
                            Math.max(0.24, micLevel * factor)
                          ).toFixed(2)})`,
                          transition: 'transform 70ms ease-out',
                        }
                      : undefined
                  }
                />
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: 'clamp(28px, 4vw, 36px)',
                  lineHeight: 1.15,
                  color: 'var(--ink)',
                }}
              >
                {phase === 'idle' && t.voice.statusIdle}
                {phase === 'listening' &&
                  (handsFree
                    ? `${t.voice.statusListening}${elapsedSec > 0 ? ` (${elapsedSec}s)` : ''}`
                    : `${t.voice.statusListeningManual}${elapsedSec > 0 ? ` (${elapsedSec}s)` : ''}`)}
                {phase === 'thinking' && t.voice.statusThinking}
                {phase === 'speaking' && t.voice.statusSpeaking}
              </div>

              {micGated && (
                <span
                  className="chip chip-lime"
                  style={{ fontSize: 10.5 }}
                >
                  {phase === 'speaking' && bargeArmed
                    ? t.voice.bargeInArmed
                    : t.voice.micGatedBadge}
                </span>
              )}

              {liveTranscript && (
                <p
                  style={{
                    margin: 0,
                    fontSize: 13.5,
                    color: 'var(--muted)',
                    lineHeight: 1.5,
                  }}
                >
                  “{liveTranscript}”
                </p>
              )}

              {spokenReply && phase !== 'listening' && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                  <p
                    style={{
                      margin: '4px 0 0',
                      fontSize: 14,
                      lineHeight: 1.6,
                      color: 'var(--ink)',
                      maxHeight: 165,
                      overflowY: 'auto',
                    }}
                  >
                    {spokenReply}
                  </p>
                  {phase === 'idle' && lastRawReply && !muted && (
                    <button
                      type="button"
                      className="pressable"
                      onClick={() => {
                        unlockAudioOutput()
                        void speakText(lastRawReply)
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        minHeight: 44,
                        padding: '8px 14px',
                        borderRadius: 999,
                        border: '1px solid var(--line)',
                        background: 'rgba(244,241,232,0.05)',
                        color: 'var(--muted)',
                        fontSize: 11.5,
                        cursor: 'pointer',
                      }}
                    >
                      <Volume2 size={12} />
                      <span>{t.voice.listenAgain}</span>
                    </button>
                  )}
                </div>
              )}

              {errorNote && (
                <p style={{ margin: 0, fontSize: 12.5, color: 'var(--coral)' }}>
                  {errorNote}
                </p>
              )}
            </div>

            {/* Recent shared thread memory preview */}
            {lastTwo.length > 0 && !spokenReply && !liveTranscript && (
              <div
                style={{
                  width: '100%',
                  borderTop: '1px solid var(--line-subtle)',
                  paddingTop: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  textAlign: 'left',
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10,
                    letterSpacing: '0.08em',
                    color: 'var(--muted-dim)',
                    textTransform: 'uppercase',
                  }}
                >
                  {t.voice.recentContext}
                </span>
                {lastTwo.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      fontSize: 12,
                      color: m.role === 'user' ? 'var(--ink)' : 'var(--muted)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    <strong style={{ fontWeight: 600 }}>
                      {m.role === 'user' ? userPrefix : assistantPrefix}
                    </strong>
                    {prepareTranscriptForSpeech(m.content)}
                  </div>
                ))}
              </div>
            )}

            {/* Quick text input inside Voice Agent (helpful if mic is unavailable or quiet) */}
            <form
              onSubmit={submitTypedVoice}
              style={{
                width: '100%',
                maxWidth: 420,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '4px 5px 4px 14px',
                borderRadius: 999,
                background: 'var(--surface-card)',
                border: '1px solid var(--line-subtle)',
              }}
            >
              <input
                value={fallbackText}
                onChange={(e) => setFallbackText(e.target.value)}
                placeholder={t.voice.typedPlaceholder}
                aria-label={t.voice.typedPlaceholder}
                style={{
                  flex: 1,
                  minWidth: 0,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: 'var(--ink)',
                  fontSize: 12.5,
                }}
              />
              <button
                type="submit"
                disabled={!fallbackText.trim() || phase === 'thinking'}
                aria-label={t.voice.typedSendAria}
                className="pressable"
                style={{
                  width: 44,
                  height: 44,
                  minWidth: 44,
                  minHeight: 44,
                  flexShrink: 0,
                  borderRadius: '50%',
                  border: 'none',
                  background: fallbackText.trim() ? 'var(--lime)' : 'rgba(244,241,232,0.08)',
                  color: fallbackText.trim() ? 'var(--lime-ink)' : 'var(--muted-dim)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: fallbackText.trim() ? 'pointer' : 'default',
                }}
              >
                <ArrowUp size={14} />
              </button>
            </form>
          </div>

          {/* Bottom 3-button Voice Control Dock */}
          <div
            style={{
              position: 'relative',
              zIndex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 20,
            }}
          >
            <button
              type="button"
              className="pressable"
              aria-label={muted ? t.voice.unmuteAria : t.voice.muteAria}
              onClick={() => {
                const nextMuted = !mutedRef.current
                mutedRef.current = nextMuted
                setMuted(nextMuted)
                if (nextMuted) {
                  stopAudioPlayback()
                  setMicGatedSafe(false)
                  if (phaseRef.current === 'speaking') setPhaseSafe('idle')
                } else {
                  unlockAudioOutput()
                  if (
                    openRef.current &&
                    handsFreeRef.current &&
                    phaseRef.current === 'idle' &&
                    !micGatedRef.current
                  ) {
                    void startListening()
                  }
                }
              }}
              style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                border: '1px solid var(--line)',
                background: 'var(--surface-hover)',
                color: muted ? 'var(--coral)' : 'var(--ink)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>

            <button
              type="button"
              className="pressable"
              onClick={handlePrimaryAction}
              disabled={phase === 'thinking'}
              aria-label={
                phase === 'listening'
                  ? t.voice.sendNow
                  : phase === 'speaking'
                  ? t.voice.stopSpeaking
                  : t.voice.tapToTalk
              }
              title={
                phase === 'listening'
                  ? t.voice.sendNow
                  : phase === 'speaking'
                  ? t.voice.stopSpeaking
                  : t.voice.tapToTalk
              }
              style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                border:
                  phase === 'listening'
                    ? '2px solid var(--coral)'
                    : 'none',
                background:
                  phase === 'listening'
                    ? 'rgba(230,167,167,0.16)'
                    : phase === 'speaking'
                    ? 'rgba(244,241,232,0.16)'
                    : 'var(--lime)',
                color:
                  phase === 'listening'
                    ? 'var(--coral)'
                    : phase === 'speaking'
                    ? 'var(--ink)'
                    : 'var(--lime-ink)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: phase === 'thinking' ? 'wait' : 'pointer',
              }}
            >
              {phase === 'listening' || phase === 'speaking' ? (
                <Square size={20} fill="currentColor" />
              ) : (
                <Mic size={24} />
              )}
            </button>

            <button
              type="button"
              className="pressable"
              onClick={() => onCloseRef.current()}
              aria-label={t.voice.closeAria}
              style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                border: 'none',
                background: 'var(--ink)',
                color: 'var(--lime-ink)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={19} />
            </button>
          </div>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  )
}
