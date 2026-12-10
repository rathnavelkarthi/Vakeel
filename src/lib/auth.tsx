import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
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

interface AuthContextValue {
  user: Omit<UserAccount, 'password'> | null
  isGuest: boolean
  isAdmin: boolean
  cases: CaseFile[]
  activeCaseId: string
  setActiveCaseId: (id: string) => void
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

const USERS_KEY = 'vakeel_users_v1'
const SESSION_KEY = 'vakeel_session_v1'
const CASES_KEY = 'vakeel_cases_v2'
const MODEL_KEY = 'vakeel_model_v1'
const LANG_KEY = 'vakeel_lang_v1'
const LAWYER_REQUESTS_KEY = 'vakeel_lawyer_requests_v1'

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

const AuthContext = createContext<AuthContextValue | null>(null)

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

  function setLanguageMode(next: LanguageMode) {
    setLanguageModeState(normalizeLanguageMode(next))
  }

  function toggleLanguage() {
    setLanguageModeState((prev) => (prev === 'English' ? 'Tamil' : 'English'))
  }
  const abortControllers = useRef<Record<string, AbortController>>({})
  const casesRef = useRef(cases)
  casesRef.current = cases
  const lawyerRequestsRef = useRef(lawyerRequests)
  lawyerRequestsRef.current = lawyerRequests
  const lawyerApplicationsRef = useRef(lawyerApplications)
  lawyerApplicationsRef.current = lawyerApplications
  // Streamed tokens arrive far faster than a frame; coalesce them into one React
  // state update per animation frame so long replies don't stall the UI.
  const streamFrameRef = useRef<number | null>(null)
  const streamPatchRef = useRef<{
    caseId: string
    msgId: string
    patch: Partial<ChatMessage>
  } | null>(null)

