import { PRACTICE_AREAS, PracticeArea } from '../data/mockData'
import { cloudInsert, cloudSelect, cloudUpdate } from './supabaseRest'

export type LawyerApplicationStatus =
  | 'NEW'
  | 'REVIEWING'
  | 'APPROVED'
  | 'REJECTED'

export interface LawyerApplication {
  id: string
  fullName: string
  email: string
  phone: string
  barCouncilId: string
  city: string
  practiceArea: PracticeArea
  experienceYears: number
  languages: string
  courts: string
  feeAmount: number
  bio: string
  status: LawyerApplicationStatus
  note?: string
  createdAt: string
  reviewedAt?: string
  /** True when the row also reached the Supabase database. */
  synced?: boolean
}

export interface LawyerApplicationInput {
  fullName: string
  email: string
  phone: string
  barCouncilId: string
  city: string
  practiceArea: PracticeArea
  experienceYears: number
  languages: string
  courts: string
  feeAmount: number
  bio: string
}

const STORE_KEY = 'vakeel_lawyer_applications_v1'

/**
 * Capability token for the applicant read-own path. It is deliberately kept out
 * of the application record so the local copy keeps exactly the shape it has
 * always had.
 */
const TOKEN_KEY = 'vakeel_lawyer_application_token_v1'

/** Request header the row-level policy matches on. */
const TOKEN_HEADER = 'x-application-token'

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Token used by the most recent pushApplication() call on this page load. */
let activeToken = ''

/** True for a database row id (and for a well-formed capability token). */
export function isCloudApplicationId(id: string): boolean {
  return UUID_PATTERN.test(id)
}

/** Structural view of the Web Crypto surface we need, without assuming a lib version. */
interface RandomSource {
  randomUUID?: () => string
  getRandomValues?: (array: Uint8Array) => Uint8Array
}

function getRandomSource(): RandomSource | undefined {
  try {
    return (globalThis as unknown as { crypto?: RandomSource }).crypto
  } catch {
    return undefined
  }
}

function formatUuidV4(bytes: Uint8Array): string {
  // Version 4, variant 1.
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  let hex = ''
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0')
  }
  return (
    `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-` +
    `${hex.slice(16, 20)}-${hex.slice(20, 32)}`
  )
}

/**
 * A v4 UUID from the platform CSPRNG. Returns '' when the environment exposes
 * no cryptographic randomness at all, so the caller can stay local-only rather
 * than send a guessable token.
 */
export function createApplicationToken(): string {
  const source = getRandomSource()
  if (source && typeof source.randomUUID === 'function') {
    try {
      const value = source.randomUUID()
      if (typeof value === 'string' && value) return value
    } catch {
      // randomUUID needs a secure context; the byte path below still works.
    }
  }
  if (source && typeof source.getRandomValues === 'function') {
    try {
      return formatUuidV4(source.getRandomValues(new Uint8Array(16)))
    } catch {
      // Fall through to the local-only path.
    }
  }
  return ''
}

/** Token persisted for this browser, so a returning applicant can re-read the row. */
export function readApplicationToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

/** Token of the most recent submission attempt in this page load ('' if none). */
export function lastSubmittedToken(): string {
  return activeToken
}

function writeApplicationToken(token: string) {
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    // Storage can be full or blocked; the request itself still carries the token.
  }
}

export const APPLICATION_STATUS_LABEL: Record<LawyerApplicationStatus, string> = {
  NEW: 'New',
  REVIEWING: 'Reviewing',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
}

export function isPracticeArea(value: string): value is PracticeArea {
  return (PRACTICE_AREAS as string[]).includes(value)
}

export function readLocalApplications(): LawyerApplication[] {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as LawyerApplication[]) : []
  } catch {
    return []
  }
}

export function writeLocalApplications(list: LawyerApplication[]) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(list))
  } catch {
    // Browser storage can be full or blocked; the database copy still holds.
  }
}

interface ApplicationRow {
  id: string
  full_name: string
  email: string
  phone: string
  bar_council_id: string
  city: string
  practice_area: string
  experience_years: number
  languages: string
  courts: string
  fee_amount: number
  bio: string
  status: string
  note: string | null
  created_at: string
  reviewed_at: string | null
  application_token?: string
}

function toStatus(value: string): LawyerApplicationStatus {
  return value === 'REVIEWING' || value === 'APPROVED' || value === 'REJECTED'
    ? value
    : 'NEW'
}

