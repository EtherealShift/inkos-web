export interface ApiResult<T> {
  code: number
  message: string
  data?: T
  timestamp?: number
}

export interface PageResult<T> {
  records: T[]
  total: number
  pageNum: number
  pageSize: number
  pages: number
}

export interface ArticleListItem {
  visibility?: number
  status?: number | null
  updateTime?: string | null
  id: string | number
  title: string
  slug: string
  summary?: string | null
  coverUrl?: string | null
  categoryId?: string | number | null
  categoryName?: string | null
  authorId?: string | number | null
  authorName?: string | null
  tags?: string[]
  viewCount?: number
  likeCount?: number
  commentCount?: number
  readingMinutes?: number
  publishedAt?: string | null
}

export interface ArticleDetail extends ArticleListItem {
  tagIds?: (string | number)[]
  contentMd?: string | null
  contentHtml?: string | null
  visibility?: number
  aiGenerated?: boolean
  qualityScore?: number | null
  createTime?: string | null
}

export interface Category {
  id: string | number
  parentId: string | number
  name: string
  slug: string
  description?: string | null
  sortOrder?: number
  articleCount?: number
  children?: Category[]
}

export interface Tag {
  id: string | number
  name: string
  slug: string
  articleCount?: number
}

export interface Quote {
  headline?: string | null
  description?: string | null
  id: string | number
  content: string
  attribution?: string | null
}

export interface LoginRequest {
  username: string
  password: string
  rememberMe?: boolean
}

export interface LoginResult {
  tokenName: string
  tokenValue: string
  expiresIn: number
}

export interface UserInfo {
  username?: string
  nickname?: string
  user?: Record<string, unknown>
  roles?: string[]
  permissions?: string[]
}

export interface ReactionState {
  likeCount: number
  favoriteCount: number
  commentCount: number
  liked: boolean
  favorited: boolean
}

export interface CommentVO {
  id: string | number
  parentId?: string | number | null
  authorName?: string | null
  guestName?: string | null
  content: string
  likeCount?: number
  liked?: boolean
  createTime?: string | null
  children?: CommentVO[]
}

export interface CommentCreate {
  parentId: string | number | null
  content: string
  guestName: string | null
}

export interface SearchResult {
  article: ArticleListItem
  snippet?: string | null
}

export interface RouterRecord {
  id?: string | number
  parentId?: string | number
  name?: string
  path?: string
  component?: string
  perms?: string
  children?: RouterRecord[]
}

export interface PublicStats {
  articleCount?: number
  categoryCount?: number
  tagCount?: number
  commentCount?: number
  viewCount?: number
  likeCount?: number
  favoriteCount?: number
  wordCount?: number
  totalWords?: number
  authorCount?: number
  latestPublishedAt?: string | null
  updateTime?: string | null
  [key: string]: unknown
}

export interface RandomArticleResult {
  slug?: string
  id?: string | number
  [key: string]: unknown
}

export interface RecentComment extends CommentVO {
  articleId?: string | number
  articleTitle?: string | null
  articleSlug?: string | null
  slug?: string | null
  title?: string | null
}
