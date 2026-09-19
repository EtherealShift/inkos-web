<script setup lang="ts">
import { ArrowDown, ArrowUpRight, BookOpen, RotateCcw } from 'lucide-vue-next'
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import ArticleCard from '@/components/ArticleCard.vue'
import CategoryRail from '@/components/CategoryRail.vue'
import ErrorState from '@/components/ErrorState.vue'
import PondScene from '@/components/PondScene.vue'
import LoadingState from '@/components/LoadingState.vue'
import MagneticButton from '@/components/MagneticButton.vue'
import SpotlightCard from '@/components/SpotlightCard.vue'
import IntroSequence from '@/components/IntroSequence.vue'
import TypewriterQuote from '@/components/TypewriterQuote.vue'
import { useContent } from '@/composables/useContent'
import { gsap, ScrollTrigger } from '@/lib/motion'
const { articles, categories, tags, quotes, loading, error, usingFallback, loadHome } = useContent()
const homeRoot = ref<HTMLElement | null>(null)
const hasSeenIntro = () => { try { return sessionStorage.getItem('yanzhi_intro_seen') === '1' } catch { return false } }
const showIntro = ref(!hasSeenIntro())
const records = computed(() => articles.value?.records || [])
const lead = computed(() => records.value[0])
const secondary = computed(() => records.value.slice(1, 3))
let motionMedia: ReturnType<typeof gsap.matchMedia> | undefined
let disposed = false
const setupMotion = () => {
  if (!homeRoot.value || motionMedia || disposed) return
  motionMedia = gsap.matchMedia()
  motionMedia.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.timeline({ defaults: { duration: .8, ease: 'power3.out' } })
      .from('.hero-eyebrow', { opacity: 0, y: 12 }, 0)
      .from('.hero-copy__summary, .hero-actions', { opacity: 0, y: 16, stagger: .15 }, .25)
      .from('.pond-inscription', { opacity: 0, y: -15 }, .4)
    gsap.from('.manifesto-grid p', { opacity: .3, duration: 1.1, scrollTrigger: { trigger: '.manifesto-section', start: 'top 78%', toggleActions: 'play none none none' } })
    gsap.from('.reading-section .section-heading h2', { x: -22, opacity: .4, duration: .65, scrollTrigger: { trigger: '.reading-section', start: 'top 90%' } })
  }, homeRoot.value)
}
const finishIntro = async () => { showIntro.value = false; await nextTick(); setupMotion() }
const replay = () => { showIntro.value = true }
onMounted(async () => {
  if (!showIntro.value) setupMotion()
  await loadHome()
  if (disposed) return
  await nextTick()
  ScrollTrigger.refresh()
  document.fonts?.ready.then(() => { if (!disposed) ScrollTrigger.refresh() })
})
onBeforeUnmount(() => { disposed = true; motionMedia?.revert() })
</script>
<template>
  <div ref="homeRoot" class="home-page">
    <IntroSequence v-if="showIntro" @complete="finishIntro" />
    <div :inert="showIntro || undefined">
      <section class="hero-section">
        <div class="hero-section__content page-width">
          <div class="hero-copy">
            <span class="hero-eyebrow"><i></i> 一方砚台，几页闲思</span>
            <TypewriterQuote :quotes="quotes" :active="!showIntro" />
            <p class="hero-copy__summary">在纷繁里，留一处安静。<br />记下技术的推敲、阅读的回响，<br />也记下生活里，值得停笔的瞬间。</p>
            <div class="hero-actions">
              <MagneticButton to="/archive" class="button button--solid">翻开文章 <ArrowUpRight :size="17" /></MagneticButton>
              <a href="#current-reading" class="hero-read-link">从最近一篇读起 <ArrowDown :size="15" /></a>
            </div>
          </div>
          <div class="hero-painting">
            <span class="pond-moon" aria-hidden="true"></span>
            <PondScene :active="!showIntro" />
            <div class="pond-inscription" aria-hidden="true"><span>风起一池墨</span><span>心有半日闲</span><i>砚知</i></div>
            <span class="painting-caption">荷塘听墨 <i></i> INK IN STILLNESS</span>
          </div>
        </div>
        <div class="hero-section__baseline page-width"><span>落墨有声，静处生知。</span><button class="replay-intro" @click="replay"><RotateCcw :size="13" /> 重看开场</button><a href="#current-reading">向下，遇见文字 <ArrowDown :size="13" /></a></div>
      </section>
      <section id="current-reading" class="page-width reading-section">
        <div class="section-heading">
          <div><span class="section-kicker">THE JOURNAL / 笔墨之间</span><h2>新近<span class="ink-emphasis">落墨</span><em>。</em></h2></div>
          <RouterLink to="/archive" class="section-archive-link">全部文章 <span>{{ String(articles?.total ?? records.length).padStart(2, '0') }}</span><ArrowUpRight :size="17" /></RouterLink>
        </div>
        <LoadingState v-if="loading" />
        <ErrorState v-else-if="!records.length && error" :message="error" @retry="loadHome" />
        <p v-else-if="!records.length" class="empty-journal">纸页尚白，第一篇文章正在酝酿。</p>
        <div v-else class="featured-layout">
          <SpotlightCard v-if="lead"><ArticleCard :article="lead" featured :index="0" /></SpotlightCard>
          <div class="secondary-list"><ArticleCard v-for="(article, index) in secondary" :key="article.id" :article="article" :index="index + 1" /><RouterLink to="/archive" class="archive-row"><span>再翻一页，继续阅读</span><ArrowUpRight :size="18" /></RouterLink></div>
        </div>
        <p v-if="usingFallback" class="offline-note">示例文章 · 内容服务连接后，呈现最新笔记。</p>
      </section>
      <section class="manifesto-section"><div class="page-width manifesto-grid"><div class="manifesto-mark"><span>砚<br />知</span></div><p>以文字为舟，<br />渡向更辽阔的自己。</p><span class="manifesto-aside">有所思 · 有所记 · 有所知</span></div></section>
      <div class="page-width"><CategoryRail :categories="categories" :tags="tags" /></div>
      <section class="archive-callout page-width"><div class="archive-callout__copy"><BookOpen :size="22" stroke-width="1.2" /><h2>纸短情长，<br />慢慢读。</h2></div><MagneticButton to="/archive" class="button button--solid">走进文章档案 <ArrowUpRight :size="16" /></MagneticButton></section>
    </div>
  </div>
</template>
