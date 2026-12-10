import { withRequestTimeout } from './chatApi'
import { getCartesiaLangCode, getSpeechLangCode, LanguageMode } from './i18n'
import {
  base64ToUint8Array,
  blobToBase64,
  getNativeApiBridge,
  nextNativeCallId,
  subscribeNativeApiCall,
} from './nativeBridge'

// sonic-3.6 is Cartesia's fastest current model; sonic-3 is the safe fallback
// for keys that don't have access to the newest snapshot yet.
const TTS_MODELS = ['sonic-3.6', 'sonic-3']
let ttsModelIndex = 0

export interface CartesiaVoiceOption {
  id: string
  name: string
  tag: string
  language: 'en' | 'ta'
}

export const ASTRA_VOICES: CartesiaVoiceOption[] = [
  {
    id: 'db6b0ed5-d5d3-463d-ae85-518a07d3c2b4',
    name: 'Skylar',
    tag: 'Warm · EN',
    language: 'en',
  },
  {
    id: 'b24f41fd-00a3-4cd8-992a-a0c9f13f3ef1',
    name: 'Clive',
    tag: 'Measured Counsel · EN',
    language: 'en',
  },
  {
    id: '4459a9a5-69d6-4680-b970-e13dc51845b6',
    name: 'Kavya',
    tag: 'Tamil · Warm',
    language: 'ta',
  },
  {
    id: 'cb9c954d-bcaa-43ed-82bf-aeb5e88a3cb5',
    name: 'Arjun',
    tag: 'Tamil · Calm',
    language: 'ta',
  },
]

export function defaultVoiceForLanguage(language: LanguageMode): string {
  if (language === 'Tamil') {
    return ASTRA_VOICES[2].id
  }
  return ASTRA_VOICES[0].id
}

/**
 * Clean Markdown / fenced draft blocks before passing to Cartesia TTS
 * so spoken replies sound natural instead of reading symbols aloud.
 */
export function prepareTranscriptForSpeech(raw: string): string {
  let clean = raw.replace(
    /```draft[\s\S]*?```/gi,
    'I have placed the ready-to-use draft inside your Draft Canvas. '
  )
  clean = clean.replace(/```[\s\S]*?```/g, ' ')
  clean = clean
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^[-*•]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim()

  // Keep spoken segment crisp & low-latency
  if (clean.length > 680) {
    const cut = clean.slice(0, 680)
    const lastPeriod = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('। '))
    clean = lastPeriod > 200 ? cut.slice(0, lastPeriod + 1) : `${cut}…`
  }
  return clean
}

