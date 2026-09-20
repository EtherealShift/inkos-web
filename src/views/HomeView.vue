<script setup lang="ts">
import { ArrowDown, ArrowUpRight, BookOpen, Play } from 'lucide-vue-next'
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import ArticleCard from '@/components/ArticleCard.vue'
import CategoryRail from '@/components/CategoryRail.vue'
import ErrorState from '@/components/ErrorState.vue'
import PondScene from '@/components/PondScene.vue'
import LoadingState from '@/components/LoadingState.vue'
import MagneticButton from '@/components/MagneticButton.vue'
import SpotlightCard from '@/components/SpotlightCard.vue'
import HeroRotator from '@/components/HeroRotator.vue'
import TypewriterQuote from '@/components/TypewriterQuote.vue'
import IntroSequence from '@/components/IntroSequence.vue'
import { useContent } from '@/composables/useContent'
import { gsap } from '@/lib/motion'
const { articles, categories, tags, quotes, loading, error, usingFallback, loadHome } = useContent()
const homeRoot = ref<HTMLElement | null>(null)
const introKey = 'yanzhi:intro:session-v2'
function shouldPlayIntro() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  try { return !sessionStorage.getItem(introKey) } catch { return false }
}
const showIntro = ref(shouldPlayIntro())
let introFailsafe = 0
const startIntro = () => {
  showIntro.value = true
  try { sessionStorage.setItem(introKey, 'seen') } catch { /* Storage can be disabled. */ }
  clearTimeout(introFailsafe)
  introFailsafe = window.setTimeout(finishIntro, 8000)
}
const records = computed(() => articles.value?.records || [])
const lead = computed(() => records.value[0])
const secondary = computed(() => records.value.slice(1, 3))
let motionMedia: ReturnType<typeof gsap.matchMedia> | undefined
const enterHome = () => {
  motionMedia?.revert()
  motionMedia = gsap.matchMedia()
  motionMedia.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.timeline({ defaults: { ease: 'power3.out', duration: .7 } })
      .from('.hero-rotator__stage', { y: 22, opacity: .55 }, 0)
      .from('.hero-painting', { clipPath: 'inset(0 0 12% 0)', opacity: .35 }, 0)
      .from('.pond-current path', { strokeDashoffset: 600, duration: 1.6 }, .3)
      .from('.hero-actions', { y: 10, opacity: .6, duration: .45 }, .2)
    gsap.from('.manifesto-grid p', { clipPath: 'inset(0 0 32% 0)', opacity: .55, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.manifesto-section', start: 'top 85%', once: true } })
    gsap.from('.reading-section .section-heading', { y: 12, opacity: .6, duration: .6, scrollTrigger: { trigger: '.reading-section', start: 'top 90%', once: true } })
  }, homeRoot.value!)
}
onMounted(() => {
  void loadHome()
  if (showIntro.value) startIntro()
  else enterHome()
})
const finishIntro = async () => {
  clearTimeout(introFailsafe)
  showIntro.value = false
  await nextTick()
  enterHome()
}
onBeforeUnmount(() => { clearTimeout(introFailsafe); motionMedia?.revert() })
</script>
<template>
  <div ref="homeRoot" class="home-page">
    <IntroSequence v-if="showIntro" @complete="finishIntro" />
    <div :inert="showIntro || undefined">
      <section class="hero-section">
        <div class="hero-section__content page-width">
          <div class="hero-copy">
            <HeroRotator :quotes="quotes" :active="!showIntro" />
            <div class="hero-actions"><MagneticButton to="/archive" class="button button--solid">翻开文章 <ArrowUpRight :size="18" /></MagneticButton><a href="#current-reading" class="hero-read-link">从最近一篇读起 <ArrowDown :size="17" /></a></div>
            <div class="hero-latest"><span>最近落墨</span><RouterLink v-if="lead" :to="`/article/${lead.slug}`">{{ lead.title }} <ArrowUpRight :size="16" /></RouterLink><span v-else>{{ loading ? '正在读取最新文章…' : '每一份思考，都值得记录。' }}</span><small v-if="usingFallback">示例文章</small></div>
          </div>
          <div class="hero-painting"><span class="pond-disc" aria-hidden="true"></span><PondScene :active="!showIntro" /><div class="pond-inscription" aria-hidden="true"><span>风起一池墨</span><span>心有半日闲</span><i>砚知</i></div><svg class="pond-current" viewBox="0 0 600 60" fill="none" aria-hidden="true"><path d="M8 34 C130 4 225 56 365 29 S510 16 590 30" stroke="currentColor" stroke-width="1" /></svg><div class="painting-caption"><span>荷塘听墨</span><button class="replay-intro" type="button" @click="startIntro"><Play :size="14" /> 播放开场</button></div></div>
        </div>
        <div class="hero-section__baseline page-width"><TypewriterQuote :quotes="quotes" :active="!showIntro" /><a href="#current-reading">向下，遇见文字 <ArrowDown :size="15" /></a></div>
      </section>
      <section id="current-reading" class="page-width reading-section">
        <div class="section-heading"><div><h2>新近落墨<span class="heading-dot">。</span></h2><p>一些探索，一些值得留下的思考。</p></div><RouterLink to="/archive" class="section-archive-link">全部文章 <span>{{ articles?.total || 0 }}</span><ArrowUpRight :size="18" /></RouterLink></div>
        <LoadingState v-if="loading" />
        <ErrorState v-else-if="!records.length && error" :message="error" @retry="loadHome" />
        <p v-else-if="!records.length" class="empty-journal">纸页尚白，第一篇文章正在酝酿。</p>
        <div v-else class="featured-layout"><SpotlightCard v-if="lead"><ArticleCard :article="lead" featured :index="0" /></SpotlightCard><div class="secondary-list"><ArticleCard v-for="(article, index) in secondary" :key="article.id" :article="article" :index="index + 1" /><RouterLink to="/archive" class="archive-row">再翻一页，继续阅读 <ArrowUpRight :size="18" /></RouterLink></div></div>
        <p v-if="usingFallback" class="offline-note">示例文章 · 内容服务连接后，呈现最新笔记。</p>
      </section>
      <section class="manifesto-section"><div class="page-width manifesto-grid"><span class="manifesto-mark" aria-hidden="true">砚知</span><p>以文字为舟，<br />渡向更辽阔的自己。</p><span class="manifesto-aside">有所思 · 有所记 · 有所知</span></div></section>
      <div class="page-width"><CategoryRail :categories="categories" :tags="tags" /></div>
      <section class="archive-callout page-width"><div class="archive-callout__copy"><BookOpen :size="26" /><h2>纸短情长，慢慢读。</h2></div><MagneticButton to="/archive" class="button button--outline">走进文章档案 <ArrowUpRight :size="18" /></MagneticButton></section>
    </div>
  </div>
</template>