  useEffect(() => {
    getStoredUsers()
    void refreshLawyerApplications()
    return () => {
      Object.values(abortControllers.current).forEach((c) => c.abort())
      if (streamFrameRef.current !== null) {
        cancelAnimationFrame(streamFrameRef.current)
        streamFrameRef.current = null
      }
      streamPatchRef.current = null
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
    try {
      localStorage.setItem(CASES_KEY, JSON.stringify(cases))
    } catch {
      // ignore
    }
  }, [cases])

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

  function setApplications(next: LawyerApplication[]) {
    lawyerApplicationsRef.current = next
    setLawyerApplications(next)
  }

  /** Pull the shared Supabase copy and merge it with this browser's copy. */
  async function refreshLawyerApplications() {
    const online = await cloudPing()
    setCloudStatus(online ? 'online' : 'offline')
    if (!online) return
    const cloud = await fetchCloudApplications()
    setApplications(mergeApplications(lawyerApplicationsRef.current, cloud))
  }

  async function submitLawyerApplication(input: LawyerApplicationInput) {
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
  }

  function updateLawyerApplicationStatus(
    id: string,
    status: LawyerApplicationStatus,
    note?: string
  ) {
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
  }

  function login(email: string, password: string) {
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
  }

  function loginAsDemo() {
    const users = getStoredUsers()
    const demo = users.find(
      (u) => u.email.toLowerCase() === DEMO_CREDENTIALS.email
    )!
    const { password: _pw, ...safeUser } = demo
    setUser({ ...safeUser, role: safeUser.role || 'user' })
  }

  function loginAsAdmin() {
    const users = getStoredUsers()
    const admin = users.find(
      (u) => u.email.toLowerCase() === ADMIN_CREDENTIALS.email
    )!
    const { password: _pw, ...safeUser } = admin
    setUser({ ...safeUser, role: 'admin' })
  }

  function signup(email: string, password: string) {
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
  }

  function logout() {
    setUser(null)
  }

  function updateProfile(patch: Partial<Omit<UserAccount, 'password' | 'email'>>) {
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
  }

  function createCaseFromPrompt(prompt: string, docs: CaseDocument[] = []): CaseFile {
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
  }

  function renameCase(caseId: string, title: string) {
    const clean = title.trim()
    if (!clean) return
    setCases((prev) => {
      const next = prev.map((c) => (c.id === caseId ? { ...c, title: clean } : c))
      casesRef.current = next
      return next
    })
  }

  function deleteCase(caseId: string) {
    abortControllers.current[caseId]?.abort()
    setCases((prev) => {
      const filtered = prev.filter((c) => c.id !== caseId)
      const next = filtered.length > 0 ? filtered : INITIAL_CASES
      casesRef.current = next
      if (activeCaseId === caseId) {
        setActiveCaseId(next[0].id)
      }
      return next
    })
  }

  function appendMessage(caseId: string, msg: ChatMessage) {
    setCases((prev) => {
      const next = prev.map((c) =>
        c.id === caseId ? { ...c, messages: [...c.messages, msg] } : c
      )
      casesRef.current = next
      return next
    })
  }

  function setMessageReaction(
    caseId: string,
    msgId: string,
    reaction: 'up' | 'down' | undefined
  ) {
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
  }

  function applyMessagePatch(
    caseId: string,
    msgId: string,
    patch: Partial<ChatMessage>
  ) {
    setCases((prev) => {
      const next = prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === msgId ? { ...m, ...patch } : m
              ),
            }
          : c
      )
      casesRef.current = next
      return next
    })
  }

  function updateMessageContent(
    caseId: string,
    msgId: string,
    patch: Partial<ChatMessage>
  ) {
    streamPatchRef.current = { caseId, msgId, patch }
    if (streamFrameRef.current !== null) return
    if (typeof requestAnimationFrame !== 'function') {
      const pending = streamPatchRef.current
      streamPatchRef.current = null
      if (pending) applyMessagePatch(pending.caseId, pending.msgId, pending.patch)
      return
    }
    streamFrameRef.current = requestAnimationFrame(() => {
      streamFrameRef.current = null
      const pending = streamPatchRef.current
      streamPatchRef.current = null
      if (pending) applyMessagePatch(pending.caseId, pending.msgId, pending.patch)
    })
  }

  // Final updates must land immediately — drop any coalesced frame still pending.
  function commitMessagePatch(
    caseId: string,
    msgId: string,
    patch: Partial<ChatMessage>
  ) {
    if (streamFrameRef.current !== null) {
      cancelAnimationFrame(streamFrameRef.current)
      streamFrameRef.current = null
    }
    streamPatchRef.current = null
    applyMessagePatch(caseId, msgId, patch)
  }

  function stopGenerating(caseId: string) {
    abortControllers.current[caseId]?.abort()
    setPendingCases((prev) => ({ ...prev, [caseId]: false }))
  }

  // A user asking for a lawyer ("apply", "need a lawyer", etc.) creates a request
  // that the admin can review and route to advocates from the guidance panel.
  function recordLawyerRequest(caseId: string, message: string): LawyerRequest | null {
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
  }

  function assignAdvocatesToRequest(
    requestId: string,
    advocateIds: string[],
    note?: string
  ) {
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
  }

  function updateLawyerRequestStatus(
    requestId: string,
    status: LawyerRequest['status']
  ) {
    const next = lawyerRequestsRef.current.map((r) =>
      r.id === requestId ? { ...r, status } : r
    )
    lawyerRequestsRef.current = next
    setLawyerRequests(next)
  }

  async function sendUserMessage(
    caseId: string,
    text: string,
    overrideHistory?: ChatMessage[],
    options?: { voiceMode?: boolean }
  ): Promise<{ reply: string; aborted?: boolean }> {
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
        if (streamFrameRef.current !== null) {
          cancelAnimationFrame(streamFrameRef.current)
          streamFrameRef.current = null
        }
        streamPatchRef.current = null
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
  }

  async function regenerateLastReply(caseId: string) {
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
  }

  function addDocumentToCase(caseId: string, doc: CaseDocument) {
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
  }

  function updateCaseMeta(caseId: string, patch: Partial<CaseFile>) {
    setCases((prev) => {
      const next = prev.map((c) => (c.id === caseId ? { ...c, ...patch } : c))
      casesRef.current = next
      return next
    })
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isGuest: !user,
        isAdmin: user?.role === 'admin',
        cases,
        activeCaseId,
        setActiveCaseId,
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
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
