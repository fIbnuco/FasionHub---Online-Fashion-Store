import type { ApiErrorBody } from '@/types'

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''
const MUTATIONS = new Set(['POST', 'PATCH', 'PUT', 'DELETE'])

let csrfToken: string | null = null

export class ApiRequestError extends Error {
  status: number
  code: string
  details: Record<string, string | number>

  constructor(status: number, body: ApiErrorBody) {
    super(body.error?.message ?? 'Permintaan gagal.')
    this.status = status
    this.code = body.error?.code ?? 'UNKNOWN_ERROR'
    this.details = body.error?.details ?? {}
  }
}

export async function ensureCsrf(force = false): Promise<string> {
  if (csrfToken && !force) return csrfToken
  const response = await fetch(`${BASE_URL}/api/auth/csrf`, { credentials: 'include' })
  if (!response.ok) throw new Error('Gagal mengambil token keamanan.')
  const data = (await response.json()) as { csrf_token: string }
  csrfToken = data.csrf_token
  return csrfToken
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase()
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (MUTATIONS.has(method)) headers.set('X-CSRF-Token', await ensureCsrf())

  const send = () =>
    fetch(`${BASE_URL}${path}`, {
      ...init,
      method,
      headers,
      credentials: 'include',
    })

  let response = await send()
  if (response.status === 403) {
    const probe = (await response.clone().json().catch(() => null)) as ApiErrorBody | null
    if (probe?.error?.code === 'CSRF_INVALID') {
      headers.set('X-CSRF-Token', await ensureCsrf(true))
      response = await send()
    }
  }

  const payload = (await response.json().catch(() => null)) as T | ApiErrorBody | null
  if (!response.ok) {
    throw new ApiRequestError(response.status, (payload as ApiErrorBody) ?? {
      error: { code: 'NETWORK_ERROR', message: 'Respons tidak dikenali.', details: {} },
    })
  }
  return payload as T
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}
