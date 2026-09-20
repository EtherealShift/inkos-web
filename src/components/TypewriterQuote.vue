<script setup lang="ts">
import type { Quote } from '@/types'
import { Pause, Play } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
const props = withDefaults(defineProps<{ quotes: Quote[]; active?: boolean }>(), { active: true })
const quoteRoot = ref<HTMLElement | null>(null)
const visible = ref(true)
let observer: IntersectionObserver | undefined
const text = ref('')
const activeIndex = ref(0)
const phase = ref<'typing' | 'holding' | 'erasing'>('typing')
const paused = ref(false)
const reduced = ref(matchMedia('(prefers-reduced-motion: reduce)').matches)
const preference = matchMedia('(prefers-reduced-motion: reduce)')
let timer = 0, characterIndex = 0
const activeQuote = computed(() => props.quotes[activeIndex.value] || { id: 'default', content: '写下所知，也为未知留白。', attribution: '砚知' })
const characters = computed(() => Array.from(activeQuote.value.content))
const longestQuote = computed(() => [...props.quotes.map(quote => quote.content), activeQuote.value.content].sort((a, b) => b.length - a.length)[0])
const schedule = (delay: number) => {
  clearTimeout(timer)
  if (!props.active || !visible.value || paused.value || reduced.value || document.hidden) return
  timer = window.setTimeout(tick, delay)
}
const tick = () => {
  if (!props.active || !visible.value || paused.value || document.hidden) return
  if (phase.value === 'holding') phase.value = 'erasing'
  if (phase.value === 'erasing') {
    if (characterIndex > 0) {
      text.value = characters.value.slice(0, --characterIndex).join('')
      schedule(42)
    } else {
      activeIndex.value = (activeIndex.value + 1) % Math.max(1, props.quotes.length)
      phase.value = 'typing'; schedule(450)
    }
  } else {
    text.value = characters.value.slice(0, ++characterIndex).join('')
    if (characterIndex >= characters.value.length) { phase.value = 'holding'; schedule(3800) }
    else schedule(/[，。！？、；：]/.test(characters.value[characterIndex - 1] || '') ? 340 : 105 + characterIndex % 3 * 27)
  }
}
const restart = () => {
  clearTimeout(timer); activeIndex.value = 0; characterIndex = 0; phase.value = 'typing'
  text.value = reduced.value ? activeQuote.value.content : ''
  if (!reduced.value) schedule(450)
}
const resume = () => schedule(phase.value === 'holding' ? 2200 : 140)
const togglePaused = () => { paused.value = !paused.value; clearTimeout(timer); if (!paused.value) resume() }
const visibility = () => { clearTimeout(timer); if (!document.hidden) resume() }
const preferenceChanged = () => { reduced.value = preference.matches; restart() }
watch(() => props.quotes, restart, { deep: true })
watch(() => props.active, active => { clearTimeout(timer); if (active) resume() })
onMounted(() => { observer = new IntersectionObserver(([entry]) => { visible.value = !!entry?.isIntersecting; clearTimeout(timer); if (visible.value) resume() }); if (quoteRoot.value) observer.observe(quoteRoot.value); restart(); preference.addEventListener('change', preferenceChanged); document.addEventListener('visibilitychange', visibility) })
onBeforeUnmount(() => { observer?.disconnect(); clearTimeout(timer); preference.removeEventListener('change', preferenceChanged); document.removeEventListener('visibilitychange', visibility) })
</script>
<template>
  <div ref="quoteRoot" class="typewriter-quote">
    <p class="typewriter-line" :aria-label="activeQuote.content"><span class="typewriter-sizer" aria-hidden="true">{{ longestQuote }}<i class="typewriter-caret"></i></span><span class="typewriter-text" aria-hidden="true">{{ text }}<i class="typewriter-caret" :class="{ 'typewriter-caret--steady': paused || reduced }"></i></span></p>
    <div class="typewriter-meta"><span>随 笔 · {{ String(activeIndex + 1).padStart(2, '0') }}</span><span>— {{ activeQuote.attribution || '砚知' }}</span></div>
    <button v-if="!reduced" class="typewriter-toggle" type="button" :aria-label="paused ? '继续轮换语句' : '暂停轮换语句'" :aria-pressed="paused" @click="togglePaused">
      <Play v-if="paused" :size="12" aria-hidden="true" /><Pause v-else :size="12" aria-hidden="true" /><span>{{ paused ? '继续' : '暂停' }}</span>
    </button>
  </div>
</template>
