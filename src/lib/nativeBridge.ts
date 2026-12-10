export interface VakeelNativeApiBridge {
  isConfigured?: () => boolean
  hasCartesia?: () => boolean
  requestChat?: (callId: string, payloadJson: string) => void
  requestTts?: (callId: string, payloadJson: string) => void
  requestStt?: (
    callId: string,
    base64Audio: string,
    mimeType: string,
    langCode: string
  ) => void
  cancelRequest?: (callId: string) => void
}

export interface NativeApiEventDetail {
  id: string
  type: 'chunk' | 'done' | 'tts' | 'stt' | 'error'
  payload?: string
}

let nativeCallSeq = 0

export function nextNativeCallId(prefix: string): string {
  nativeCallSeq += 1
  return `${prefix}-${Date.now()}-${nativeCallSeq}`
}

export function getNativeApiBridge(): VakeelNativeApiBridge | undefined {
  if (typeof window === 'undefined') return undefined
  return (window as unknown as { __vakeelNativeApi?: VakeelNativeApiBridge })
    .__vakeelNativeApi
}

export function subscribeNativeApiCall(
  callId: string,
  signal: AbortSignal | undefined,
  handlers: {
    onChunk?: (delta: string) => void
    onDone?: (type: 'done' | 'tts' | 'stt', payload: string) => void
    onError: (err: Error) => void
  }
): () => void {
  const bridge = getNativeApiBridge()
  let settled = false

  const cleanup = () => {
    window.removeEventListener('vakeel:native-api', onEvent)
    if (signal) {
      signal.removeEventListener('abort', onAbort)
    }
  }

  const onAbort = () => {
    if (settled) return
    settled = true
    cleanup()
    try {
      bridge?.cancelRequest?.(callId)
    } catch {
      // ignore
    }
    handlers.onError(new DOMException('Aborted', 'AbortError'))
  }

  const onEvent = (evt: Event) => {
    const detail = (evt as CustomEvent<NativeApiEventDetail>).detail
    if (!detail || detail.id !== callId || settled) return
    if (detail.type === 'chunk') {
      handlers.onChunk?.(detail.payload || '')
      return
    }
    if (detail.type === 'error') {
      settled = true
      cleanup()
      handlers.onError(new Error(detail.payload || 'Native API error'))
      return
    }
    if (detail.type === 'done' || detail.type === 'tts' || detail.type === 'stt') {
      settled = true
      cleanup()
      handlers.onDone?.(detail.type, detail.payload || '')
    }
  }

  window.addEventListener('vakeel:native-api', onEvent)
  if (signal) {
    if (signal.aborted) {
      onAbort()
      return cleanup
    }
    signal.addEventListener('abort', onAbort, { once: true })
  }

  return cleanup
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer()
  const bytes = new Uint8Array(buf)
  const chunkSize = 0x8000
  let binary = ''
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return btoa(binary)
}
