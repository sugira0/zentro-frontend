let refreshing: Promise<boolean> | null = null
const portal = () => window.location.pathname.startsWith('/superadmin') ? 'superadmin' : 'business'
// Empty when the frontend is served by the same origin as the API (the default
// deployment shape) — fetch() defaults to same-origin credentials there, which
// is correct. Set only when the frontend is deployed on a separate host from
// the backend; 'include' is required for the auth cookie to be sent cross-site.
const API_BASE = import.meta.env.VITE_API_BASE_URL || ''
const request = (path: string, init: RequestInit = {}) => fetch(`${API_BASE}${path}`, {
  ...init,
  credentials: API_BASE ? 'include' : 'same-origin',
  headers: { 'x-zentro-portal': portal(), ...(init.headers || {}) },
})
async function withRefresh(path: string, init?: RequestInit) {
  let response = await request(path, init)
  if (response.status === 401 && !path.startsWith('/api/auth/')) {
    refreshing ||= request('/api/auth/refresh', { method: 'POST' }).then(r => r.ok).finally(() => { refreshing = null })
    if (await refreshing) response = await request(path, init)
    else window.dispatchEvent(new CustomEvent('zentro:session-expired'))
  }
  return response
}
export async function getJson<T>(path: string): Promise<T> {
  const response = await withRefresh(path)
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || `Request failed (${response.status})`)
  return result as T
}

export async function sendJson<T = any>(path: string, method: 'POST' | 'PATCH' | 'DELETE', data: unknown = {}): Promise<T> {
  const response = await withRefresh(path, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || `Request failed (${response.status})`)
  return result as T
}

export const formatMoney = (value: number) => new Intl.NumberFormat('en-RW', {
  style: 'currency', currency: 'RWF', maximumFractionDigits: 0,
}).format(value)
