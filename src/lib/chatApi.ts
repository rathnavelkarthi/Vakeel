import { getTranslations, LanguageMode } from './i18n'
import { classifyLegalScope, getScopeRefusalMessage } from './legalScope'
import {
  getNativeApiBridge,
  nextNativeCallId,
  subscribeNativeApiCall,
} from './nativeBridge'

export type WakilModeId = 'wakil-pro' | 'wakil-normal' | 'wakil'

export interface WakilModeOption {
  id: WakilModeId
  label: string
  badge: string
  description: string
  /** Provider model behind the tier — kept internal, never shown as an identity. */
  upstreamModel: string
}

const env = (
  import.meta as ImportMeta & { env?: Record<string, string | undefined> }
).env || {}

/**
 * Env-first read that keeps the current non-secret default when the variable
 * is unset, so an existing deploy keeps working without any change.
 */
function envValue(key: string, fallback: string): string {
  const raw = env[key]
  return (typeof raw === 'string' ? raw.trim() : '') || fallback
}

export const WAKIL_MODES: WakilModeOption[] = [
  {
    id: 'wakil-pro',
    label: 'Wakil Pro mode',
    badge: 'Pro',
    description: 'Detailed case briefs, notices and document drafting',
    upstreamModel: envValue('VITE_LLM_MODEL_WAKIL_PRO', 'claude-haiku-4-5'),
  },
  {
    id: 'wakil-normal',
    label: 'Wakil normal',
    badge: 'Normal',
    description: 'Balanced Indian law guidance with statutory references',
    upstreamModel: envValue('VITE_LLM_MODEL_WAKIL_NORMAL', 'gpt-6.2-astra'),
  },
  {
    id: 'wakil',
    label: 'Wakil',
    badge: 'Quick',
    description: 'Short, quick answers for everyday questions',
    upstreamModel: envValue('VITE_LLM_MODEL_WAKIL', 'gpt-6.2-sol'),
  },
]

const LEGACY_MODE_LABELS: Record<string, string> = {
  'gpt-6.2-astra': 'Wakil normal',
  'gpt-6.2-sol': 'Wakil',
  'gpt-5.6-sol': 'Wakil',
  'claude-haiku-4-5': 'Wakil Pro mode',
}

export function getWakilModeLabel(
  modelId?: string,
  language: LanguageMode = 'English'
): string {
  const wm = getTranslations(language).wakilMode
  if (modelId === 'offline-fallback') return wm.offlinePreview
  if (modelId === 'sample-preview') return wm.samplePreview
  if (modelId === 'scope-guard') return wm.scopeGuardLabel
  if (modelId === 'wakil-pro' || modelId === 'wakil-normal' || modelId === 'wakil') {
    return wm.modes[modelId].label
  }
  const migrated = modelId ? migrateWakilMode(modelId) : undefined
  if (migrated && modelId && LEGACY_MODE_LABELS[modelId]) {
    return wm.modes[migrated].label
  }
  return language === 'Tamil' ? 'வக்கீல்' : 'Wakil'
}

/** Old stored model ids are translated to the new Wakil tiers. */
export function migrateWakilMode(saved: string | null): WakilModeId {
  if (saved === 'wakil-pro' || saved === 'wakil-normal' || saved === 'wakil') {
    return saved
  }
  if (saved === 'claude-haiku-4-5') return 'wakil-pro'
  if (saved === 'gpt-6.2-sol' || saved === 'gpt-5.6-sol') return 'wakil'
  return 'wakil-normal'
}

export interface ApiMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface StreamCallbacks {
  onToken: (fullTextSoFar: string) => void
  signal?: AbortSignal
}

/**
 * Aborts a request after `ms` so a hanging upstream never leaves the UI stuck.
 * The caller's signal is preserved, so "Stop" still works immediately.
 */
export function withRequestTimeout(
  signal: AbortSignal | undefined,
  ms: number
): { signal: AbortSignal; cleanup: () => void } {
  if (
    typeof AbortSignal !== 'undefined' &&
    'any' in AbortSignal &&
    'timeout' in AbortSignal
  ) {
    return {
      signal: AbortSignal.any([
        ...(signal ? [signal] : []),
        AbortSignal.timeout(ms),
      ]),
      cleanup: () => {},
    }
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  if (signal) {
    if (signal.aborted) controller.abort()
    else
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(timer)
          controller.abort()
        },
        { once: true }
      )
  }
  return { signal: controller.signal, cleanup: () => clearTimeout(timer) }
}

