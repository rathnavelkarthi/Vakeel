/**
 * Minimal Supabase REST client.
 *
 * The project already has a Supabase database and a publishable (anon) key.
 * We talk to the PostgREST endpoint directly so the app needs no extra package.
 * Every call fails soft: if the network or the table is unavailable, callers
 * fall back to the local browser copy.
 */

const env = (import.meta as ImportMeta & { env?: Record<string, string> }).env || {}

export const SUPABASE_URL = (
  env.VITE_SUPABASE_URL || 'https://wqblmacbflqeqmfdprhv.supabase.co'
).replace(/\/+$/, '')

export const SUPABASE_ANON_KEY =
  env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_ivVNFrbB3VjnI4uL8AdvvA_KubOVSXc'

export const isCloudConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

function headers(extra: Record<string, string> = {}): Record<string, string> {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
    ...extra,
  }
}

export type CloudResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string }

async function request<T>(
  path: string,
  init: RequestInit = {}
): Promise<CloudResult<T>> {
  if (!isCloudConfigured) {
    return { ok: false, error: 'Supabase is not configured' }
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      ...init,
      signal: controller.signal,
      headers: headers((init.headers as Record<string, string>) || {}),
    })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      return { ok: false, error: text || `HTTP ${res.status}` }
    }
    if (res.status === 204) return { ok: true, data: [] as T }
    const text = await res.text()
    return { ok: true, data: (text ? JSON.parse(text) : []) as T }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error',
    }
  } finally {
    clearTimeout(timer)
  }
}

export function cloudSelect<T>(
  table: string,
  query: string
): Promise<CloudResult<T[]>> {
  return request<T[]>(`${table}?${query}`)
}

export function cloudInsert<T>(
  table: string,
  row: Record<string, unknown>
): Promise<CloudResult<T[]>> {
  return request<T[]>(table, {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(row),
  })
}

export function cloudUpdate<T>(
  table: string,
  filterQuery: string,
  patch: Record<string, unknown>
): Promise<CloudResult<T[]>> {
  return request<T[]>(`${table}?${filterQuery}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(patch),
  })
}

/** Round-trip check used by the admin panel to show the live database state. */
export async function cloudPing(): Promise<boolean> {
  const res = await cloudSelect<{ id: string }>('advocates', 'select=id&limit=1')
  return res.ok
}
