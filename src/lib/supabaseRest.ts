/**
 * Minimal Supabase REST client.
 *
 * The project already has a Supabase database and a publishable (anon) key.
 * Both the project URL and the key are read from `VITE_SUPABASE_URL` and
 * `VITE_SUPABASE_ANON_KEY` — there is no bundled fallback, so a build without
 * them simply runs against the local browser copy.
 * We talk to the PostgREST endpoint directly so the app needs no extra package.
 * Every call fails soft: if the network or the table is unavailable, callers
 * fall back to the local browser copy.
 */

const env = (import.meta as ImportMeta & { env?: Record<string, string> }).env || {}

export const SUPABASE_URL = (env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')

export const SUPABASE_ANON_KEY = env.VITE_SUPABASE_ANON_KEY || ''

export const isCloudConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

if (!isCloudConfigured && (env as Record<string, unknown>).DEV) {
  console.warn(
    '[supabase] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set — cloud sync is off and the app is using local data.'
  )
}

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

/**
 * Optional per-call extras. Callers that pass nothing keep the previous
 * behaviour byte for byte.
 */
export interface CloudRequestOptions {
  /**
   * Extra request headers merged over the default PostgREST headers. Used by
   * the applicant read-own path, which must present a capability token on the
   * request itself for the row to be visible.
   */
  headers?: Record<string, string>
}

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
  query: string,
  options: CloudRequestOptions = {}
): Promise<CloudResult<T[]>> {
  return request<T[]>(`${table}?${query}`, { headers: options.headers })
}

export function cloudInsert<T>(
  table: string,
  row: Record<string, unknown>,
  options: CloudRequestOptions = {}
): Promise<CloudResult<T[]>> {
  return request<T[]>(table, {
    method: 'POST',
    headers: { Prefer: 'return=representation', ...(options.headers || {}) },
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