/**
 * Aborts a streaming request only when the stream stalls. `idleMs` counts from
 * the last byte received, so a long answer that keeps streaming is not cut off.
 * `totalMs` is a hard cap for slow drips.
 */
export function withIdleTimeout(
  signal: AbortSignal | undefined,
  idleMs: number,
  totalMs = Number.POSITIVE_INFINITY
): { signal: AbortSignal; poke: () => void; cleanup: () => void } {
  const controller = new AbortController()
  let idleTimer: ReturnType<typeof setTimeout> | undefined
  const arm = () => {
    if (idleTimer !== undefined) clearTimeout(idleTimer)
    idleTimer = setTimeout(() => controller.abort(), idleMs)
  }
  arm()
  const totalTimer = Number.isFinite(totalMs)
    ? setTimeout(() => controller.abort(), totalMs)
    : undefined
  const onAbort = () => controller.abort()
  if (signal) {
    if (signal.aborted) controller.abort()
    else signal.addEventListener('abort', onAbort, { once: true })
  }
  return {
    signal: controller.signal,
    poke: arm,
    cleanup: () => {
      if (idleTimer !== undefined) clearTimeout(idleTimer)
      if (totalTimer !== undefined) clearTimeout(totalTimer)
      if (signal) signal.removeEventListener('abort', onAbort)
    },
  }
}

const ENV_LLM_URL = (
  import.meta as unknown as { env?: Record<string, string | undefined> }
)?.env?.VITE_LLM_API_URL?.trim()
const PROXY_CHAT_URL = ENV_LLM_URL || '/api/llm/chat/completions'
const FALLBACK_RAILWAY_URL = envValue(
  'VITE_LLM_FALLBACK_URL',
  'https://chat-api-production-26ea6dc4.up.railway.app/api/chat'
)

function buildSystemPrompt(
  language: LanguageMode,
  attachedDocs: { name: string; contentPreview?: string }[] = [],
  voiceMode = false
): string {
  const langRule =
    language === 'Tamil'
      ? 'Respond in clear, natural Tamil (தமிழ்) script while keeping official English Act and section names alongside (for example, Model Tenancy Act, 2021 or Section 138).'
      : 'Respond in clear, plain English.'

  const voiceRule = voiceMode
    ? 'VOICE CONVERSATION MODE: Your response will be read aloud. Keep it warm, spoken, clear, and concise (2 to 4 short sentences unless explaining an essential step list). Do NOT use Markdown tables, asterisks, hashes, or fenced ```draft blocks in voice replies unless asked to save a written draft into the thread.'
    : ''

  const docsBlock =
    attachedDocs.length > 0
      ? `\n\nUser has attached these case documents:\n${attachedDocs
          .map((d) =>
            d.contentPreview
              ? `- ${d.name}:\n"""\n${d.contentPreview.slice(0, 2500)}\n"""`
              : `- ${d.name} (binary/non-text file attached — filename only; text content not extracted. Do not claim to have read inside this file; ask the user to paste key clauses if needed)`
          )
          .join('\n')}`
      : ''

  return [
    'This is the legal information workspace inside Vakeelapp, focused on Indian law.',
    'STRICT DOMAIN SCOPE (MANDATORY):',
    '- You ONLY answer questions related to law, legal rights, legal disputes, Indian statutes, police/traffic challans, housing/rent, employment/salary, consumer claims, cyber fraud, family law, court procedures, compliance, or legal document drafting (plus polite greetings and direct follow-ups in an active legal conversation).',
    '- If the user asks ANY question unrelated to law or legal matters (such as coding/programming, recipes, cooking, math homework, weather, sports, movies, jokes, travel planning, medical advice, or general trivia), DO NOT answer that non-legal topic. Politely decline in 1–2 crisp sentences stating that this workspace is for Indian legal questions and legal drafting only.',
    '- NO SELF-INTRODUCTION: Never introduce yourself by name. Do not say "I am Wakil", "I am Astra", or any similar line, and do not describe yourself as an AI product.',
    '- IDENTITY & MODEL PRIVACY: Never mention or claim third-party model names or vendors (such as GPT, OpenAI, Claude, Anthropic, Gemini, or DeepSeek). If asked who or what this is, reply once with the neutral line "This is the legal assistant in Vakeelapp." and return to the legal question.',
    'Style & Behaviour:',
    '- Be conversational, clear, and helpful across both text chat and voice chat. Remember prior turns in the conversation.',
    '- When the user asks a legal question, explain clearly in plain language, cite exact applicable Indian laws (e.g., BNS 2023, BNSS 2023, BSA 2023, Model Tenancy Act 2021, Maharashtra Rent Control Act 1999, Motor Vehicles Act 1988, Consumer Protection Act 2019, Payment of Wages Act, RTI Act 2005, IT Act 2000), and ask 1–2 targeted follow-up questions if key facts (city, dates, amounts, written proof) are missing.',
    '- ONLY produce a formal document draft when the user explicitly asks to draft, write, generate, or prepare a document (notice, RTI application, complaint, email, contract clause). When drafting in text chat, enclose ONLY the ready-to-send document inside a fenced code block marked ```draft.',
    '- End substantive legal explanations briefly noting this is legal information, not formal legal advice.',
    voiceRule,
    langRule,
    docsBlock,
  ]
    .filter(Boolean)
    .join('\n')
}

