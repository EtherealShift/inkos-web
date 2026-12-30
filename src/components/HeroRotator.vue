<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-vue-next'
import type { Quote } from '@/types'

const props = withDefaults(defineProps<{ quotes: Quote[]; active?: boolean }>(), { active: true })
const fallback = [
  { id: 'hero-default-1', headline: '写下所知，\n为未知留白。', description: '记下技术的推敲、阅读的回响，\n也记下生活里，值得停笔的瞬间。' },
  { id: 'hero-default-2', headline: '读得慢些，\n想得更远。', description: '让匆忙停在纸页之外，\n在字里行间，遇见新的理解。' },
  { id: 'hero-default-3', headline: '把日常写下，\n让灵感生长。', description: '从一个问题，到一次实践，\n把微小的发现，写成自己的答案。' },
]
const slides = computed(() => {
  const configured = props.quotes.filter(quote => quote.headline?.trim() && quote.description?.trim())
    .map(quote => ({ id: quote.id, headline: quote.headline!, description: quote.description! }))
  return configured.length ? configured : fallback
})
const root = ref<HTMLElement | null>(null)
const index = ref(0), elapsed = ref(0), paused = ref(false), hovered = ref(false), visible = ref(true), hidden = ref(document.hidden)
const preference = matchMedia('(prefers-reduced-motion: reduce)')
const reduced = ref(preference.matches)
const current = computed(() => slides.value[index.value] || slides.value[0]!)
// 逐字拆分：标题每个字独立落入，形成墨迹晕染般的入场
const splitChars = (line: string) => Array.from(line)
const running = computed(() => props.active && slides.value.length > 1 && !paused.value && !hovered.value && visible.value && !hidden.value && !reduced.value)
const duration = 7800
let frame = 0, lastTime = 0, observer: IntersectionObserver | undefined
function select(next: number) {
  index.value = (next + slides.value.length) % slides.value.length
  elapsed.value = 0
  lastTime = 0
}
function tick(now: number) {
  if (!running.value) return
  if (lastTime) elapsed.value += Math.min(now - lastTime, 100)
  lastTime = now
  if (elapsed.value >= duration) select(index.value + 1)
  frame = requestAnimationFrame(tick)
}
function sync() {
  cancelAnimationFrame(frame); lastTime = 0
  if (running.value) frame = requestAnimationFrame(tick)
}
const visibilityChanged = () => { hidden.value = document.hidden }
const preferenceChanged = () => { reduced.value = preference.matches }
watch(running, sync)
watch(slides, () => select(0))
onMounted(() => {
  observer = new IntersectionObserver(([entry]) => { visible.value = !!entry?.isIntersecting }, { threshold: .15 })
  if (root.value) observer.observe(root.value)
  document.addEventListener('visibilitychange', visibilityChanged)
  preference.addEventListener('change', preferenceChanged)
  sync()
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame); observer?.disconnect()
  document.removeEventListener('visibilitychange', visibilityChanged)
  preference.removeEventListener('change', preferenceChanged)
})
</script>

<template>
  <section ref="root" class="hero-rotator" aria-label="首页主题轮换" aria-roledescription="轮播" :data-slide="index" :data-running="running">
    <div class="hero-rotator__stage" @pointerenter="hovered = $event.pointerType === 'mouse'" @pointerleave="hovered = false">
      <!-- All slides share one grid cell: reserve the largest copy block without fixed heights. -->
      <div v-for="slide in slides" :key="slide.id" class="hero-rotator__sizer" aria-hidden="true">
        <p class="hero-title"><span v-for="(line, lineIndex) in slide.headline.split('\n')" :key="lineIndex">{{ line }}</span></p>
        <p class="hero-copy__summary">{{ slide.description }}</p>
      </div>
      <Transition name="ink-copy" mode="out-in">
        <div :key="current.id" class="hero-rotator__copy" role="group" :aria-label="`第 ${index + 1} 组，共 ${slides.length} 组`" aria-roledescription="幻灯片">
          <h1 class="hero-title"><span v-for="(line, lineIndex) in current.headline.split('\n')" :key="lineIndex" class="hero-line" :style="{ '--line': lineIndex }"><i v-for="(char, charIndex) in splitChars(line)" :key="charIndex" class="hero-char" :style="{ '--char': lineIndex * 4 + charIndex }" aria-hidden="true">{{ char }}</i><span class="sr-only">{{ line }}</span></span></h1>
          <p class="hero-copy__summary">{{ current.description }}</p>
        </div>
      </Transition>
    </div>
    <div v-if="slides.length > 1" class="hero-rotator__controls">
      <div class="hero-rotator__pages" aria-label="选择主题">
        <button v-for="(slide, slideIndex) in slides" :key="slide.id" type="button" :aria-label="`第 ${slideIndex + 1} 组：${slide.headline.split('\n').join('')}`" :aria-current="index === slideIndex ? 'true' : undefined" @click="select(slideIndex)">
          <span class="hero-rotator__track" aria-hidden="true"><i :style="{ transform: `scaleX(${index === slideIndex ? (reduced ? 1 : elapsed / duration) : 0})` }"></i></span>
        </button>
      </div>
      <span class="hero-rotator__count" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }} / {{ String(slides.length).padStart(2, '0') }}</span>
      <div class="hero-rotator__arrows">
        <button type="button" aria-label="上一组主题" @click="select(index - 1)"><ArrowLeft :size="15" /></button>
        <button v-if="!reduced" type="button" :aria-label="paused ? '继续主题轮换' : '暂停主题轮换'" :aria-pressed="paused" @click="paused = !paused"><Play v-if="paused" :size="14" /><Pause v-else :size="14" /></button>
        <button type="button" aria-label="下一组主题" @click="select(index + 1)"><ArrowRight :size="15" /></button>
      </div>
    </div>
  </section>
</template>
