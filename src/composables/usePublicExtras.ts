/**
 * 首页 / 文章页的“增强数据”：站点数据条、热门榜、最近评论、随机读。
 * 新接口可能不存在或暂不可用 —— 任何失败都只返回“空 / null”，绝不抛错、不白屏。
 */
import { ref } from 'vue'
import { contentApi, normalizeHotList, normalizeRecentComments, normalizeStats, randomSlugOf } from '@/api/content'
import type { ArticleListItem, PublicStats, RandomArticleResult, RecentComment } from '@/types'

export function usePublicExtras() {
  const stats = ref<PublicStats | null>(null)
  const statsLoading = ref(false)
  const statsReady = ref(false)

  const hot = ref<ArticleListItem[]>([])
  const hotLoading = ref(false)
  const hotReady = ref(false)

  const recentComments = ref<RecentComment[]>([])
  const recentLoading = ref(false)
  const recentReady = ref(false)

  const randomBusy = ref(false)
  let randomSequence = 0

  const loadStats = async () => {
    if (statsLoading.value) return
    statsLoading.value = true
    try {
      const result = await contentApi.stats()
      stats.value = normalizeStats(result) || null
    } catch {
      stats.value = null
    } finally {
      statsLoading.value = false
      statsReady.value = true
    }
  }

  const loadHot = async (limit = 8) => {
    if (hotLoading.value) return
    hotLoading.value = true
    try {
      hot.value = normalizeHotList(await contentApi.hotArticles(limit)).slice(0, limit)
    } catch {
      hot.value = []
    } finally {
      hotLoading.value = false
      hotReady.value = true
    }
  }

  const loadRecentComments = async (limit = 6) => {
    if (recentLoading.value) return
    recentLoading.value = true
    try {
      recentComments.value = normalizeRecentComments(await contentApi.recentComments(limit)).slice(0, limit)
    } catch {
      recentComments.value = []
    } finally {
      recentLoading.value = false
      recentReady.value = true
    }
  }

  const loadAll = () => { void loadStats(); void loadHot(); void loadRecentComments() }

  /** 随机读一篇：返回可跳转的 slug；接口不可用时返回空字符串。 */
  const fetchRandomSlug = async (): Promise<string> => {
    if (randomBusy.value) return ''
    randomBusy.value = true
    const current = ++randomSequence
    try {
      const result = await contentApi.randomArticle() as RandomArticleResult
      const slug = randomSlugOf(result)
      return current === randomSequence ? slug : ''
    } catch {
      return ''
    } finally {
      if (current === randomSequence) randomBusy.value = false
    }
  }

  return {
    stats, statsLoading, statsReady, hot, hotLoading, hotReady, recentComments, recentLoading, recentReady,
    randomBusy, loadStats, loadHot, loadRecentComments, loadAll, fetchRandomSlug,
  }
}
