<script setup lang="ts">
import { ArrowDown, ArrowUpRight, BookOpen, Search, Quote as QuoteIcon } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import ArticleCard from '@/components/ArticleCard.vue'
import CategoryRail from '@/components/CategoryRail.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import HeroRotator from '@/components/HeroRotator.vue'
import TypewriterQuote from '@/components/TypewriterQuote.vue'
import { useContent } from '@/composables/useContent'
import { calendarCaption } from '@/lib/calendar'
import { heroVivid } from '@/assets/heroVivid'

const { articles, categories, tags, quotes, loading, error, usingFallback, loadHome } = useContent()
const records = computed(() => articles.value?.records || [])
const lead = computed(() => records.value[0])
const secondary = computed(() => records.value.slice(1, 3))
const quotesPreview = computed(() => quotes.value.slice(0, 4))
const today = calendarCaption()

const heroEl = ref<HTMLElement | null>(null)
const heroProgress = ref(0)
let scrollFrame = 0
let heroHeight = 0

const measure = () => { heroHeight = heroEl.value?.offsetHeight || 0 }
const syncScroll = () => {
  scrollFrame = 0
  const y = window.scrollY
  heroProgress.value = heroHeight > 0 ? Math.max(0, Math.min(1, y / heroHeight)) : 0
}
const onScroll = () => {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(syncScroll)
}
const heroStyle = computed(() => {
  const p = heroProgress.value
  return { '--hero-progress': p.toFixed(4) }
})
const contentStyle = computed(() => {
  const p = heroProgress.value
  // 背景退场后，正文以轻微上移 + 淡入接上
  const lift = (1 - Math.min(1, p * 1.6)) * 18
  return { transform: `translate3d(0, ${lift.toFixed(2)}px, 0)` }
})

onMounted(() => {
  void loadHome()
  measure()
  syncScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', measure, { passive: true })
})
onBeforeUnmount(() => {
  cancelAnimationFrame(scrollFrame)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', measure)
})
</script>

