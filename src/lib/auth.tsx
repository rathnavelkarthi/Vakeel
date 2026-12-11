import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  ADMIN_CREDENTIALS,
  CaseDocument,
  CaseFile,
  ChatMessage,
  DEMO_CREDENTIALS,
  INITIAL_CASES,
  LawyerRequest,
} from '../data/mockData'
import { migrateWakilMode, streamVakeelAI, WakilModeId } from './chatApi'
import {
  detectLawyerRequest,
  inferCaseMeta,
  isGreetingOnly,
  isLawyerRequestOnly,
} from './chatHelpers'
import { LanguageMode, normalizeLanguageMode } from './i18n'
import { classifyLegalScope } from './legalScope'
import {
  fetchCloudApplications,
  LawyerApplication,
  LawyerApplicationInput,
  LawyerApplicationStatus,
  mergeApplications,
  pushApplication,
  pushStatus,
  readLocalApplications,
  validateApplication,
  writeLocalApplications,
} from './lawyerApplications'
import { cloudPing } from './supabaseRest'

export interface UserAccount {
  email: string
  password: string
  name: string
  city: string
  language: string
  plan: string
  purpose?: string
  topic?: string
  isDemo?: boolean
  role?: 'user' | 'admin'
  createdAt?: string
}

/**
 * Identity and session preferences. Nothing here changes while a reply
 * streams, so this half of the surface stays reference-stable for the whole of
 * a stream.
 */
export interface IdentityContextValue {
  user: Omit<UserAccount, 'password'> | null
  isGuest: boolean
  isAdmin: boolean
  selectedModel: WakilModeId
  setSelectedModel: (m: WakilModeId) => void
  languageMode: LanguageMode
  setLanguageMode: (l: LanguageMode) => void
  toggleLanguage: () => void
  login: (email: string, password: string) => { ok: boolean; error?: string }
  loginAsDemo: () => void
  loginAsAdmin: () => void
  signup: (email: string, password: string) => { ok: boolean; error?: string }
  logout: () => void
  updateProfile: (patch: Partial<Omit<UserAccount, 'password' | 'email'>>) => void
}

/**
 * Cases, messages, and every record hanging off them. This is the half that
 * churns at animation-frame cadence while a reply streams.
 */
export interface CasesContextValue {
  cases: CaseFile[]
  activeCaseId: string
  setActiveCaseId: (id: string) => void
  createCaseFromPrompt: (prompt: string, docs?: CaseDocument[]) => CaseFile
  renameCase: (caseId: string, title: string) => void
  deleteCase: (caseId: string) => void
  appendMessage: (caseId: string, msg: ChatMessage) => void
  setMessageReaction: (
    caseId: string,
    msgId: string,
    reaction: 'up' | 'down' | undefined
  ) => void
  sendUserMessage: (
    caseId: string,
    text: string,
    overrideHistory?: ChatMessage[],
    options?: { voiceMode?: boolean }
  ) => Promise<{ reply: string; aborted?: boolean }>
  regenerateLastReply: (caseId: string) => Promise<void>
  stopGenerating: (caseId: string) => void
  pendingCases: Record<string, boolean>
  addDocumentToCase: (caseId: string, doc: CaseDocument) => void
  updateCaseMeta: (caseId: string, patch: Partial<CaseFile>) => void
  lawyerRequests: LawyerRequest[]
  assignAdvocatesToRequest: (
    requestId: string,
    advocateIds: string[],
    note?: string
  ) => void
  updateLawyerRequestStatus: (
    requestId: string,
    status: LawyerRequest['status']
  ) => void
  lawyerApplications: LawyerApplication[]
  submitLawyerApplication: (
    input: LawyerApplicationInput
  ) => Promise<{ ok: boolean; error?: string; id?: string }>
  updateLawyerApplicationStatus: (
    id: string,
    status: LawyerApplicationStatus,
    note?: string
  ) => void
  refreshLawyerApplications: () => Promise<void>
  cloudStatus: 'checking' | 'online' | 'offline'
}

/** The single object shape `useAuth()` has always returned. */
type AuthContextValue = IdentityContextValue & CasesContextValue

const USERS_KEY = 'vakeel_users_v1'
const SESSION_KEY = 'vakeel_session_v1'
const CASES_KEY = 'vakeel_cases_v2'
const MODEL_KEY = 'vakeel_model_v1'
const LANG_KEY = 'vakeel_lang_v1'
const LAWYER_REQUESTS_KEY = 'vakeel_lawyer_requests_v1'
// Streamed replies patch `cases` at animation-frame cadence. Persisting every
// frame is the biggest main-thread stall in the app, so writes are coalesced
// behind a trailing idle window while a stream is in flight.
const CASES_FLUSH_IDLE_MS = 400

