<script setup lang="ts">
import { gsap } from '@/lib/motion'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import PondScene from './PondScene.vue'
const emit = defineEmits<{ complete: [] }>()
const root = ref<HTMLElement | null>(null)
let context: gsap.Context | undefined
let timeline: gsap.core.Timeline | undefined
let timer = 0
let finished = false
let previousFocus: HTMLElement | null = null
let previousOverflow = ''
let app: HTMLElement | null = null
let previousInert = false
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const complete = () => {
  if (finished) return
  finished = true
  clearTimeout(timer)
  try { sessionStorage.setItem('yanzhi_intro_seen', '1') } catch { /* Storage is optional. */ }
  emit('complete')
}
const skip = () => {
  timeline?.kill()
  if (reduced.matches) return complete()
  context?.add(() => { gsap.to(root.value, { opacity: 0, duration: .25, onComplete: complete }) })
}
const startTimeline = () => {
  if (finished || !root.value) return
  context = gsap.context(() => {
    timeline = gsap.timeline({ onComplete: complete, defaults: { ease: 'power2.out' } })
      .from('.intro-landscape', { opacity: 0, scale: 1.08, duration: 1.3 }, 0)
      .fromTo('.intro-drop', { y: -230, scaleX: .65, scaleY: 1.5, opacity: 0 }, { y: 0, scaleX: 1, scaleY: 1, opacity: 1, duration: 1.05, ease: 'power3.in' }, .25)
      .to('.intro-drop', { scaleX: 2, scaleY: .12, opacity: 0, duration: .2 }, 1.3)
      .fromTo('.intro-ripple', { scale: .08, opacity: .65 }, { scale: 1.7, opacity: 0, duration: 2.4, stagger: .18 }, 1.3)
      .fromTo('.intro-ink-bloom', { scale: 0, opacity: .65 }, { scale: 1.5, opacity: 0, duration: 2 }, 1.32)
      .fromTo('.intro-word', { clipPath: 'polygon(0 0, 0 0, 0 0)' }, { clipPath: 'polygon(0 0, 200% 0, 0 200%)', duration: 1.6, ease: 'power2.inOut' }, 1.7)
      .from('.intro-word span', { x: -24, y: -20, rotationY: -25, opacity: 0, duration: 1.1, stagger: .28 }, 1.8)
      .from('.intro-subtitle, .intro-seal', { opacity: 0, y: 8, duration: .7, stagger: .12 }, 2.9)
      .to('.intro-progress i', { scaleX: 1, duration: 4.6, ease: 'none' }, 0)
      .to('.intro-stage', { opacity: 0, y: -18, duration: .65 }, 4.25)
      .to(root.value, { opacity: 0, duration: .85 }, 4.5)
  }, root.value)
  timer = window.setTimeout(complete, 7500)
}
const keydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') skip()
  if (event.key === 'Tab') { event.preventDefault(); root.value?.querySelector('button')?.focus() }
}
const preferenceChanged = () => { if (reduced.matches) { timeline?.kill(); complete() } }
onMounted(() => {
  app = document.getElementById('app')
  if (app) { previousInert = app.inert; app.inert = true }
  previousFocus = document.activeElement as HTMLElement
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  root.value?.querySelector('button')?.focus({ preventScroll: true })
  document.addEventListener('keydown', keydown)
  reduced.addEventListener('change', preferenceChanged)
  if (reduced.matches) complete()
  if (reduced.matches) return
  // Start the sequence on the next frame so its elements exist when the timeline records them.
  timer = window.setTimeout(() => {
    if (!finished) startTimeline()
  }, 40)
})
onBeforeUnmount(() => {
  clearTimeout(timer); context?.revert()
  document.removeEventListener('keydown', keydown)
  reduced.removeEventListener('change', preferenceChanged)
  if (app) app.inert = previousInert
  document.body.style.overflow = previousOverflow
  if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true })
})
</script>
<template>
  <Teleport to="body">
    <section ref="root" class="intro-sequence" role="dialog" aria-modal="true" aria-label="砚知：荷塘听墨开场">
      <div class="intro-landscape"><PondScene /></div>
      <div class="intro-veil" aria-hidden="true"></div>
      <span class="intro-caption" aria-hidden="true">一 滴 墨 · 一 方 天 地</span>
      <button type="button" class="intro-skip" @click="skip">跳过片头 <span aria-hidden="true">↗</span></button>
      <div class="intro-stage" aria-hidden="true">
        <span class="intro-drop"></span><span class="intro-ink-bloom"></span>
        <span v-for="i in 3" :key="i" class="intro-ripple"></span>
        <div class="intro-word"><span>砚</span><span>知</span></div>
        <span class="intro-seal">见心</span>
        <p class="intro-subtitle">落墨有声，静处生知。</p>
      </div>
      <div class="intro-progress" aria-hidden="true"><i></i></div>
    </section>
  </Teleport>
</template>
