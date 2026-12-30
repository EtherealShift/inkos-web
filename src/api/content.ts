import { api } from './client'
import type {
  ArticleDetail, ArticleListItem, Category, CommentCreate, CommentVO, LoginRequest, LoginResult,
  PageResult, Quote, ReactionState, SearchResult, Tag, UserInfo,
} from '@/types'

export const contentApi = {
  ping: () => api.get<{ application: string; status: string; time: string }>('/api/v1/public/ping'),
  articles: (query: Record<string, string | number | undefined> = {}) =>
    api.get<PageResult<ArticleListItem>>('/api/v1/public/articles', { pageNum: 1, pageSize: 10, ...query }),
  article: (slug: string) => api.get<ArticleDetail>(`/api/v1/public/articles/${encodeURIComponent(slug)}`),
  related: (id: string | number) => api.get<ArticleListItem[]>(`/api/v1/public/articles/${id}/related`, { limit: 4 }),
  search: (query: { keyword: string; pageNum?: number; pageSize?: number }) =>
    api.get<PageResult<SearchResult>>('/api/v1/public/search', { pageNum: 1, pageSize: 10, ...query }),
  categories: () => api.get<Category[]>('/api/v1/public/categories'),
  tags: () => api.get<Tag[]>('/api/v1/public/tags'),
  quotes: (limit = 8) => api.get<Quote[]>('/api/v1/public/quotes', { limit }),
  login: (body: LoginRequest) => api.post<LoginResult>('/api/v1/auth/login', body),
  logout: () => api.post<void>('/api/v1/auth/logout', {}),
  userInfo: () => api.get<UserInfo>('/api/v1/auth/info'),
  adminArticle: (id: string | number) => api.get<ArticleDetail>(`/api/v1/admin/articles/${encodeURIComponent(id)}`),
  adminArticles: (query: Record<string, string | number | undefined> = {}) =>
    api.get<PageResult<ArticleListItem>>('/api/v1/admin/articles', { pageNum: 1, pageSize: 10, ...query }),

  // 我的收藏
  favorites: (query: { pageNum?: number; pageSize?: number } = {}) =>
    api.get<PageResult<ArticleListItem>>('/api/v1/me/favorites', { pageNum: 1, pageSize: 10, ...query }),

  // 文章互动
  reactions: (id: string | number) => api.get<ReactionState>(`/api/v1/public/articles/${encodeURIComponent(id)}/reactions`),
  like: (id: string | number) => api.post<ReactionState>(`/api/v1/articles/${encodeURIComponent(id)}/like`, {}),
  favorite: (id: string | number) => api.post<ReactionState>(`/api/v1/articles/${encodeURIComponent(id)}/favorite`, {}),
  comments: (id: string | number) => api.get<CommentVO[]>(`/api/v1/public/articles/${encodeURIComponent(id)}/comments`),
  addComment: (id: string | number, body: CommentCreate) =>
    api.post<CommentVO>(`/api/v1/public/articles/${encodeURIComponent(id)}/comments`, body),
  likeComment: (commentId: string | number) => api.post<boolean>(`/api/v1/comments/${encodeURIComponent(commentId)}/like`, {}),
}
