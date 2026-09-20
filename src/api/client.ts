import type { ApiResult } from '@/types'
import { session } from '@/lib/session'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

export class ApiError extends Error {
  status: number
  code?: number
  requestId?: string

  constructor(message: string, status = 0, code?: number, requestId?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.requestId = requestId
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
  const isLogin = path === '/api/v1/auth/login'
  const token = isLogin ? '' : session.getToken()
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let response: Response
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 12000)
  try {
    response = await fetch(buildUrl(path, query), { ...options, headers, signal: controller.signal })
    const payload = (await response.json().catch(() => null)) as ApiResult<T> | null
    if (controller.signal.aborted) throw new ApiError('内容服务响应超时，请稍后重试。')
    if (!response.ok || !payload || payload.code !== 200) {
      const expired = response.status === 401 || payload?.code === 401
      if (expired && !isLogin && session.getToken() === token) {
        session.clear()
        window.dispatchEvent(new Event('inkos:session-expired'))
      }
      const message = payload?.message || (response.status === 403
        ? '访问被拒绝，请检查访问权限或站点来源配置。'
        : expired ? (isLogin ? '账号或密码不正确，请重新输入。' : '登录已过期，请重新登录。')
        : response.status >= 500 ? '内容服务暂时不可用，请稍后重试。'
        : !payload ? '服务返回了无法识别的响应，请稍后重试。' : `请求失败（${response.status}）`)
      throw new ApiError(message, response.status, payload?.code, response.headers.get('X-Request-Id') || undefined)
    }
    return payload.data as T
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (controller.signal.aborted) throw new ApiError('内容服务响应超时，请稍后重试。', 0, 0)
    throw new ApiError('暂时无法连接内容服务，请检查后端是否已启动。', 0, 0)
  } finally {
    window.clearTimeout(timeout)
  }
}

export const api = {
  put<T>(path: string, body?: unknown) {
    return request<T>(path, { method: 'PUT', body: body === undefined ? undefined : JSON.stringify(body) })
  },
  delete<T>(path: string) { return request<T>(path, { method: 'DELETE' }) },
  get<T>(path: string, query?: Record<string, string | number | boolean | null | undefined>) {
    return request<T>(path, {}, query)
  },
  post<T>(path: string, body: unknown) {
    return request<T>(path, { method: 'POST', body: JSON.stringify(body) })
  },
}
