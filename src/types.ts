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
  contentMd?: string | null
  contentHtml?: string | null
  status?: number
  visibility?: number
  aiGenerated?: boolean
  qualityScore?: number | null
  createTime?: string | null
  updateTime?: string | null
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
  user?: Record<string, unknown>
  roles?: string[]
  permissions?: string[]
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
