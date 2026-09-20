import { api } from './client'
import type { ArticleDetail, ArticleListItem, Category, LoginRequest, LoginResult, PageResult, Quote, Tag, UserInfo } from '@/types'

export const contentApi = {
  ping: () => api.get<{ application: string; status: string; time: string }>('/api/v1/public/ping'),
  articles: (query: Record<string, string | number | undefined> = {}) =>
    api.get<PageResult<ArticleListItem>>('/api/v1/public/articles', { pageNum: 1, pageSize: 10, ...query }),
  article: (slug: string) => api.get<ArticleDetail>(`/api/v1/public/articles/${encodeURIComponent(slug)}`),
  related: (id: string | number) => api.get<ArticleListItem[]>(`/api/v1/public/articles/${id}/related`, { limit: 4 }),
  categories: () => api.get<Category[]>('/api/v1/public/categories'),
  tags: () => api.get<Tag[]>('/api/v1/public/tags'),
  quotes: (limit = 8) => api.get<Quote[]>('/api/v1/public/quotes', { limit }),
  login: (body: LoginRequest) => api.post<LoginResult>('/api/v1/auth/login', body),
  logout: () => api.post<void>('/api/v1/auth/logout', {}),
  userInfo: () => api.get<UserInfo>('/api/v1/auth/info'),
  adminArticle: (id: string | number) => api.get<ArticleDetail>(`/api/v1/admin/articles/${encodeURIComponent(id)}`),
  adminArticles: (query: Record<string, string | number | undefined> = {}) =>
    api.get<PageResult<ArticleListItem>>('/api/v1/admin/articles', { pageNum: 1, pageSize: 10, ...query }),
}
