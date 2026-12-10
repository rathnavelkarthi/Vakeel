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
  const res = await cloudInsert<ApplicationRow>(
    'lawyer_applications',
    applicationToRow(app)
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
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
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
