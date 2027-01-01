<script setup lang="ts">
/**
 * 纸上浮雕「岁末安好」装饰图。
 * 先渲染同尺寸占位盒，元素接近视口后才把 data URI 赋给 <img> 并异步解码，
 * 避免 579KB 内联图挤占其他页面的首屏主线程。
 * 可见性用 IntersectionObserver，并在元素初始化时兜底检查一次几何位置（兼容对“初始化即入屏”
 * 不回调的浏览器实现）；均不可用时直接加载。
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { paperSuimo } from '@/assets/paperSuimo'

withDefaults(defineProps<{ alt?: string }>(), { alt: '' })
const root = ref<HTMLElement | null>(null)
const img = ref<HTMLImageElement | null>(null)
const src = ref('')
const loaded = ref(false)
let cleanup: (() => void) | undefined

const load = () => {
  if (src.value) return
  const target = img.value
  if (!target) return
  src.value = paperSuimo
  const settle = () => { loaded.value = true }
  if (typeof target.decode === 'function') target.decode().then(settle, settle)
  else target.addEventListener('load', settle, { once: true })
}

onMounted(() => {
  const el = root.value
  if (!el) return
  const near = () => {
    const rect = el.getBoundingClientRect()
    return rect.bottom > -260 && rect.top < window.innerHeight + 260
  }
  if (!('IntersectionObserver' in window) || near()) { load(); return }
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); load() }
  }, { rootMargin: '240px 0px' })
  observer.observe(el)
  cleanup = () => observer.disconnect()
})
onBeforeUnmount(() => cleanup?.())
</script>

<template>
  <span ref="root" class="paper-suimo" :class="{ 'is-loaded': loaded }" aria-hidden="true">
    <img
      ref="img"
      class="paper-suimo__img"
      :src="src || undefined"
      :alt="alt"
      width="1920"
      height="1440"
      draggable="false"
      decoding="async"
      loading="lazy"
    />
  </span>
</template>