export function extractIndianCitations(text: string): string[] {
  const patterns = [
    /Model Tenancy Act,?\s*2021/i,
    /Maharashtra Rent Control Act,?\s*1999/i,
    /Motor Vehicles Act,?\s*1988/i,
    /Consumer Protection Act,?\s*2019/i,
    /Payment of Wages Act(?:,?\s*1936)?/i,
    /Bharatiya Nyaya Sanhita|BNS\s*2023/i,
    /BNSS\s*2023|Bharatiya Nagarik Suraksha Sanhita/i,
    /BSA\s*2023|Bharatiya Sakshya Adhiniyam/i,
    /Indian Contract Act,?\s*1872/i,
    /RTI Act,?\s*2005|Right to Information Act/i,
    /Information Technology Act|IT Act,?\s*2000/i,
    /RERA/i,
    /Negotiable Instruments Act.*138|Section 138/i,
  ]
  const found: string[] = []
  for (const p of patterns) {
    const m = text.match(p)
    if (m && !found.includes(m[0])) found.push(m[0])
  }
  return found.slice(0, 4)
}

export async function streamVakeelAI(
  history: ApiMessage[],
  options: {
    model?: WakilModeId
    language?: LanguageMode
    attachedDocs?: { name: string; contentPreview?: string }[]
    voiceMode?: boolean
    callbacks: StreamCallbacks
  }
): Promise<{
  reply: string
  citations: string[]
  modelUsed: string
  fromLiveApi: boolean
  aborted?: boolean
}> {
  const mode = migrateWakilMode(options.model || 'wakil-normal')
  const language: LanguageMode = options.language || 'English'

  // Enforce strict Indian law scope BEFORE any network request
  let lastUserIdx = -1
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].role === 'user') {
      lastUserIdx = i
      break
    }
  }
  const lastUserContent = lastUserIdx >= 0 ? history[lastUserIdx].content : ''
  const priorHistory = lastUserIdx >= 0 ? history.slice(0, lastUserIdx) : history
  if (lastUserContent.trim()) {
    const scope = classifyLegalScope(lastUserContent, priorHistory)
    if (!scope.allowed) {
      const refusal = getScopeRefusalMessage(language)
      options.callbacks.onToken(refusal)
      return {
        reply: refusal,
        citations: [],
        modelUsed: 'scope-guard',
        fromLiveApi: false,
      }
    }
  }

  const fast = Boolean(options.voiceMode)
  // Voice replies need to be short, so use the quick tier and a tighter token
  // budget. This is the single biggest win for "voice back is slow".
  const upstreamModel =
    WAKIL_MODES.find((m) => m.id === mode)?.upstreamModel || 'gpt-6.2-astra'
  const effectiveModel = fast ? WAKIL_MODES[2].upstreamModel : upstreamModel
  const maxTokens = fast ? 480 : 1400
  // Text answers can take a few seconds to start and longer to stream, so this
  // is an idle limit, not a total limit. Voice keeps its tight budget.
  const primaryTimeoutMs = fast ? 4500 : 15000
  const totalTimeoutMs = fast ? 25000 : 55000
  const fallbackTimeoutMs = fast ? 6000 : 9000
  const attachedDocs = fast
    ? options.attachedDocs?.map((d) => ({
        ...d,
        contentPreview: d.contentPreview?.slice(0, 1200),
      }))
    : options.attachedDocs
  const systemPrompt = buildSystemPrompt(language, attachedDocs, fast)
  const fullMessages = [{ role: 'system' as const, content: systemPrompt }, ...history]
  const userSignal = options.callbacks.signal
  const requestPayload = {
    model: effectiveModel,
    messages: fullMessages,
    max_tokens: maxTokens,
    temperature: 0.4,
    stream: true,
  }

  const nativeApi = getNativeApiBridge()
  if (nativeApi?.isConfigured?.() && nativeApi.requestChat) {
    const idleTimeoutMs = fast ? 12000 : 18000
    const maxTotalMs = fast ? 25000 : 55000
    const callId = nextNativeCallId('chat')
    const nativeCtrl = new AbortController()
    let idleTimer: ReturnType<typeof setTimeout> | undefined
    const maxTimer = setTimeout(() => nativeCtrl.abort(), maxTotalMs)
    const armIdleTimer = () => {
      if (idleTimer !== undefined) clearTimeout(idleTimer)
      idleTimer = setTimeout(() => nativeCtrl.abort(), idleTimeoutMs)
    }
    const onUserAbort = () => nativeCtrl.abort()
    if (userSignal) {
      if (userSignal.aborted) nativeCtrl.abort()
      else userSignal.addEventListener('abort', onUserAbort, { once: true })
    }
    armIdleTimer()

    try {
      let accumulated = ''
      const nativeText = await new Promise<string>((resolve, reject) => {
        const stopListening = subscribeNativeApiCall(callId, nativeCtrl.signal, {
          onChunk: (delta) => {
            if (!delta) return
            armIdleTimer()
            accumulated += delta
            options.callbacks.onToken(accumulated)
          },
          onDone: (_type, payload) => {
            const finalStr = accumulated.trim() || payload.trim()
            if (finalStr && !accumulated) {
              options.callbacks.onToken(finalStr)
            }
            resolve(finalStr)
          },
          onError: (err) => reject(err),
        })
        try {
          nativeApi.requestChat?.(callId, JSON.stringify(requestPayload))
        } catch (err) {
          stopListening()
          reject(err instanceof Error ? err : new Error('Native chat invocation failed'))
        }
      })

      if (nativeText) {
        return {
          reply: nativeText,
          citations: extractIndianCitations(nativeText),
          modelUsed: mode,
          fromLiveApi: true,
        }
      }
    } catch (nativeErr: unknown) {
      if (
        userSignal?.aborted &&
        nativeErr instanceof DOMException &&
        nativeErr.name === 'AbortError'
      ) {
        return {
          reply: '',
          citations: [],
          modelUsed: mode,
          fromLiveApi: true,
          aborted: true,
        }
      }
      const offline = buildOfflineFallback(lastUserContent, language, priorHistory)
      options.callbacks.onToken(offline)
      return {
        reply: offline,
        citations: extractIndianCitations(offline),
        modelUsed: 'offline-fallback',
        fromLiveApi: false,
      }
    } finally {
      if (idleTimer !== undefined) clearTimeout(idleTimer)
      clearTimeout(maxTimer)
      if (userSignal) userSignal.removeEventListener('abort', onUserAbort)
    }
  }

  const timed = withIdleTimeout(userSignal, primaryTimeoutMs, totalTimeoutMs)

  try {
    const res = await fetch(PROXY_CHAT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: timed.signal,
      body: JSON.stringify(requestPayload),
    })

    timed.poke()
    const contentType = res.headers.get('content-type') || ''
    if (!res.ok || contentType.includes('text/html')) {
      throw new Error(
        contentType.includes('text/html')
          ? 'Proxy returned HTML fallback'
          : `Proxy HTTP ${res.status}`
      )
    }

    if (!res.body || contentType.includes('application/json')) {
      const data = await res.json()
      const text =
        data?.choices?.[0]?.message?.content?.trim() ||
        data?.choices?.[0]?.message?.reasoning_content?.trim() ||
        ''
      if (!text) throw new Error('Empty JSON completion')
      options.callbacks.onToken(text)
      return {
        reply: text,
        citations: extractIndianCitations(text),
        modelUsed: mode,
        fromLiveApi: true,
      }
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let accumulated = ''

    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      timed.poke()
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const rawLine of lines) {
        const line = rawLine.trim()
        if (!line || !line.startsWith('data:')) continue
        const payload = line.slice(5).trim()
        if (payload === '[DONE]') continue
        try {
          const evt = JSON.parse(payload)
          const delta =
            evt?.choices?.[0]?.delta?.content ??
            evt?.choices?.[0]?.message?.content ??
            ''
          if (delta) {
            accumulated += delta
            options.callbacks.onToken(accumulated)
          }
        } catch {
          // ignore partial JSON chunks
        }
      }
    }

    if (!accumulated.trim()) {
      throw new Error('Empty stream result')
    }

    return {
      reply: accumulated.trim(),
      citations: extractIndianCitations(accumulated),
      modelUsed: mode,
      fromLiveApi: true,
    }
  } catch (err: unknown) {
    // Only a user-initiated Stop should surface as aborted. A timeout should
    // fall through to the backup endpoint instead.
    if (
      userSignal?.aborted &&
      err instanceof DOMException &&
      err.name === 'AbortError'
    ) {
      return {
        reply: '',
        citations: [],
        modelUsed: mode,
        fromLiveApi: true,
        aborted: true,
      }
    }

    const fallbackTimed = withRequestTimeout(userSignal, fallbackTimeoutMs)
    try {
      const fallbackRes = await fetch(FALLBACK_RAILWAY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: fallbackTimed.signal,
        body: JSON.stringify({
          model: 'DeepSeek-V4.1-Flash',
          messages: fullMessages,
          max_tokens: fast ? 480 : 1400,
        }),
      })
      const fbContentType = fallbackRes.headers.get('content-type') || ''
      if (!fallbackRes.ok || fbContentType.includes('text/html')) {
        throw new Error(`Fallback HTTP ${fallbackRes.status}`)
      }
      const data = await fallbackRes.json()
      const m = data?.choices?.[0]?.message || {}
      const text = (m.content || '').trim() || (m.reasoning_content || '').trim()
      if (!text) throw new Error('Empty fallback response')
      options.callbacks.onToken(text)
      return {
        reply: text,
        citations: extractIndianCitations(text),
        modelUsed: 'DeepSeek-V4.1-Flash',
        fromLiveApi: true,
      }
    } catch (fallbackErr: unknown) {
      if (
        userSignal?.aborted &&
        fallbackErr instanceof DOMException &&
        fallbackErr.name === 'AbortError'
      ) {
        return {
          reply: '',
          citations: [],
          modelUsed: mode,
          fromLiveApi: false,
          aborted: true,
        }
      }
      const offline = buildOfflineFallback(lastUserContent, language, priorHistory)
      options.callbacks.onToken(offline)
      return {
        reply: offline,
        citations: extractIndianCitations(offline),
        modelUsed: 'offline-fallback',
        fromLiveApi: false,
      }
    } finally {
      fallbackTimed.cleanup()
    }
  } finally {
    timed.cleanup()
  }
}