export async function synthesizeCartesiaSpeech(
  text: string,
  options: {
    voiceId?: string
    language?: LanguageMode
    signal?: AbortSignal
  } = {}
): Promise<{ blobUrl: string; fromCartesia: boolean }> {
  const spoken = prepareTranscriptForSpeech(text)
  if (!spoken) throw new Error('Empty transcript')

  const language: LanguageMode = options.language || 'English'
  const voiceId = options.voiceId || defaultVoiceForLanguage(language)
  const modelId = TTS_MODELS[ttsModelIndex]
  const cartesiaLang = getCartesiaLangCode(language)
  // Sonic 3+ understands inline speed control; a small ratio trims playback
  // time without making the reply sound rushed.
  const transcript = `<speed ratio="1.12"/>${spoken}`
  const timed = withRequestTimeout(options.signal, 8000)
  const payload = {
    model_id: modelId,
    transcript,
    voice: {
      mode: 'id',
      id: voiceId,
    },
    language: cartesiaLang,
    output_format: {
      container: 'mp3',
      bit_rate: 128000,
      sample_rate: 44100,
    },
  }

  try {
    const nativeApi = getNativeApiBridge()
    if (nativeApi?.hasCartesia?.() && nativeApi.requestTts) {
      const callId = nextNativeCallId('tts')
      try {
        const b64 = await new Promise<string>((resolve, reject) => {
          const stopListening = subscribeNativeApiCall(callId, timed.signal, {
            onDone: (_type, data) => resolve(data),
            onError: (err) => reject(err),
          })
          try {
            nativeApi.requestTts?.(callId, JSON.stringify(payload))
          } catch (err) {
            stopListening()
            reject(err instanceof Error ? err : new Error('Native TTS invocation failed'))
          }
        })
        const bytes = base64ToUint8Array(b64)
        if (bytes.byteLength === 0) throw new Error('Empty Cartesia audio response')
        const mp3Copy = new Uint8Array(bytes.byteLength)
        mp3Copy.set(bytes)
        const blob = new Blob([mp3Copy.buffer], { type: 'audio/mpeg' })
        return {
          blobUrl: URL.createObjectURL(blob),
          fromCartesia: true,
        }
      } catch (nativeErr) {
        const msg = nativeErr instanceof Error ? nativeErr.message : String(nativeErr)
        if (
          (msg.includes('HTTP 400') || msg.includes('HTTP 404')) &&
          ttsModelIndex < TTS_MODELS.length - 1
        ) {
          ttsModelIndex += 1
          return synthesizeCartesiaSpeech(text, options)
        }
        throw nativeErr
      }
    }

    const res = await fetch('/api/cartesia/tts/bytes', {
      method: 'POST',
      signal: timed.signal,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    const contentType = res.headers.get('content-type') || ''
    if (contentType.includes('text/html')) {
      throw new Error('Cartesia TTS proxy unavailable (HTML response)')
    }

    // Older API keys may not have the newest snapshot — try the safe model once.
    if (
      !res.ok &&
      (res.status === 400 || res.status === 404) &&
      ttsModelIndex < TTS_MODELS.length - 1
    ) {
      ttsModelIndex += 1
      return synthesizeCartesiaSpeech(text, options)
    }

    if (!res.ok) {
      throw new Error(`Cartesia TTS HTTP ${res.status}`)
    }

    const blob = await res.blob()
    if (blob.size === 0) throw new Error('Empty Cartesia audio response')
    return {
      blobUrl: URL.createObjectURL(blob),
      fromCartesia: true,
    }
  } finally {
    timed.cleanup()
  }
}

/**
 * Play text using browser speechSynthesis with a deterministic watchdog timer
 * (`Math.max(12000, spoken.length * 90)` ms) so missing OS voices or stalled
 * `onend` events never deadlock hands-free voice loops.
 */
export function speakWithBrowserSynthesis(
  text: string,
  language: LanguageMode,
  callbacks: {
    onEnd?: () => void
    onError?: () => void
  } = {}
): { cancel: () => void } {
  const spoken = prepareTranscriptForSpeech(text)
  if (!spoken || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    callbacks.onError?.()
    return { cancel: () => {} }
  }

  let settled = false
  let watchdog: number | null = null

  const cleanup = () => {
    if (watchdog !== null) {
      window.clearTimeout(watchdog)
      watchdog = null
    }
  }

  const finish = (isError = false) => {
    if (settled) return
    settled = true
    cleanup()
    if (isError) callbacks.onError?.()
    else callbacks.onEnd?.()
  }

  try {
    window.speechSynthesis.cancel()
  } catch {
    // ignore
  }

  const utt = new SpeechSynthesisUtterance(spoken)
  utt.lang = getSpeechLangCode(language)
  utt.onend = () => finish(false)
  utt.onerror = () => finish(true)

  const watchdogMs = Math.max(12000, spoken.length * 90)
  watchdog = window.setTimeout(() => {
    try {
      window.speechSynthesis.cancel()
    } catch {
      // ignore
    }
    finish(false)
  }, watchdogMs)

  try {
    window.speechSynthesis.speak(utt)
  } catch {
    finish(true)
  }

  return {
    cancel: () => {
      if (settled) return
      settled = true
      cleanup()
      try {
        window.speechSynthesis.cancel()
      } catch {
        // ignore
      }
    },
  }
}

/**
 * Unified TTS helper: attempts Cartesia TTS on a provided/created HTMLAudioElement,
 * and falls back cleanly to browser speechSynthesis (with watchdog) if `/api/cartesia`
 * is unreachable or returns HTML/HTTP error (e.g., inside packaged APK).
 */
export async function speakWithCartesia(
  text: string,
  options: {
    voiceId?: string
    language?: LanguageMode
    signal?: AbortSignal
    audioElement?: HTMLAudioElement | null
    onBlobUrl?: (url: string) => void
    onEnded?: () => void
    onError?: (err: unknown) => void
  } = {}
): Promise<{ usedCartesia: boolean; cancel: () => void }> {
  const spoken = prepareTranscriptForSpeech(text)
  if (!spoken) {
    options.onEnded?.()
    return { usedCartesia: false, cancel: () => {} }
  }

  const language: LanguageMode = options.language || 'English'
  let activeSpeechCancel: (() => void) | null = null
  let cancelled = false

  try {
    const { blobUrl } = await synthesizeCartesiaSpeech(text, {
      voiceId: options.voiceId,
      language,
      signal: options.signal,
    })

    if (cancelled || options.signal?.aborted) {
      URL.revokeObjectURL(blobUrl)
      return { usedCartesia: false, cancel: () => {} }
    }

    const audio = options.audioElement || new Audio()
    options.onBlobUrl?.(blobUrl)
    audio.muted = false
    audio.src = blobUrl
    audio.onended = () => {
      URL.revokeObjectURL(blobUrl)
      options.onEnded?.()
    }
    audio.onerror = () => {
      URL.revokeObjectURL(blobUrl)
      if (!cancelled) {
        const fallback = speakWithBrowserSynthesis(spoken, language, {
          onEnd: options.onEnded,
          onError: () => options.onError?.(new Error('TTS playback failed')),
        })
        activeSpeechCancel = fallback.cancel
      }
    }
    await audio.play()
    return {
      usedCartesia: true,
      cancel: () => {
        cancelled = true
        audio.onended = null
        audio.onerror = null
        audio.pause()
        audio.removeAttribute('src')
        URL.revokeObjectURL(blobUrl)
        activeSpeechCancel?.()
      },
    }
  } catch (err) {
    if (cancelled || options.signal?.aborted) {
      return { usedCartesia: false, cancel: () => {} }
    }
    const errName = err instanceof DOMException ? err.name : ''
    if (errName === 'NotAllowedError') {
      options.onError?.(err)
      return { usedCartesia: false, cancel: () => {} }
    }
    const fallback = speakWithBrowserSynthesis(spoken, language, {
      onEnd: options.onEnded,
      onError: () => options.onError?.(err),
    })
    activeSpeechCancel = fallback.cancel
    return {
      usedCartesia: false,
      cancel: () => {
        cancelled = true
        activeSpeechCancel?.()
      },
    }
  }
}

export async function transcribeWithCartesia(
  audioBlob: Blob,
  language: LanguageMode = 'English'
): Promise<string> {
  const form = new FormData()
  const ext = audioBlob.type.includes('mp4')
    ? 'audio.mp4'
    : audioBlob.type.includes('ogg')
    ? 'audio.ogg'
    : audioBlob.type.includes('wav')
    ? 'audio.wav'
    : 'audio.webm'
  form.append('file', audioBlob, ext)
  form.append('model', 'ink-whisper')
  form.append('language', getCartesiaLangCode(language))

  const timed = withRequestTimeout(undefined, 8000)
  try {
    const nativeApi = getNativeApiBridge()
    if (nativeApi?.hasCartesia?.() && nativeApi.requestStt) {
      const callId = nextNativeCallId('stt')
      const audioB64 = await blobToBase64(audioBlob)
      const mimeType = audioBlob.type || 'audio/webm'
      const sttText = await new Promise<string>((resolve, reject) => {
        const stopListening = subscribeNativeApiCall(callId, timed.signal, {
          onDone: (_type, data) => resolve(data.trim()),
          onError: (err) => reject(err),
        })
        try {
          nativeApi.requestStt?.(callId, audioB64, mimeType, getCartesiaLangCode(language))
        } catch (err) {
          stopListening()
          reject(err instanceof Error ? err : new Error('Native STT invocation failed'))
        }
      })
      return sttText
    }

    const res = await fetch('/api/cartesia/stt', {
      method: 'POST',
      body: form,
      signal: timed.signal,
    })
    const contentType = res.headers.get('content-type') || ''
    if (!res.ok || contentType.includes('text/html')) {
      const errText = contentType.includes('text/html')
        ? 'HTML fallback returned'
        : await res.text().catch(() => '')
      throw new Error(
        `Cartesia STT HTTP ${res.status}${errText ? `: ${errText.slice(0, 120)}` : ''}`
      )
    }
    const data = await res.json()
    return (data?.text || '').trim()
  } finally {
    timed.cleanup()
  }
}