<template>
  <div class="home-page">
    <!-- 明艳国潮长卷（千里江山 × 故宫）：整屏背景（放在首屏之外，避免被祖先的 overflow / isolation 困住定位） -->
    <div class="hero-scene__backdrop hero-photo" :style="heroStyle" aria-hidden="true">
      <img :src="heroVivid" alt="" fetchpriority="high" />
      <div class="hero-photo__veil"></div>
      <div class="hero-photo__petals"><i v-for="n in 14" :key="n" :style="{ '--i': n }"></i></div>
    </div>
    <section ref="heroEl" class="hero-scene" :style="heroStyle" aria-labelledby="hero-title">

      <!-- 首屏内容 -->
      <div class="hero-scene__content page-width">
        <div class="hero-scene__top">
          <span class="hero-date" aria-label="今日日期">{{ today.text }}</span>
          <span class="hero-scene__badge"><span class="seal seal--sm" aria-hidden="true">砚</span> 砚知 · 日课</span>
        </div>
        <div class="hero-copy">
          <div class="hero-tag-strip">
            <span class="hero-tag-vertical" aria-hidden="true">甲辰 · 砚知</span>
            <span class="hero-tag-caption">一方砚台，几页闲思</span>
          </div>
          <div class="hero-title-wrap" id="hero-title">
            <span class="hero-ink-stroke" aria-hidden="true"></span>
            <HeroRotator :quotes="quotes" />
          </div>
          <div class="hero-actions">
            <RouterLink to="/archive" class="btn-primary-link magnet">翻开文章 <ArrowUpRight :size="18" aria-hidden="true" /></RouterLink>
            <a href="#current-reading" class="hero-read-link"><ArrowDown :size="16" aria-hidden="true" /> 从最近一篇读起</a>
          </div>
          <div class="hero-latest">
            <span class="hero-latest__label">最近落墨</span>
            <RouterLink v-if="lead" :to="`/article/${lead.slug}`" class="hero-latest__title">{{ lead.title }} <ArrowUpRight :size="15" aria-hidden="true" /></RouterLink>
            <span v-else>{{ loading ? '正在读取最新文章…' : '每一份思考，都值得记录。' }}</span>
            <n-tag v-if="usingFallback" size="small" :bordered="false" round>示例文章</n-tag>
          </div>
        </div>
        <div class="hero-inscription" aria-hidden="true">
          <span class="hero-inscription__line">风起一池墨</span>
          <span class="hero-inscription__line">心有半日闲</span>
          <span class="seal hero-inscription__seal">知</span>
        </div>
        <div class="hero-painting-caption" aria-hidden="true">千里江山 · 金线勾栏</div>
      </div>

      <div class="hero-scene__baseline page-width">
        <TypewriterQuote :quotes="quotes" />
        <a href="#current-reading" class="hero-scroll-link">向下，遇见文字 <ArrowDown :size="15" aria-hidden="true" /></a>
      </div>
    </section>

    <div class="home-body" :style="contentStyle">
      <section id="current-reading" class="page-width reading-section" aria-labelledby="current-reading-title">
        <div class="section-heading" data-reveal>
          <div>
            <p class="section-heading__eyebrow">新近落墨</p>
            <h2 id="current-reading-title" class="scroll-title"><span>新近落墨<span class="heading-dot">。</span></span></h2>
            <p>一些探索，一些值得留下的思考。</p>
          </div>
          <RouterLink to="/archive" class="section-archive-link">全部文章 <span>{{ articles?.total || 0 }}</span><ArrowUpRight :size="18" aria-hidden="true" /></RouterLink>
        </div>
        <LoadingState v-if="loading" :rows="4" />
        <ErrorState v-else-if="!records.length && error" :message="error" @retry="loadHome" />
        <div v-else-if="!records.length" class="empty-journal">
          <n-empty description="纸页尚白，第一篇文章正在酝酿。">
            <template #extra><RouterLink to="/archive" class="btn-outline-link magnet">浏览归档 <ArrowUpRight :size="15" aria-hidden="true" /></RouterLink></template>
          </n-empty>
        </div>
        <div v-else class="featured-layout">
          <div class="featured-lead">
            <p class="featured-lead__label" data-reveal><span class="seal seal--sm" aria-hidden="true">读</span> 置顶</p>
            <ArticleCard v-if="lead" :article="lead" featured :index="0" />
          </div>
          <div class="secondary-list">
            <ArticleCard v-for="(article, index) in secondary" :key="article.id" :article="article" :index="index + 1" />
            <RouterLink to="/archive" class="archive-row">再翻一页，继续阅读 <ArrowUpRight :size="18" aria-hidden="true" /></RouterLink>
          </div>
        </div>
        <p v-if="usingFallback" class="offline-note">示例文章 · 内容服务连接后，呈现最新笔记。</p>
        <div class="reading-cta" data-reveal>
          <RouterLink to="/search" class="btn-outline-link magnet"><Search :size="16" aria-hidden="true" /> 搜索文章</RouterLink>
          <RouterLink to="/favorites" class="btn-quiet-link ink-link">我的收藏</RouterLink>
        </div>
      </section>

      <section class="manifesto-section">
        <div class="page-width manifesto-grid">
          <span class="manifesto-mark" aria-hidden="true">砚知</span>
          <p data-reveal>以文字为舟，<br />渡向更辽阔的自己。</p>
          <span class="manifesto-aside">有所思 · 有所记 · 有所知</span>
        </div>
      </section>

      <div class="page-width" data-reveal>
        <CategoryRail :categories="categories" :tags="tags" />
      </div>

      <section class="page-width quote-section" aria-labelledby="quote-title">
        <div class="section-heading" data-reveal>
          <div>
            <p class="section-heading__eyebrow">随笔语句</p>
            <h2 id="quote-title" class="scroll-title"><span>题于纸边<QuoteIcon :size="28" class="heading-icon" aria-hidden="true" /></span></h2>
            <p>一言半语，留在页边的注脚。</p>
          </div>
        </div>
        <div class="quote-grid">
          <article v-for="(quote, idx) in quotesPreview" :key="quote.id" class="quote-card" data-reveal :style="{ '--reveal-delay': `${idx * 80}ms` }">
            <span class="quote-card__mark" aria-hidden="true">「</span>
            <p>{{ quote.content }}</p>
            <span class="quote-card__attr">— {{ quote.attribution || '砚知' }}<small>{{ String(idx + 1).padStart(2, '0') }}</small></span>
          </article>
        </div>
      </section>

      <section class="archive-callout page-width" data-reveal>
        <div class="archive-callout__copy">
          <BookOpen :size="26" aria-hidden="true" />
          <div>
            <h2>纸短情长，慢慢读。</h2>
            <p>所有公开文章都在档案中，按年月归档，随时可查。</p>
          </div>
        </div>
        <RouterLink to="/archive" class="btn-primary-link magnet">走进文章档案 <ArrowUpRight :size="18" aria-hidden="true" /></RouterLink>
      </section>
    </div>
  </div>
</template>