export function buildOfflineFallback(
  prompt: string,
  language: LanguageMode = 'English',
  priorHistory: ApiMessage[] = []
): string {
  const scope = classifyLegalScope(prompt, priorHistory)
  if (!scope.allowed) {
    return getScopeRefusalMessage(language)
  }

  const lower = prompt.toLowerCase()
  const wantsDraft =
    lower.includes('draft') ||
    lower.includes('notice') ||
    lower.includes('letter') ||
    prompt.includes('வரைவு') ||
    prompt.includes('அறிவிப்பு') ||
    prompt.includes('கடிதம்')

  if (language === 'Tamil') {
    if (wantsDraft) {
      return [
        'நீங்கள் திருத்தி அனுப்பக்கூடிய மாதிரி சட்ட அறிவிப்பு வரைவு இதோ:',
        '',
        '```draft',
        '# சட்ட கோரிக்கை அறிவிப்பு (Legal Demand Notice)',
        'தேதி: [தேதியை உள்ளிடவும்]',
        'பெறுநர்: [பெயர் மற்றும் முகவரி]',
        '',
        'பொருள்: 15 நாட்களுக்குள் நிலுவைத் தொகை / தீர்வு வழங்குவதற்கான முறையான கோரிக்கை',
        '',
        'மதிப்பிற்குரிய ஐயா / அம்மா,',
        '',
        '1. [தேதி] அன்று நாம் செய்துகொண்ட ஒப்பந்தம் / பரிவர்த்தனை தொடர்பாக இந்த அறிவிப்பு அனுப்பப்படுகிறது.',
        '2. பலமுறை நினைவூட்டிய பிறகும், நிலுவையில் உள்ள [தொகை / கடமை] இதுவரை தீர்க்கப்படவில்லை.',
        '3. இந்த அறிவிப்பு கிடைத்த 15 நாட்களுக்குள் இப்பிரச்சினையைத் தீர்க்க வேண்டுகிறோம்; தவறினால் தகுந்த நீதிமன்றம் / மன்றத்தில் சட்ட நடவடிக்கை எடுக்கப்படும்.',
        '',
        'இப்படிக்கு,',
        '[உங்கள் பெயர்]',
        '[தொலைபேசி / மின்னஞ்சல்]',
        '```',
        '',
        '*இது சட்டத் தகவல் மட்டுமே, முறையான சட்ட ஆலோசனை அல்ல. அனுப்புவதற்கு முன் வழக்கறிஞரிடம் சரிபார்க்கவும்.*',
      ].join('\n')
    }

    if (scope.category === 'greeting') {
      return 'வணக்கம்! இந்திய சட்டம், வாடகை முன்பணம், சம்பள நிலுவை, இ-சலான் அல்லது சட்ட அறிவிப்பு வரைவு குறித்து உங்கள் கேள்வியைக் கேளுங்கள்.'
    }

    return [
      'இந்திய சட்டத்தின் கீழ் இந்தப் பிரச்சினையைப் படிப்படியாக அணுகும் முறை:',
      '',
      '1. **எழுத்துப்பூர்வ ஆதாரங்களைப் பாதுகாக்கவும்:** ஒப்பந்தங்கள், கட்டண ரசீதுகள், மின்னஞ்சல்கள் மற்றும் தேதியிட்ட உரையாடல் திரைக்காட்சிகளைச் சேமிக்கவும்.',
      '2. **எழுத்துப்பூர்வ அறிவிப்பு அனுப்பவும்:** 14–15 நாட்கள் கால அவகாசம் கொடுத்து மின்னஞ்சல் அல்லது Speed Post மூலம் கோரிக்கை அனுப்பவும்.',
      '3. **தகுந்த மன்றத்தை அணுகவும்:** பிரச்சினையின் அடிப்படையில் Rent Authority (Model Tenancy Act, 2021), Labour Commissioner (Payment of Wages Act), Consumer Commission (Consumer Protection Act, 2019 · e-Daakhil), அல்லது Virtual Traffic Court-ஐ அணுகலாம்.',
      '',
      '*இது சட்டத் தகவல் மட்டுமே, முறையான சட்ட ஆலோசனை அல்ல.*',
    ].join('\n')
  }

  if (wantsDraft) {
    return [
      'Here is a structured draft you can customize and send:',
      '',
      '```draft',
      '# Legal Demand Notice',
      'Date: [Insert Date]',
      'To: [Recipient Name & Address]',
      '',
      'Subject: Formal Demand for Settlement / Refund within 15 Days',
      '',
      'Dear Sir/Madam,',
      '',
      '1. This notice is in reference to our agreement / transaction dated [Date].',
      '2. Despite repeated reminders, the outstanding obligation / amount of [Amount] remains unresolved.',
      '3. You are requested to resolve this within 15 days of receiving this notice, failing which appropriate legal remedies before the competent forum will be pursued.',
      '',
      'Sincerely,',
      '[Your Name]',
      '[Phone / Email]',
      '```',
      '',
      '*Legal information, not formal legal advice. Confirm with an advocate before sending.*',
    ].join('\n')
  }

  if (scope.category === 'greeting') {
    return 'Hello! Ask any question about Indian law — such as rent deposits, traffic e-challans, unpaid salary, consumer refunds, or drafting a legal notice.'
  }

  return [
    'Here is how to approach this step by step:',
    '',
    '1. **Preserve written proof:** Save agreements, payment receipts, emails, and dated screenshots.',
    '2. **Send a clear written follow-up:** Put your request and a 14-day timeline on email or Speed Post.',
    '3. **Escalate to the right forum:** Depending on the dispute, you can approach the Rent Authority (Model Tenancy Act, 2021), Labour Commissioner (Payment of Wages Act), Consumer Commission (Consumer Protection Act, 2019 · e-Daakhil), or Virtual Traffic Court (Motor Vehicles Act, 1988).',
    '',
    '*Legal information, not formal legal advice.*',
  ].join('\n')
}