function getStoredUsers(): UserAccount[] {
  const demoUser: UserAccount = {
    email: DEMO_CREDENTIALS.email,
    password: DEMO_CREDENTIALS.password,
    name: DEMO_CREDENTIALS.name,
    city: DEMO_CREDENTIALS.city,
    language: DEMO_CREDENTIALS.language,
    plan: DEMO_CREDENTIALS.plan,
    isDemo: true,
    role: 'user',
    createdAt: '2026-11-24T09:15:00.000Z',
  }
  const adminUser: UserAccount = {
    email: ADMIN_CREDENTIALS.email,
    password: ADMIN_CREDENTIALS.password,
    name: ADMIN_CREDENTIALS.name,
    city: ADMIN_CREDENTIALS.city,
    language: ADMIN_CREDENTIALS.language,
    plan: ADMIN_CREDENTIALS.plan,
    role: 'admin',
    createdAt: '2026-11-20T06:30:00.000Z',
  }
  const seeded = [demoUser, adminUser]
  try {
    const raw = localStorage.getItem(USERS_KEY)
    if (!raw) {
      localStorage.setItem(USERS_KEY, JSON.stringify(seeded))
      return seeded
    }
    const parsed: UserAccount[] = JSON.parse(raw)
    const missing = seeded.filter(
      (s) => !parsed.some((u) => u.email.toLowerCase() === s.email.toLowerCase())
    )
    if (missing.length > 0) {
      const updated = [...parsed, ...missing]
      localStorage.setItem(USERS_KEY, JSON.stringify(updated))
      return updated
    }
    return parsed
  } catch {
    return seeded
  }
}

function getInitialSession(): Omit<UserAccount, 'password'> | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function getInitialCases(): CaseFile[] {
  try {
    const raw = localStorage.getItem(CASES_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Normalize any stale generic "hi" titles from earlier runs
        return parsed.map((c: CaseFile) =>
          isGreetingOnly(c.title) ? { ...c, title: 'New legal chat' } : c
        )
      }
    }
  } catch {
    // ignore
  }
  return INITIAL_CASES
}

