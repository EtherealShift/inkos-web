<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { NButton, NStatistic } from 'naive-ui'
import { ArrowUpRight, FileText, FolderOpen, Hash, Quote as QuoteIcon } from 'lucide-vue-next'
import { contentApi } from '@/api/content'
import InkLandscape from '@/components/InkLandscape.vue'
import LoadingState from '@/components/LoadingState.vue'
import type { Category, Quote } from '@/types'

const stats = ref({ articles: 0, categories: 0, tags: 0 })
const quotes = ref<Quote[]>([])
const loading = ref(true)
const flattenCount = (items: Category[]): number => items.reduce((sum, item) => sum + 1 + flattenCount(item.children || []), 0)

onMounted(async () => {
  const [articlePage, categoryList, tagList, quoteList] = await Promise.allSettled([contentApi.articles({ pageNum: 1, pageSize: 1 }), contentApi.categories(), contentApi.tags(), contentApi.quotes(8)])
  stats.value = {
    articles: articlePage.status === 'fulfilled' ? articlePage.value.total : 0,
    categories: categoryList.status === 'fulfilled' ? flattenCount(categoryList.value) : 0,
    tags: tagList.status === 'fulfilled' ? tagList.value.length : 0,
  }
  quotes.value = quoteList.status === 'fulfilled' ? quoteList.value : []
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
  <div class="about-page page-enter">
    <section class="about-hero">
      <div class="page-width about-hero__inner">
        <div class="about-hero__copy">
          <span class="seal" aria-hidden="true">砚</span>
          <h1>关于<em>砚知</em></h1>
          <p>砚知，一方砚台，几页闲思。这里记录技术的推敲、阅读的回响与生活里的片刻，写下所知，也为未知留白。</p>
          <div class="about-hero__actions">
            <RouterLink to="/archive" class="btn-primary-link">开始阅读 <ArrowUpRight :size="16" aria-hidden="true" /></RouterLink>
            <RouterLink to="/search" class="btn-outline-link">搜索文章</RouterLink>
          </div>
        </div>
        <div class="about-hero__art" aria-hidden="true">
          <InkLandscape variant="panel" />
        </div>
      </div>
    </section>

    <section class="page-width about-stats" aria-label="站点统计">
      <LoadingState v-if="loading" :rows="1" />
      <div v-else class="stat-grid">
        <article class="stat-card">
          <span class="stat-card__icon"><FileText :size="20" aria-hidden="true" /></span>
          <n-statistic label="文章" :value="stats.articles" :tabular-nums="true" />
        </article>
        <article class="stat-card">
          <span class="stat-card__icon"><FolderOpen :size="20" aria-hidden="true" /></span>
          <n-statistic label="分类" :value="stats.categories" :tabular-nums="true" />
        </article>
        <article class="stat-card">
          <span class="stat-card__icon"><Hash :size="20" aria-hidden="true" /></span>
          <n-statistic label="标签" :value="stats.tags" :tabular-nums="true" />
        </article>
      </div>
    </section>

    <section class="page-width about-features" aria-labelledby="about-features-title">
      <div class="section-heading">
        <div>
          <p class="section-heading__eyebrow">站点理念</p>
          <h2 id="about-features-title">为何名为砚知</h2>
        </div>
      </div>
      <div class="feature-grid">
        <article v-for="(feature, index) in features" :key="feature.title" class="feature-card">
          <span class="feature-card__index" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
          <h3>{{ feature.title }}</h3>
          <p>{{ feature.text }}</p>
        </article>
      </div>
    </section>

    <section class="page-width quote-section" aria-labelledby="about-quotes-title">
      <div class="section-heading">
        <div>
          <p class="section-heading__eyebrow">语句精选</p>
          <h2 id="about-quotes-title">题于纸边<QuoteIcon :size="26" class="heading-icon" aria-hidden="true" /></h2>
        </div>
      </div>
      <div v-if="selectedQuotes.length" class="quote-grid">
        <article v-for="quote in selectedQuotes" :key="quote.id" class="quote-card">
          <span class="quote-card__mark" aria-hidden="true">「</span>
          <p>{{ quote.content }}</p>
          <span class="quote-card__attr">— {{ quote.attribution || '砚知' }}</span>
        </article>
      </div>
      <p v-else class="muted">语句整理中，敬请期待。</p>
    </section>
  </div>
</template>
