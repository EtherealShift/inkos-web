<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowUpRight, Feather, FileText, MessageCircle, Quote as QuoteIcon, Tags, Eye, LayoutGrid } from '@lucide/vue'
import { contentApi, normalizeStats } from '@/api/content'
import InkLandscape from '@/components/InkLandscape.vue'
import LoadingState from '@/components/LoadingState.vue'
import PaperSuimoArt from '@/components/PaperSuimoArt.vue'
import { formatNumber } from '@/lib/ink'
import type { PublicStats, Quote } from '@/types'

const stats = ref<PublicStats | null>(null)
const statsFailed = ref(false)
const quotes = ref<Quote[]>([])
const loading = ref(true)

const pick = (key: string) => {
  const value = stats.value?.[key]
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

const statCards = computed(() => {
  const s = stats.value || {}
  const has = (key: keyof PublicStats) => typeof s[key] === 'number' && Number.isFinite(Number(s[key]))
  const items = [
    { label: '文章', key: 'articleCount' as const, icon: FileText, hint: '落笔成文' },
    { label: '评论', key: 'commentCount' as const, icon: MessageCircle, hint: '字里相逢' },
    { label: '浏览', key: 'viewCount' as const, icon: Eye, hint: '被读过的次数' },
    { label: '点赞', key: 'likeCount' as const, icon: Feather, hint: '被喜欢的心意' },
    { label: '分类', key: 'categoryCount' as const, icon: LayoutGrid, hint: '按类索引' },
    { label: '标签', key: 'tagCount' as const, icon: Tags, hint: '暗线相连' },
  ]
  return items.map(item => ({ ...item, value: has(item.key) ? Number(s[item.key]) : 0, hasValue: has(item.key) }))
})

onMounted(async () => {
  const [statsResult, quoteResult] = await Promise.allSettled([contentApi.stats(), contentApi.quotes(8)])
  if (statsResult.status === 'fulfilled') {
    stats.value = normalizeStats(statsResult.value)
    statsFailed.value = !stats.value
  } else {
    statsFailed.value = true
  }
  quotes.value = quoteResult.status === 'fulfilled' ? quoteResult.value || [] : []
  loading.value = false
})

const features = [
  { title: '以字为舟', text: '记录技术的推敲、阅读的回响与生活里的片刻，不追逐流量，只在意每一次思考是否被妥帖安放。' },
  { title: '以砚为知', text: '砚台盛墨，也盛下所得。这里收藏一份又一份写下来的答案，以及尚未写完的问题。' },
  { title: '以静为美', text: '宣纸、墨色与留白，页面只留下最必要的东西，让阅读回到文字本身。' },
]
const selectedQuotes = computed(() => quotes.value.slice(0, 4))
</script>

<template>
  <div class="about-page">
    <section class="about-hero ink-tone" data-tone="wall">
      <PaperSuimoArt class="paper-suimo paper-suimo--hero"></PaperSuimoArt>
      <div class="page-width about-hero__inner">
        <div class="about-hero__copy">
          <span class="about-hero__eyebrow">05 — ABOUT · 砚知</span>
          <h1>关于<em>砚知</em></h1>
          <p>砚知，一方砚台，几页闲思。这里记录技术的推敲、阅读的回响与生活里的片刻，写下所知，也为未知留白。</p>
          <div class="about-hero__actions">
            <RouterLink to="/archive" class="btn-primary-link magnet">开始阅读 <ArrowUpRight :size="16" aria-hidden="true" /></RouterLink>
            <RouterLink to="/search" class="btn-outline-link magnet">搜索文章</RouterLink>
          </div>
        </div>
        <div class="about-hero__art" aria-hidden="true">
          <span class="title-slip about-hero__slip">一方砚台</span>
          <span class="seal about-hero__seal">知</span>
          <InkLandscape variant="panel" />
        </div>
      </div>
    </section>

    <section class="page-width about-stats" aria-label="站点统计">
      <header class="section-heading">
        <div>
          <p class="section-heading__eyebrow">01 — DATA</p>
          <h2>这些年的落墨</h2>
          <p>来自内容服务的实时统计，空闲时也只展示已有数据。</p>
        </div>
      </header>
      <LoadingState v-if="loading" :rows="1" />
      <p v-else-if="statsFailed || !stats" class="about-stats__fallback">站点数据暂时取不到，稍后再来看看。</p>
      <div v-else class="stat-grid about-stat-grid">
        <article v-for="item in statCards" :key="item.label" class="stat-card card-press" :class="{ 'is-empty': !item.hasValue }">
          <span class="stat-card__icon"><component :is="item.icon" :size="20" aria-hidden="true" /></span>
          <div class="stat-card__body">
            <span class="stat-card__label">{{ item.label }}</span>
            <strong class="stat-card__value">{{ item.hasValue ? formatNumber(item.value) : '—' }}</strong>
            <small class="stat-card__hint">{{ item.hint }}</small>
          </div>
        </article>
      </div>
    </section>

    <section class="page-width about-features" aria-labelledby="about-features-title">
      <div class="section-heading">
        <div>
          <p class="section-heading__eyebrow">02 — MANIFESTO</p>
          <h2 id="about-features-title">为何名为砚知</h2>
        </div>
        <span class="title-slip" aria-hidden="true">名砚知</span>
      </div>
      <div class="feature-grid">
        <article v-for="(feature, index) in features" :key="feature.title" class="feature-card card-press">
          <span class="feature-card__index" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
          <h3>{{ feature.title }}</h3>
          <p>{{ feature.text }}</p>
        </article>
      </div>
    </section>

    <section class="page-width quote-section" aria-labelledby="about-quotes-title">
      <div class="section-heading">
        <div>
          <p class="section-heading__eyebrow">03 — NOTES</p>
          <h2 id="about-quotes-title">题于纸边<QuoteIcon :size="26" class="heading-icon" aria-hidden="true" /></h2>
        </div>
      </div>
      <div v-if="selectedQuotes.length" class="quote-grid">
        <article v-for="quote in selectedQuotes" :key="quote.id" class="quote-card card-press">
          <span class="quote-card__mark" aria-hidden="true">「</span>
          <p>{{ quote.content }}</p>
          <span class="quote-card__attr">— {{ quote.attribution || '砚知' }}</span>
        </article>
      </div>
      <p v-else class="muted">语句整理中，敬请期待。</p>
    </section>
  </div>
</template>