function getInitialLawyerRequests(): LawyerRequest[] {
  try {
    const raw = localStorage.getItem(LAWYER_REQUESTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/**
 * Serialise one case exactly the way JSON.stringify would emit it as an array
 * element, so a hand-assembled array stays byte-identical to the old
 * `JSON.stringify(cases)` payload.
 */
function serializeCase(item: CaseFile): string {
  const json: string | undefined = JSON.stringify(item)
  return json === undefined ? 'null' : json
}

const IdentityContext = createContext<IdentityContextValue | null>(null)
const CasesContext = createContext<CasesContextValue | null>(null)

/**
 * id -> every position holding that id. Recording all positions rather than
 * just the first keeps an indexed write byte-for-byte identical to the array
 * scan it replaces, even if a duplicate id ever sneaks in.
 */
function indexById(items: { id: string }[]): Map<string, number[]> {
  const index = new Map<string, number[]>()
  for (let i = 0; i < items.length; i++) {
    const bucket = index.get(items[i].id)
    if (bucket) bucket.push(i)
    else index.set(items[i].id, [i])
  }
  return index
}

/** Sanitized account list for the local admin dashboard (never exposes passwords). */
export function listAccounts(): Omit<UserAccount, 'password'>[] {
  return getStoredUsers().map(({ password: _pw, ...rest }) => rest)
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Omit<UserAccount, 'password'> | null>(getInitialSession)
  const [cases, setCases] = useState<CaseFile[]>(getInitialCases)
  const [activeCaseId, setActiveCaseId] = useState<string>(
    cases[0]?.id || 'security-deposit'
  )
  const [pendingCases, setPendingCases] = useState<Record<string, boolean>>({})
  const [selectedModel, setSelectedModel] = useState<WakilModeId>(() => {
    try {
      return migrateWakilMode(localStorage.getItem(MODEL_KEY))
    } catch {
      return 'wakil-normal'
    }
  })
  const [lawyerRequests, setLawyerRequests] = useState<LawyerRequest[]>(
    getInitialLawyerRequests
  )
  const [lawyerApplications, setLawyerApplications] = useState<LawyerApplication[]>(
    readLocalApplications
  )
  const [cloudStatus, setCloudStatus] = useState<'checking' | 'online' | 'offline'>(
    'checking'
  )
  const [languageMode, setLanguageModeState] = useState<LanguageMode>(() => {
    try {
      return normalizeLanguageMode(localStorage.getItem(LANG_KEY))
    } catch {
      // ignore
    }
    return 'English'
  })

  const setLanguageMode = useCallback((next: LanguageMode) => {
    setLanguageModeState(normalizeLanguageMode(next))
  }, [])

  const toggleLanguage = useCallback(() => {
    setLanguageModeState((prev) => (prev === 'English' ? 'Tamil' : 'English'))
  }, [])

  const abortControllers = useRef<Record<string, AbortController>>({})
  const casesRef = useRef(cases)
  casesRef.current = cases
  const lawyerRequestsRef = useRef(lawyerRequests)
  lawyerRequestsRef.current = lawyerRequests
  const lawyerApplicationsRef = useRef(lawyerApplications)
  lawyerApplicationsRef.current = lawyerApplications

  // Streamed tokens arrive far faster than a frame; coalesce them into one React
  // state update per animation frame so long replies don't stall the UI. The
  // slot is keyed by case id so two cases streaming at once never overwrite
  // each other's pending patch or cancel each other's frame.
  const streamFramesRef = useRef<Map<string, number>>(new Map())
  const streamPatchesRef = useRef<
    Map<string, { msgId: string; patch: Partial<ChatMessage> }>
  >(new Map())

  // O(1) patch lookup. Each index is only ever trusted while it still describes
  // the exact array it was built from; any other array forces a rebuild, so a
  // stale index can never write to the wrong position.
  const caseLookupRef = useRef<{
    array: CaseFile[]
    index: Map<string, number[]>
  } | null>(null)
  const messageLookupRef = useRef<
    Map<string, { array: ChatMessage[]; index: Map<string, number[]> }>
  >(new Map())

  /** Drop one case's coalesced frame and pending patch, leaving other cases alone. */
  const cancelStreamFrame = useCallback((caseId: string) => {
    const handle = streamFramesRef.current.get(caseId)
    if (handle !== undefined) {
      cancelAnimationFrame(handle)
      streamFramesRef.current.delete(caseId)
    }
    streamPatchesRef.current.delete(caseId)
  }, [])

  // Persistence is split into a dirty check plus a per-case serialisation cache
  // so an unchanged case is never re-stringified and an unchanged list is never
  // written at all. The stored payload stays byte-identical to
  // JSON.stringify(cases) under the same single key.
  const casesFlushTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const writtenCases = useRef<CaseFile[] | null>(null)
  const serializedCases = useRef<Map<CaseFile, string>>(new Map())

  const flushCases = useCallback(() => {
    if (casesFlushTimer.current !== null) {
      clearTimeout(casesFlushTimer.current)
      casesFlushTimer.current = null
    }
    const list = casesRef.current
    const previous = writtenCases.current
    // Nothing changed since the last successful write — skip the write entirely.
    if (previous !== null && previous.length === list.length) {
      let unchanged = true
      for (let i = 0; i < list.length; i++) {
        if (previous[i] !== list[i]) {
          unchanged = false
          break
        }
      }
      if (unchanged) return
    }
    // Re-serialise only the case objects whose identity changed, then rebuild the
    // one array by hand so the bytes match JSON.stringify(cases) exactly.
    const cache = serializedCases.current
    const next = new Map<CaseFile, string>()
    const parts: string[] = []
    for (let i = 0; i < list.length; i++) {
      const item = list[i]
      const cached = cache.get(item)
      const json = cached !== undefined ? cached : serializeCase(item)
      next.set(item, json)
      parts.push(json)
    }
    serializedCases.current = next
    try {
      localStorage.setItem(CASES_KEY, '[' + parts.join(',') + ']')
      writtenCases.current = list.slice()
    } catch {
      // ignore — leave writtenCases untouched so the next flush retries
    }
  }, [])

  useEffect(() => {
    getStoredUsers()
    void refreshLawyerApplications()
    return () => {
      Object.values(abortControllers.current).forEach((c) => c.abort())
      streamFramesRef.current.forEach((handle) => cancelAnimationFrame(handle))
      streamFramesRef.current.clear()
      streamPatchesRef.current.clear()
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(MODEL_KEY, selectedModel)
    } catch {
      // ignore
    }
  }, [selectedModel])

  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, languageMode)
    } catch {
      // ignore
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = languageMode === 'Tamil' ? 'ta' : 'en'
    }
  }, [languageMode])

  useEffect(() => {
    try {
      if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user))
      else localStorage.removeItem(SESSION_KEY)
    } catch {
      // ignore
    }
  }, [user])

  useEffect(() => {
    const streaming = Object.values(pendingCases).some(Boolean)
    if (!streaming) {
      // No stream in flight: a single user edit is rare and cheap, so land it now.
      flushCases()
      return
    }
    const timer = setTimeout(() => {
      casesFlushTimer.current = null
      flushCases()
    }, CASES_FLUSH_IDLE_MS)
    casesFlushTimer.current = timer
    return () => {
      clearTimeout(timer)
      if (casesFlushTimer.current === timer) casesFlushTimer.current = null
    }
  }, [cases, pendingCases])

  // A debounced write must never be lost when the tab is backgrounded or closed.
  useEffect(() => {
    const flushOnPageHide = () => {
      flushCases()
    }
    const flushOnHidden = () => {
      if (document.visibilityState === 'hidden') flushCases()
    }
    window.addEventListener('pagehide', flushOnPageHide)
    document.addEventListener('visibilitychange', flushOnHidden)
    return () => {
      window.removeEventListener('pagehide', flushOnPageHide)
      document.removeEventListener('visibilitychange', flushOnHidden)
      flushCases()
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(LAWYER_REQUESTS_KEY, JSON.stringify(lawyerRequests))
    } catch {
      // ignore
    }
  }, [lawyerRequests])

  useEffect(() => {
    writeLocalApplications(lawyerApplications)
  }, [lawyerApplications])

  const setApplications = useCallback((next: LawyerApplication[]) => {
    lawyerApplicationsRef.current = next
    setLawyerApplications(next)
  }, [])

  /** Pull the shared Supabase copy and merge it with this browser's copy. */
  const refreshLawyerApplications = useCallback(async () => {
    const online = await cloudPing()
    setCloudStatus(online ? 'online' : 'offline')
    if (!online) return
    const cloud = await fetchCloudApplications()
    setApplications(mergeApplications(lawyerApplicationsRef.current, cloud))
  }, [setApplications])

  const submitLawyerApplication = useCallback(
    async (input: LawyerApplicationInput) => {
      const errors = validateApplication(input)
      const firstError = Object.values(errors)[0]
      if (firstError) return { ok: false, error: firstError }

      const draft: LawyerApplication = {
        id: `app-${Date.now()}`,
        fullName: input.fullName.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone.trim(),
        barCouncilId: input.barCouncilId.trim(),
        city: input.city.trim(),
        practiceArea: input.practiceArea,
        experienceYears: input.experienceYears,
        languages: input.languages.trim(),
        courts: input.courts.trim(),
        feeAmount: input.feeAmount,
        bio: input.bio.trim(),
        status: 'NEW',
        createdAt: new Date().toISOString(),
        synced: false,
      }
      setApplications([draft, ...lawyerApplicationsRef.current])

      const saved = await pushApplication(draft)
      if (saved) {
        setCloudStatus('online')
        setApplications(
          [saved, ...lawyerApplicationsRef.current.filter((a) => a.id !== draft.id)]
        )
        return { ok: true, id: saved.id }
      }
      setCloudStatus('offline')
      return { ok: true, id: draft.id }
    },
    [setApplications]
  )

  const updateLawyerApplicationStatus = useCallback(
    (id: string, status: LawyerApplicationStatus, note?: string) => {
      setApplications(
        lawyerApplicationsRef.current.map((a) =>
          a.id === id
            ? {
                ...a,
                status,
                note: note === undefined ? a.note : note,
                reviewedAt: new Date().toISOString(),
              }
            : a
        )
      )
      void pushStatus(id, status, note)
    },
    [setApplications]
  )

  const login = useCallback((email: string, password: string) => {
    const users = getStoredUsers()
    const match = users.find(
      (u) =>
        u.email.toLowerCase() === email.trim().toLowerCase() &&
        u.password === password
    )
    if (!match) {
      return {
        ok: false,
        error: `Invalid email or password. Try the demo account (${DEMO_CREDENTIALS.email} / ${DEMO_CREDENTIALS.password}).`,
      }
    }
    const { password: _pw, ...safeUser } = match
    const isAdminEmail =
      match.email.toLowerCase() === ADMIN_CREDENTIALS.email.toLowerCase()
    setUser({ ...safeUser, role: isAdminEmail ? 'admin' : safeUser.role || 'user' })
    return { ok: true }
  }, [])

  const loginAsDemo = useCallback(() => {
    const users = getStoredUsers()
    const demo = users.find(
      (u) => u.email.toLowerCase() === DEMO_CREDENTIALS.email
    )!
    const { password: _pw, ...safeUser } = demo
    setUser({ ...safeUser, role: safeUser.role || 'user' })
  }, [])

  const loginAsAdmin = useCallback(() => {
    const users = getStoredUsers()
    const admin = users.find(
      (u) => u.email.toLowerCase() === ADMIN_CREDENTIALS.email
    )!
    const { password: _pw, ...safeUser } = admin
    setUser({ ...safeUser, role: 'admin' })
  }, [])

  const signup = useCallback((email: string, password: string) => {
    const users = getStoredUsers()
    const cleanEmail = email.trim().toLowerCase()
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return {
        ok: false,
        error: 'An account with this email already exists. Try logging in.',
      }
    }
    const rawName = cleanEmail.split('@')[0] || 'User'
    const displayName = rawName.charAt(0).toUpperCase() + rawName.slice(1)
    const newUser: UserAccount = {
      email: cleanEmail,
      password,
      name: displayName,
      city: 'Mumbai, Maharashtra',
      language: 'English',
      plan: 'Free plan',
      role: 'user',
      createdAt: new Date().toISOString(),
    }
    const nextUsers = [...users, newUser]
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(nextUsers))
    } catch {
      // ignore
    }
    const { password: _pw, ...safeUser } = newUser
    setUser(safeUser)
    return { ok: true }
  }, [])

  const logout = useCallback(() => {
    setUser(null)
  }, [])

  const updateProfile = useCallback(
    (patch: Partial<Omit<UserAccount, 'password' | 'email'>>) => {
      const normalizedLang =
        patch.language !== undefined
          ? normalizeLanguageMode(patch.language)
          : undefined
      if (normalizedLang) {
        setLanguageMode(normalizedLang)
      }
      const cleanPatch =
        normalizedLang !== undefined ? { ...patch, language: normalizedLang } : patch
      setUser((prev) => {
        if (!prev) {
          return {
            email: '',
            name: cleanPatch.name?.trim() || 'Guest',
            city: cleanPatch.city?.trim() || 'Mumbai, Maharashtra',
            language: cleanPatch.language || languageMode,
            plan: 'Local guest',
            purpose: cleanPatch.purpose,
            topic: cleanPatch.topic,
            role: 'user',
          }
        }
        const updated = { ...prev, ...cleanPatch }
        if (prev.email) {
          try {
            const users = getStoredUsers().map((u) =>
              u.email.toLowerCase() === prev.email.toLowerCase()
                ? { ...u, ...cleanPatch }
                : u
            )
            localStorage.setItem(USERS_KEY, JSON.stringify(users))
          } catch {
            // ignore
          }
        }
        return updated
      })
    },
    [languageMode, setLanguageMode]
  )

  const createCaseFromPrompt = useCallback(
    (prompt: string, docs: CaseDocument[] = []): CaseFile => {
      const meta = inferCaseMeta(prompt)
      const nowTime = new Date().toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })
      const newCase: CaseFile = {
        id: `case-${Date.now()}`,
        title: meta.title,
        city: meta.city,
        status: 'OPEN',
        matter: meta.matter,
        locationLabel: `${meta.city}, India`,
        amountLabel: meta.amountLabel,
        strengthScore: meta.strengthScore,
        strengthLabel: meta.strengthLabel,
        limitation: '3 years',
        nextStep: meta.nextStep,
        forum: meta.forum,
        documents: docs,
        whatTheySee: [
          'Your question, summarised',
          ...docs.map((d) => d.name),
          'No phone number or email until you confirm',
        ],
        messages: [
          {
            id: `msg-u-${Date.now()}`,
            role: 'user',
            content: prompt.trim(),
            timestamp: `TODAY · ${nowTime.toUpperCase()}`,
          },
        ],
      }
      const nextCases = [newCase, ...casesRef.current]
      casesRef.current = nextCases
      setCases(nextCases)
      setActiveCaseId(newCase.id)
      return newCase
    },
    []
  )

  const renameCase = useCallback((caseId: string, title: string) => {
    const clean = title.trim()
    if (!clean) return
    setCases((prev) => {
      const next = prev.map((c) => (c.id === caseId ? { ...c, title: clean } : c))
      casesRef.current = next
      return next
    })
  }, [])

  const deleteCase = useCallback(
    (caseId: string) => {
      abortControllers.current[caseId]?.abort()
      // The per-case message index and any coalesced frame for this case are
      // dead weight once the case is gone.
      cancelStreamFrame(caseId)
      messageLookupRef.current.delete(caseId)
      setCases((prev) => {
        const filtered = prev.filter((c) => c.id !== caseId)
        const next = filtered.length > 0 ? filtered : INITIAL_CASES
        casesRef.current = next
        if (activeCaseId === caseId) {
          setActiveCaseId(next[0].id)
        }
        return next
      })
    },
    [activeCaseId, cancelStreamFrame]
  )

  const appendMessage = useCallback((caseId: string, msg: ChatMessage) => {
    setCases((prev) => {
      const next = prev.map((c) =>
        c.id === caseId ? { ...c, messages: [...c.messages, msg] } : c
      )
      casesRef.current = next
      return next
    })
  }, [])

  const setMessageReaction = useCallback(
    (caseId: string, msgId: string, reaction: 'up' | 'down' | undefined) => {
      setCases((prev) => {
        const next = prev.map((c) =>
          c.id === caseId
            ? {
                ...c,
                messages: c.messages.map((m) => {
                  if (m.id !== msgId) return m
                  const nextReaction =
                    reaction === undefined
                      ? undefined
                      : m.reaction === reaction
                      ? undefined
                      : reaction
                  return { ...m, reaction: nextReaction }
                }),
              }
            : c
        )
        casesRef.current = next
        return next
      })
    },
    []
  )

  /**
   * Same output as the `prev.map` / `messages.map` scan this replaces, but the
   * target positions come from an id index instead of a walk, so a streamed
   * token costs a hash lookup rather than one pass per case and per message.
   * The index is carried to the arrays it just produced because a patch never
   * reorders or renames, and it is thrown away whenever it no longer describes
   * the array it is about to be used on.
   */
  const applyMessagePatch = useCallback(
    (caseId: string, msgId: string, patch: Partial<ChatMessage>) => {
      setCases((prev) => {
        let caseLookup = caseLookupRef.current
        if (!caseLookup || caseLookup.array !== prev) {
          caseLookup = { array: prev, index: indexById(prev) }
          caseLookupRef.current = caseLookup
        }
        const caseHits = caseLookup.index.get(caseId)
        if (!caseHits) return prev

        const next = prev.slice()
        // A patch that rewrites `id` invalidates the message index, so it must
        // not be carried forward.
        const keepsIds = patch.id === undefined || patch.id === msgId
        for (const caseAt of caseHits) {
          const target = prev[caseAt]
          let messageLookup = messageLookupRef.current.get(caseId)
          if (!messageLookup || messageLookup.array !== target.messages) {
            messageLookup = {
              array: target.messages,
              index: indexById(target.messages),
            }
          }
          const messages = target.messages.slice()
          const messageHits = messageLookup.index.get(msgId)
          if (messageHits) {
            for (const messageAt of messageHits) {
              messages[messageAt] = { ...messages[messageAt], ...patch }
            }
          }
          next[caseAt] = { ...target, messages }
          if (keepsIds) {
            messageLookupRef.current.set(caseId, {
              array: messages,
              index: messageLookup.index,
            })
          } else {
            messageLookupRef.current.delete(caseId)
          }
        }
        caseLookupRef.current = { array: next, index: caseLookup.index }
        casesRef.current = next
        return next
      })
    },
    []
  )

  const updateMessageContent = useCallback(
    (caseId: string, msgId: string, patch: Partial<ChatMessage>) => {
      streamPatchesRef.current.set(caseId, { msgId, patch })
      if (streamFramesRef.current.has(caseId)) return
      if (typeof requestAnimationFrame !== 'function') {
        const pending = streamPatchesRef.current.get(caseId)
        streamPatchesRef.current.delete(caseId)
        if (pending) applyMessagePatch(caseId, pending.msgId, pending.patch)
        return
      }
      const handle = requestAnimationFrame(() => {
        streamFramesRef.current.delete(caseId)
        const pending = streamPatchesRef.current.get(caseId)
        streamPatchesRef.current.delete(caseId)
        if (pending) applyMessagePatch(caseId, pending.msgId, pending.patch)
      })
      streamFramesRef.current.set(caseId, handle)
    },
    [applyMessagePatch]
  )

  // Final updates must land immediately — drop any coalesced frame still pending.
  const commitMessagePatch = useCallback(
    (caseId: string, msgId: string, patch: Partial<ChatMessage>) => {
      cancelStreamFrame(caseId)
      applyMessagePatch(caseId, msgId, patch)
    },
    [applyMessagePatch, cancelStreamFrame]
  )

  const stopGenerating = useCallback((caseId: string) => {
    abortControllers.current[caseId]?.abort()
    setPendingCases((prev) => ({ ...prev, [caseId]: false }))
  }, [])

  // A user asking for a lawyer ("apply", "need a lawyer", etc.) creates a request
  // that the admin can review and route to advocates from the guidance panel.
  const recordLawyerRequest = useCallback(
    (caseId: string, message: string): LawyerRequest | null => {
      const alreadyOpen = lawyerRequestsRef.current.some(
        (r) => r.caseId === caseId && (r.status === 'NEW' || r.status === 'REVIEWING')
      )
      if (alreadyOpen) return null

      const currentCase = casesRef.current.find((c) => c.id === caseId)
      const request: LawyerRequest = {
        id: `req-${Date.now()}`,
        caseId,
        caseTitle: currentCase?.title || 'New legal chat',
        matter: currentCase?.matter || 'General legal enquiry',
        city: currentCase?.city || 'India',
        userEmail: user?.email || 'guest@local',
        userName: user?.name || 'Guest',
        message: message.trim(),
        status: 'NEW',
        createdAt: new Date().toISOString(),
        assignedAdvocateIds: [],
      }
      const next = [request, ...lawyerRequestsRef.current]
      lawyerRequestsRef.current = next
      setLawyerRequests(next)
      return request
    },
    [user]
  )

  const assignAdvocatesToRequest = useCallback(
    (requestId: string, advocateIds: string[], note?: string) => {
      const next = lawyerRequestsRef.current.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'ROUTED' as const,
              assignedAdvocateIds: advocateIds,
              note: note?.trim() || r.note,
              routedAt: new Date().toISOString(),
            }
          : r
      )
      lawyerRequestsRef.current = next
      setLawyerRequests(next)
    },
    []
  )

  const updateLawyerRequestStatus = useCallback(
    (requestId: string, status: LawyerRequest['status']) => {
      const next = lawyerRequestsRef.current.map((r) =>
        r.id === requestId ? { ...r, status } : r
      )
      lawyerRequestsRef.current = next
      setLawyerRequests(next)
    },
    []
  )

  const addDocumentToCase = useCallback((caseId: string, doc: CaseDocument) => {
    setCases((prev) => {
      const next = prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              documents: [...c.documents, doc],
              whatTheySee: [
                ...c.whatTheySee.filter((w) => !w.startsWith('No phone')),
                doc.name,
                'No phone number or email until you confirm',
              ],
              strengthScore: Math.min(95, c.strengthScore + 4),
            }
          : c
      )
      casesRef.current = next
      return next
    })
  }, [])

  const updateCaseMeta = useCallback((caseId: string, patch: Partial<CaseFile>) => {
    setCases((prev) => {
      const next = prev.map((c) => (c.id === caseId ? { ...c, ...patch } : c))
      casesRef.current = next
      return next
    })
  }, [])

  const sendUserMessage = useCallback(
    async (
      caseId: string,
      text: string,
      overrideHistory?: ChatMessage[],
      options?: { voiceMode?: boolean }
    ): Promise<{ reply: string; aborted?: boolean }> => {
      const clean = text.trim()
      if (!clean) return { reply: '' }

      const currentCase = casesRef.current.find((c) => c.id === caseId)
      const nowTime = new Date().toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })

      const baseMessages = overrideHistory || currentCase?.messages || []
      const scopeCheck = classifyLegalScope(
        clean,
        baseMessages.map((m) => ({ role: m.role, content: m.content }))
      )

      // Smart auto-retitle: if the case still has a generic greeting title, update metadata from the first real legal message
      if (
        currentCase &&
        (currentCase.title === 'New legal chat' || isGreetingOnly(currentCase.title)) &&
        !isGreetingOnly(clean) &&
        scopeCheck.allowed &&
        scopeCheck.category === 'legal'
      ) {
        const meta = inferCaseMeta(clean)
        updateCaseMeta(caseId, {
          title: meta.title,
          city: meta.city,
          matter: meta.matter,
          locationLabel: `${meta.city}, India`,
          amountLabel: meta.amountLabel,
          forum: meta.forum,
          nextStep: meta.nextStep,
          strengthScore: meta.strengthScore,
          strengthLabel: meta.strengthLabel,
        })
      }

      let lastNonCardMsg: ChatMessage | undefined
      for (let i = baseMessages.length - 1; i >= 0; i--) {
        if (baseMessages[i].kind === 'lawyer-request') continue
        lastNonCardMsg = baseMessages[i]
        break
      }

      const lastIsSameUser =
        lastNonCardMsg !== undefined &&
        lastNonCardMsg.role === 'user' &&
        lastNonCardMsg.content === clean

      const historyForApi = (lastIsSameUser
        ? baseMessages.map((m) => ({ role: m.role, content: m.content }))
        : [
            ...baseMessages.map((m) => ({ role: m.role, content: m.content })),
            { role: 'user' as const, content: clean },
          ]
      ).slice(-24) // keep requests small — older turns rarely change the answer

      if (!lastIsSameUser) {
        appendMessage(caseId, {
          id: `msg-u-${Date.now()}`,
          role: 'user',
          content: clean,
          timestamp: `TODAY · ${nowTime.toUpperCase()}`,
        })
      }

      const lawyerRequestConfirmText =
        languageMode === 'Tamil'
          ? 'வழக்கறிஞருக்கான உங்கள் கோரிக்கை பதிவு செய்யப்பட்டுள்ளது. எங்கள் வக்கீல் குழு இந்த வழக்கை ஆய்வு செய்து தகுந்த வழக்கறிஞரை இணைக்கும்.'
          : 'Your request for an advocate has been recorded. The Vakeel team will review this case and route a suitable lawyer from our guidance panel.'

      if (!overrideHistory && detectLawyerRequest(clean)) {
        const request = recordLawyerRequest(caseId, clean)
        if (request) {
          appendMessage(caseId, {
            id: `msg-req-${Date.now()}`,
            role: 'assistant',
            content: lawyerRequestConfirmText,
            timestamp: `TODAY · ${nowTime.toUpperCase()}`,
            kind: 'lawyer-request',
            requestId: request.id,
          })
        }
      }

      // A bare "apply" / "need a lawyer" is handled entirely by the request
      // workflow above — no need to send a non-legal prompt to the model.
      if (!overrideHistory && isLawyerRequestOnly(clean)) {
        return {
          reply: lawyerRequestConfirmText,
        }
      }

      const assistantMsgId = `msg-a-${Date.now()}`
      appendMessage(caseId, {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        timestamp: `TODAY · ${nowTime.toUpperCase()}`,
        modelUsed: selectedModel,
      })

      abortControllers.current[caseId]?.abort()
      const controller = new AbortController()
      abortControllers.current[caseId] = controller

      setPendingCases((prev) => ({ ...prev, [caseId]: true }))
      try {
        const result = await streamVakeelAI(historyForApi, {
          model: selectedModel,
          language: languageMode,
          attachedDocs: currentCase?.documents || [],
          voiceMode: Boolean(options?.voiceMode),
          callbacks: {
            signal: controller.signal,
            onToken: (partial) => {
              updateMessageContent(caseId, assistantMsgId, { content: partial })
            },
          },
        })

        if (result.aborted) {
          // Only this case's slot is dropped — a second case may still be mid-frame.
          cancelStreamFrame(caseId)
          setCases((prev) =>
            prev.map((c) =>
              c.id === caseId
                ? {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantMsgId && !m.content.trim()
                        ? { ...m, content: '*Generation stopped.*' }
                        : m
                    ),
                  }
                : c
            )
          )
          return { reply: '', aborted: true }
        } else {
          commitMessagePatch(caseId, assistantMsgId, {
            content: result.reply,
            citations: result.citations,
            modelUsed: result.modelUsed,
          })
          return { reply: result.reply, aborted: false }
        }
      } finally {
        setPendingCases((prev) => ({ ...prev, [caseId]: false }))
      }
    },
    [
      languageMode,
      selectedModel,
      appendMessage,
      updateCaseMeta,
      updateMessageContent,
      commitMessagePatch,
      cancelStreamFrame,
      recordLawyerRequest,
    ]
  )

  const regenerateLastReply = useCallback(
    async (caseId: string) => {
      const currentCase = casesRef.current.find((c) => c.id === caseId)
      if (!currentCase || pendingCases[caseId]) return
      const msgs = [...currentCase.messages]
      if (msgs.length === 0) return

      let lastUserIdx = -1
      for (let i = msgs.length - 1; i >= 0; i--) {
        if (msgs[i].role === 'user') {
          lastUserIdx = i
          break
        }
      }
      if (lastUserIdx === -1) return
      const lastUser = msgs[lastUserIdx]

      // Preserve kind === 'lawyer-request' system cards and pop only the trailing
      // standard assistant analysis message after the last user prompt.
      let removeIdx = -1
      for (let i = msgs.length - 1; i > lastUserIdx; i--) {
        if (msgs[i].role === 'assistant' && msgs[i].kind !== 'lawyer-request') {
          removeIdx = i
          break
        }
      }
      if (removeIdx !== -1) {
        msgs.splice(removeIdx, 1)
      }

      casesRef.current = casesRef.current.map((c) =>
        c.id === caseId ? { ...c, messages: msgs } : c
      )
      setCases((prev) =>
        prev.map((c) => (c.id === caseId ? { ...c, messages: msgs } : c))
      )
      await sendUserMessage(caseId, lastUser.content, msgs)
    },
    [pendingCases, sendUserMessage]
  )

  // Both halves are memoized, so neither context value changes identity unless
  // something it actually exposes changed. A reply streaming into `cases` no
  // longer churns the identity value, and a login no longer churns the cases one.
  const identityValue = useMemo<IdentityContextValue>(
    () => ({
      user,
      isGuest: !user,
      isAdmin: user?.role === 'admin',
      selectedModel,
      setSelectedModel,
      languageMode,
      setLanguageMode,
      toggleLanguage,
      login,
      loginAsDemo,
      loginAsAdmin,
      signup,
      logout,
      updateProfile,
    }),
    [
      user,
      selectedModel,
      setSelectedModel,
      languageMode,
      setLanguageMode,
      toggleLanguage,
      login,
      loginAsDemo,
      loginAsAdmin,
      signup,
      logout,
      updateProfile,
    ]
  )

  const casesValue = useMemo<CasesContextValue>(
    () => ({
      cases,
      activeCaseId,
      setActiveCaseId,
      createCaseFromPrompt,
      renameCase,
      deleteCase,
      appendMessage,
      setMessageReaction,
      sendUserMessage,
      regenerateLastReply,
      stopGenerating,
      pendingCases,
      addDocumentToCase,
      updateCaseMeta,
      lawyerRequests,
      assignAdvocatesToRequest,
      updateLawyerRequestStatus,
      lawyerApplications,
      submitLawyerApplication,
      updateLawyerApplicationStatus,
      refreshLawyerApplications,
      cloudStatus,
    }),
    [
      cases,
      activeCaseId,
      setActiveCaseId,
      createCaseFromPrompt,
      renameCase,
      deleteCase,
      appendMessage,
      setMessageReaction,
      sendUserMessage,
      regenerateLastReply,
      stopGenerating,
      pendingCases,
      addDocumentToCase,
      updateCaseMeta,
      lawyerRequests,
      assignAdvocatesToRequest,
      updateLawyerRequestStatus,
      lawyerApplications,
      submitLawyerApplication,
      updateLawyerApplicationStatus,
      refreshLawyerApplications,
      cloudStatus,
    ]
  )

  return (
    <IdentityContext.Provider value={identityValue}>
      <CasesContext.Provider value={casesValue}>
        {children}
      </CasesContext.Provider>
    </IdentityContext.Provider>
  )
}

/** Identity half only — never re-renders while a reply streams. */
export function useAuthIdentity(): IdentityContextValue {
  const identity = useContext(IdentityContext)
  if (!identity) throw new Error('useAuth must be used inside AuthProvider')
  return identity
}

/** Cases half only — the half that changes while a reply streams. */
export function useAuthCases(): CasesContextValue {
  const casesValue = useContext(CasesContext)
  if (!casesValue) throw new Error('useAuth must be used inside AuthProvider')
  return casesValue
}

/**
 * Unchanged public surface: the same 36 keys, composed from the two contexts
 * behind one memoized object so no consumer has to move.
 */
export function useAuth(): AuthContextValue {
  const identity = useContext(IdentityContext)
  const casesValue = useContext(CasesContext)
  const value = useMemo<AuthContextValue | null>(
    () => (identity && casesValue ? { ...identity, ...casesValue } : null),
    [identity, casesValue]
  )
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
