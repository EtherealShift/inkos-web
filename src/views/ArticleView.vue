<script setup lang="ts">
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { onMounted, onScopeDispose, watch } from 'vue'
import { useRoute } from 'vue-router'
import ArticleComments from '@/components/ArticleComments.vue'
import ArticleReaderTools from '@/components/ArticleReaderTools.vue'
import ArticleToc from '@/components/ArticleToc.vue'
import ArticleActions from '@/components/ArticleActions.vue'
import ArticleCard from '@/components/ArticleCard.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import ReadingProgress from '@/components/ReadingProgress.vue'
import { contentApi } from '@/api/content'
import { useContent } from '@/composables/useContent'
import { readerSettings } from '@/composables/useReader'
import { formatDate } from '@/lib/format'
import type { ArticleDetail, ArticleListItem, ReactionState } from '@/types'
import { NButton, NDivider, NTag } from 'naive-ui'
import { ArrowLeft, Eye, MessageCircle, Heart } from 'lucide-vue-next'
import { RouterLink } from 'vue-router'
import { ref, computed } from 'vue'

const route = useRoute()
const { loadArticle, usingFallback } = useContent()
const article = ref<ArticleDetail | null>(null)
const related = ref<ArticleListItem[]>([])
const loading = ref(true)
const error = ref('')
const reactions = ref<ReactionState>({ likeCount: 0, favoriteCount: 0, commentCount: 0, liked: false, favorited: false })
let requestId = 0
onScopeDispose(() => { requestId++ })

const renderContent = computed(() => {
  if (!article.value) return ''
  return DOMPurify.sanitize(article.value.contentMd ? marked.parse(article.value.contentMd) as string : article.value.contentHtml || '')
})
const prefixedContent = computed(() => `${readerSettings.paperTone.value}${renderContent.value}`)
const dateLabel = computed(() => formatDate(article.value?.publishedAt, 'long'))

const fetchArticle = async () => {
  const current = ++requestId
  loading.value = true; error.value = ''; article.value = null; related.value = []
  try {
    const result = await loadArticle(String(route.params.slug))
    if (current !== requestId) return
    article.value = result
    const [relatedResult, reactionResult] = await Promise.all([
      usingFallback.value ? Promise.resolve([]) : contentApi.related(result.id).catch(() => []),
      contentApi.reactions(result.id).catch(() => null),
    ])
    if (current !== requestId) return
    related.value = relatedResult
    reactions.value = reactionResult || { likeCount: 0, favoriteCount: 0, commentCount: 0, liked: false, favorited: false }
  } catch (reason) {
    if (current !== requestId) return
    error.value = reason instanceof Error ? reason.message : '文章无法打开。'
  } finally { if (current === requestId) loading.value = false }
}
const onReaction = (next: ReactionState) => { reactions.value = next }
// Comment count comes from the comment tree once loaded; keep the server count until then.
const onCommentCount = (value: number) => { reactions.value = { ...reactions.value, commentCount: value } }
watch(() => route.params.slug, fetchArticle)
onMounted(fetchArticle)
</script>

<template>
  <div v-if="article" class="article-page" :style="readerSettings.style.value" :data-paper="readerSettings.paperTone.value">
    <ReadingProgress />
    <header class="article-hero">
      <div class="page-width article-hero__inner">
        <RouterLink to="/archive" class="back-link"><ArrowLeft :size="15" aria-hidden="true" /> 返回档案</RouterLink>
        <div class="article-hero__meta">
          <span class="article-hero__category">{{ article.categoryName || '未分类' }}</span>
          <span>{{ dateLabel }}</span>
          <span>{{ article.readingMinutes || 1 }} 分钟阅读</span>
        </div>
        <h1>{{ article.title }}</h1>
        <p v-if="article.summary" class="article-hero__summary">{{ article.summary }}</p>
        <div class="article-hero__byline">
          <span class="article-hero__author"><span class="seal seal--sm" aria-hidden="true">砚</span> {{ article.authorName || '砚知作者' }}</span>
          <span class="article-hero__stats"><Eye :size="14" aria-hidden="true" /> {{ article.viewCount || 0 }} 阅读 <span><Heart :size="14" aria-hidden="true" /> {{ reactions.likeCount }} 喜欢</span> <span><MessageCircle :size="14" aria-hidden="true" /> {{ reactions.commentCount }} 评论</span></span>
        </div>
        <div v-if="article.tags?.length" class="article-hero__tags">
          <n-tag v-for="tag in article.tags" :key="tag" size="small" :bordered="false" round>#{{ tag }}</n-tag>
        </div>
      </div>
    </header>

    <p v-if="usingFallback" class="page-width service-notice" role="status">这是示例文章，连接内容服务后可阅读完整正文。</p>

    <div class="page-width article-layout">
      <aside class="article-aside" aria-label="阅读工具">
        <ArticleToc :html="prefixedContent" :prefix="readerSettings.paperTone.value" />
        <ArticleReaderTools />
      </aside>
      <article class="article-content" v-html="renderContent"></article>
    </div>

    <div class="page-width article-interactions">
      <ArticleActions :article-id="article.id" :reactions="reactions" @change="onReaction" />
    </div>

    <div class="page-width article-comments">
      <ArticleComments :article-id="article.id" @count="onCommentCount" />
    </div>

    <section v-if="related.length" class="page-width related-section">
      <n-divider title-placement="left"><span class="divider-title">延伸阅读</span></n-divider>
      <div class="related-list">
        <ArticleCard v-for="(item, index) in related" :key="item.id" :article="item" :index="index" />
      </div>
      <div class="article-prev-next">
        <n-button quaternary @click="$router.push('/archive')"><template #icon><ArrowLeft :size="15" /></template>回到文章档案</n-button>
      </div>
    </section>
  </div>
  <div v-else-if="loading" class="page-width article-loading"><LoadingState :rows="5" /></div>
  <div v-else class="page-width article-loading"><ErrorState :message="error" @retry="fetchArticle" /></div>
</template>
