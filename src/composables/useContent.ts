import { computed, onScopeDispose, ref } from 'vue'
import { ApiError } from '@/api/client'
import { contentApi } from '@/api/content'
import type { ArticleDetail, ArticleListItem, Category, PageResult, Quote, Tag } from '@/types'

const fallbackArticles: ArticleListItem[] = [
  {
    id: '1', title: '为什么我把智能博客做成了模块化单体', slug: 'why-modular-monolith',
    summary: '边界先于分包：从 common、system、content 到未来能力的依赖方向。', categoryName: '后端', authorName: '砚知管理员', tags: ['Java', 'Spring Boot'], readingMinutes: 7, viewCount: 128, publishedAt: '2026-03-11 09:30:00',
  },
  {
    id: '2', title: 'MyBatis-Plus 3.5.17 的几个真实坑', slug: 'mybatis-plus-3517-notes',
    summary: '从包名重构到 jsqlparser，再到 JDK 23 注解处理器，记录一次真实迁移。', categoryName: '技术', authorName: '砚知管理员', tags: ['MySQL', 'MyBatis-Plus'], readingMinutes: 5, viewCount: 86, publishedAt: '2026-03-10 14:10:00',
  },
  {
    id: '3', title: '从 PostgreSQL 换到 MySQL 的迁移清单', slug: 'postgresql-to-mysql-checklist',
    summary: '方言差异、索引写法、时间类型与自增主键，逐条对照。', categoryName: '技术', authorName: '砚知管理员', tags: ['MySQL', '数据库迁移'], readingMinutes: 6, viewCount: 64, publishedAt: '2026-03-09 11:20:00',
  },
]

const fallbackCategories: Category[] = [
  { id: '1', parentId: '0', name: '技术', slug: 'tech', description: '工程、架构与工具', articleCount: 2, children: [] },
  { id: '2', parentId: '0', name: '后端', slug: 'backend', description: '服务端实践', articleCount: 1, children: [] },
]
const fallbackTags: Tag[] = [
  { id: '1', name: 'Java', slug: 'java', articleCount: 2 },
  { id: '2', name: 'MySQL', slug: 'mysql', articleCount: 2 },
  { id: '3', name: '架构设计', slug: 'architecture', articleCount: 1 },
  { id: '4', name: 'Spring Boot', slug: 'spring-boot', articleCount: 1 },
]
const fallbackQuotes: Quote[] = [
  { id: 'local-1', content: '把时间折进一页纸。', attribution: '砚知' },
  { id: 'local-2', content: '读得慢一点，让思考沉淀。', attribution: '砚知' },
  { id: 'local-3', content: '写下所知，也为未知留白。', attribution: '砚知' },
]

function fallbackPage(query: Record<string, string | number | undefined>): PageResult<ArticleListItem> {
  let rows = [...fallbackArticles]
  if (query.keyword) rows = rows.filter((item) => `${item.title}${item.summary}`.toLowerCase().includes(String(query.keyword).trim().toLowerCase()))
  if (query.categoryId) rows = rows.filter(item => item.categoryName === fallbackCategories.find(category => String(category.id) === String(query.categoryId))?.name)
  if (query.tagId) rows = rows.filter(item => item.tags?.includes(fallbackTags.find(tag => String(tag.id) === String(query.tagId))?.name || ''))
  rows.sort((a, b) => query.orderBy === 'viewCount' ? (b.viewCount || 0) - (a.viewCount || 0) : String(b.publishedAt).localeCompare(String(a.publishedAt)))
  const pageNum = Math.max(1, Number(query.pageNum) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 10))
  return { records: rows.slice((pageNum - 1) * pageSize, pageNum * pageSize), total: rows.length, pageNum, pageSize, pages: Math.ceil(rows.length / pageSize) }
}

const canPreview = (reason: unknown) => reason instanceof ApiError && (reason.status === 0 || reason.status >= 500)

export function useContent() {
  const articles = ref<PageResult<ArticleListItem> | null>(null)
  const categories = ref<Category[]>([])
  const tags = ref<Tag[]>([])
  const quotes = ref<Quote[]>([])
  const loading = ref(false)
  const error = ref('')
  const usingFallback = ref(false)
  let listRequest = 0
  let detailRequest = 0
  onScopeDispose(() => { listRequest++; detailRequest++ })

  const loadHome = async () => {
    loading.value = true
    error.value = ''
    usingFallback.value = false
    try {
      await Promise.all([loadArticles({ pageSize: 10 }), loadTaxonomy(), contentApi.quotes().then(result => { quotes.value = result }).catch(() => { quotes.value = fallbackQuotes })])
    } catch (reason) {
      usingFallback.value = true
      articles.value = fallbackPage({})
      categories.value = fallbackCategories
      tags.value = fallbackTags
      quotes.value = fallbackQuotes
      error.value = reason instanceof ApiError ? reason.message : '内容服务暂时不可用，当前展示离线预览。'
    } finally {
      loading.value = false
    }
  }

  const loadArticles = async (query: Record<string, string | number | undefined> = {}) => {
    const requestId = ++listRequest
    loading.value = true
    error.value = ''
    try {
      const result = await contentApi.articles(query)
      if (requestId !== listRequest) return
      articles.value = result
      usingFallback.value = false
    } catch (reason) {
      if (requestId !== listRequest) return
      usingFallback.value = canPreview(reason)
      articles.value = usingFallback.value ? fallbackPage(query) : null
      error.value = reason instanceof ApiError ? reason.message : '内容服务暂时不可用，当前展示离线预览。'
    } finally {
      if (requestId === listRequest) loading.value = false
    }
  }

  const loadTaxonomy = async () => {
    try {
      const [categoryResult, tagResult] = await Promise.all([contentApi.categories(), contentApi.tags()])
      categories.value = categoryResult
      tags.value = tagResult
    } catch {
      if (!categories.value.length) categories.value = fallbackCategories
      if (!tags.value.length) tags.value = fallbackTags
    }
  }

  const loadArticle = async (slug: string): Promise<ArticleDetail> => {
    const requestId = ++detailRequest
    usingFallback.value = false
    try {
      return await contentApi.article(slug)
    } catch (reason) {
      const item = fallbackArticles.find((article) => article.slug === slug)
      if (item && canPreview(reason)) {
        if (requestId === detailRequest) usingFallback.value = true
        return { ...item, contentMd: `# ${item.title}\n\n${item.summary}\n\n这是离线预览内容。启动 inkos-blog 后端即可查看完整正文。`, contentHtml: '' }
      }
      throw reason
    }
  }

  return { articles, categories, tags, quotes, loading, error, usingFallback, loadHome, loadArticles, loadTaxonomy, loadArticle, fallbackArticles, fallbackCategories, fallbackTags, fallbackQuotes, categoryCount: computed(() => categories.value.length) }
}
