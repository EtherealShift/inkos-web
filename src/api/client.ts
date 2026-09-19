import type { ApiResult } from '@/types'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

export class ApiError extends Error {
  status: number
  code?: number

  constructor(message: string, status = 0, code?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

function buildUrl(path: string, query?: Record<string, string | number | boolean | null | undefined>) {
  const url = new URL(`${API_BASE_URL}${path}`, window.location.origin)
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value))
    }
  })
  return url.toString()
}

async function request<T>(path: string, options: RequestInit = {}, query?: Record<string, string | number | boolean | null | undefined>): Promise<T> {
  const token = localStorage.getItem('inkos_token')
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let response: Response
  try {
    response = await fetch(buildUrl(path, query), { ...options, headers })
  } catch (error) {
    throw new ApiError('暂时无法连接内容服务，请检查后端是否已启动。', 0, 0)
  }

  const payload = (await response.json().catch(() => null)) as ApiResult<T> | null
  if (!response.ok || !payload || payload.code !== 200) {
    if (response.status === 401) localStorage.removeItem('inkos_token')
    throw new ApiError(payload?.message || `请求失败（${response.status}）`, response.status, payload?.code)
  }
  return payload.data as T
}

export const api = {
  get<T>(path: string, query?: Record<string, string | number | boolean | null | undefined>) {
    return request<T>(path, {}, query)
  },
  post<T>(path: string, body: unknown) {
    return request<T>(path, { method: 'POST', body: JSON.stringify(body) })
  },
}