export function rowToApplication(row: ApplicationRow): LawyerApplication {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone || '',
    barCouncilId: row.bar_council_id || '',
    city: row.city || '',
    practiceArea: isPracticeArea(row.practice_area)
      ? row.practice_area
      : 'Housing & Rent',
    experienceYears: Number(row.experience_years) || 0,
    languages: row.languages || '',
    courts: row.courts || '',
    feeAmount: Number(row.fee_amount) || 0,
    bio: row.bio || '',
    status: toStatus(row.status),
    note: row.note || undefined,
    createdAt: row.created_at,
    reviewedAt: row.reviewed_at || undefined,
    synced: true,
  }
}

export function applicationToRow(app: LawyerApplication) {
  return {
    full_name: app.fullName,
    email: app.email,
    phone: app.phone,
    bar_council_id: app.barCouncilId,
    city: app.city,
    practice_area: app.practiceArea,
    experience_years: app.experienceYears,
    languages: app.languages,
    courts: app.courts,
    fee_amount: app.feeAmount,
    bio: app.bio,
    status: app.status,
  }
}

export async function fetchCloudApplications(): Promise<LawyerApplication[]> {
  const res = await cloudSelect<ApplicationRow>(
    'lawyer_applications',
    'select=*&order=created_at.desc&limit=200'
  )
  if (!res.ok) return []
  return res.data.map(rowToApplication)
}

export async function pushApplication(
  app: LawyerApplication
): Promise<LawyerApplication | null> {
  const token = createApplicationToken()
  activeToken = token
  // No CSPRNG: stay on the local copy instead of sending a weak capability.
  if (!token || !isCloudApplicationId(token)) return null
  writeApplicationToken(token)
  const res = await cloudInsert<ApplicationRow>(
    'lawyer_applications',
    { ...applicationToRow(app), application_token: token },
    { headers: { [TOKEN_HEADER]: token } }
  )
  if (!res.ok || res.data.length === 0) return null
  return rowToApplication(res.data[0])
}

/**
 * Read one application back by presenting its capability token. The row is
 * invisible without the matching header, so this is the only way an
 * unauthenticated applicant can see their own submission.
 */
export async function fetchApplicationByToken(
  token: string
): Promise<LawyerApplication | null> {
  if (!token || !isCloudApplicationId(token)) return null
  const res = await cloudSelect<ApplicationRow>(
    'lawyer_applications',
    `select=*&application_token=eq.${encodeURIComponent(token)}&limit=1`,
    { headers: { [TOKEN_HEADER]: token } }
  )
  if (!res.ok || res.data.length === 0) return null
  return rowToApplication(res.data[0])
}

export async function pushStatus(
  id: string,
  status: LawyerApplicationStatus,
  note?: string
): Promise<boolean> {
  // Local ids are not UUIDs; only database rows can be patched.
  if (!isCloudApplicationId(id)) {
    return false
  }
  const res = await cloudUpdate<ApplicationRow>(
    'lawyer_applications',
    `id=eq.${id}`,
    {
      status,
      note: note ?? null,
      reviewed_at: new Date().toISOString(),
    }
  )
  return res.ok
}

/** Merge by id; database rows win so reviewed status is never undone locally. */
export function mergeApplications(
  local: LawyerApplication[],
  cloud: LawyerApplication[]
): LawyerApplication[] {
  const byId = new Map<string, LawyerApplication>()
  for (const app of local) byId.set(app.id, app)
  for (const app of cloud) byId.set(app.id, app)
  return [...byId.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function validateApplication(input: LawyerApplicationInput): Record<string, string> {
  const errors: Record<string, string> = {}
  if (input.fullName.trim().length < 3) errors.fullName = 'Enter your full name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()))
    errors.email = 'Enter a valid email address.'
  if (input.phone.replace(/\D/g, '').length < 10)
    errors.phone = 'Enter a 10-digit phone number.'
  if (input.barCouncilId.trim().length < 4)
    errors.barCouncilId = 'Enter your Bar Council enrolment number.'
  if (input.city.trim().length < 2) errors.city = 'Enter your city.'
  if (input.experienceYears < 0) errors.experienceYears = 'Enter 0 or more years.'
  if (input.bio.trim().length < 40)
    errors.bio = 'Write at least 40 characters about your practice.'
  return errors
}
