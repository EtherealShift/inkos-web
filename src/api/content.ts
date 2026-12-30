import { api } from './client'
import type {
  ArticleDetail, ArticleListItem, Category, CommentCreate, CommentVO, LoginRequest, LoginResult,
  PageResult, PublicStats, Quote, RandomArticleResult, ReactionState, RecentComment, SearchResult, Tag, UserInfo,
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

  // 首页 / 站点数据（失败时由调用方优雅兜底）
  stats: () => api.get<PublicStats>('/api/v1/public/stats'),
  hotArticles: (limit = 8) => api.get<ArticleListItem[]>('/api/v1/public/articles/hot', { limit }),
  randomArticle: () => api.get<RandomArticleResult>('/api/v1/public/articles/random'),
  recentComments: (limit = 8) => api.get<RecentComment[]>('/api/v1/public/comments/recent', { limit }),

  // 我的收藏
  favorites: (query: { pageNum?: number; pageSize?: number } = {}) =>
    api.get<PageResult<ArticleListItem>>('/api/v1/me/favorites', { pageNum: 1, pageSize: 10, ...query }),

  // 文章互动
  reactions: (id: string | number) => api.get<ReactionState>(`/api/v1/public/articles/${encodeURIComponent(id)}/reactions`),
  articleReactions: (id: string | number) => api.get<ReactionState>(`/api/v1/public/articles/${encodeURIComponent(id)}/reactions`),
  like: (id: string | number) => api.post<ReactionState>(`/api/v1/articles/${encodeURIComponent(id)}/like`, {}),
  favorite: (id: string | number) => api.post<ReactionState>(`/api/v1/articles/${encodeURIComponent(id)}/favorite`, {}),
  comments: (id: string | number) => api.get<CommentVO[]>(`/api/v1/public/articles/${id}/comments`),
  addComment: (id: string | number, body: CommentCreate) =>
    api.post<CommentVO>(`/api/v1/public/articles/${id}/comments`, body),
  likeComment: (commentId: string | number) => api.post<boolean>(`/api/v1/comments/${encodeURIComponent(commentId)}/like`, {}),
}

/* ---------- 新接口的规范化与兜底 ---------- */

export function normalizeStats(raw: PublicStats | null | undefined): PublicStats | null {
  if (!raw || typeof raw !== 'object') return null
  const num = (key: string) => {
    for (const candidate of [key, `${key}s`, key === 'articleCount' ? 'articles' : '', key === 'commentCount' ? 'comments' : '', key === 'viewCount' ? 'views' : '', key === 'likeCount' ? 'likes' : '', key === 'categoryCount' ? 'categories' : '', key === 'tagCount' ? 'tags' : '']) {
      if (!candidate) continue
      const value = (raw as Record<string, unknown>)[candidate]
      if (typeof value === 'number' && Number.isFinite(value)) return value
      if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value)
    }
    return undefined
  }
  const next: PublicStats = { ...raw }
  const mapping: [keyof PublicStats, string][] = [
    ['articleCount', 'articleCount'], ['categoryCount', 'categoryCount'], ['tagCount', 'tagCount'], ['commentCount', 'commentCount'],
    ['viewCount', 'viewCount'], ['likeCount', 'likeCount'], ['favoriteCount', 'favoriteCount'], ['authorCount', 'authorCount'], ['wordCount', 'wordCount'],
  ]
  for (const [target, source] of mapping) {
    if (next[target] == null) {
      const value = num(String(source))
      if (value !== undefined) next[target] = value
    }
  }
  return next
}

export function normalizeHotList(raw: unknown): ArticleListItem[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((entry): ArticleListItem | null => {
      if (!entry || typeof entry !== 'object') return null
      const item = entry as Partial<ArticleListItem> & { article?: Partial<ArticleListItem> }
      const merged = item.article && typeof item.article === 'object' ? { ...item.article, ...item } : item
      if (!merged.slug || !merged.title) return null
      return {
        id: merged.id ?? merged.slug,
        title: merged.title,
        slug: merged.slug,
        summary: merged.summary ?? null,
        categoryName: merged.categoryName ?? null,
        authorName: merged.authorName ?? null,
        tags: Array.isArray(merged.tags) ? merged.tags : [],
        readingMinutes: merged.readingMinutes,
        viewCount: merged.viewCount,
        likeCount: merged.likeCount,
        commentCount: merged.commentCount,
        publishedAt: merged.publishedAt ?? null,
      }
    })
    .filter((item): item is ArticleListItem => !!item)
}

export function normalizeRecentComments(raw: unknown): RecentComment[] {
  if (!Array.isArray(raw)) return []
  return (raw as Partial<RecentComment>[])
    .filter(comment => comment && typeof comment === 'object' && typeof comment.content === 'string' && comment.content.trim())
    .map(comment => ({
      id: comment.id ?? Math.random().toString(36).slice(2),
      content: comment.content as string,
      authorName: comment.authorName ?? comment.guestName ?? null,
      guestName: comment.guestName ?? null,
      createTime: comment.createTime ?? null,
      articleTitle: comment.articleTitle ?? comment.title ?? null,
      articleSlug: comment.articleSlug ?? comment.slug ?? null,
      slug: comment.slug ?? null,
      articleId: comment.articleId,
      parentId: comment.parentId ?? null,
    }))
}

export function randomSlugOf(raw: unknown): string {
  if (typeof raw === 'string' && raw.trim()) return raw.trim()
  if (raw && typeof raw === 'object') {
    const value = raw as Record<string, unknown>
    for (const key of ['slug', 'articleSlug', 'data']) {
      const candidate = value[key]
      if (typeof candidate === 'string' && candidate.trim()) return candidate.trim()
    }
  }
  return ''
}
