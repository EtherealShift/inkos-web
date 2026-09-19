<script setup lang="ts">
import { ref } from 'vue'

const card = ref<HTMLElement | null>(null)
const style = ref<Record<string, string>>({})
const active = ref(false)

const move = (event: PointerEvent) => {
  if (window.matchMedia('(prefers-reduced-motion: reduce), (pointer: coarse)').matches) return
  const element = card.value
  if (!element) return
  const rect = element.getBoundingClientRect()
  const x = event.clientX - rect.left
  const y = event.clientY - rect.top
  const rotateX = ((y / rect.height) - 0.5) * -2.4
  const rotateY = ((x / rect.width) - 0.5) * 2.4
  style.value = { '--spot-x': `${x}px`, '--spot-y': `${y}px`, '--tilt-x': `${rotateX}deg`, '--tilt-y': `${rotateY}deg` }
  active.value = true
}
const leave = () => {
  style.value = { '--spot-x': '50%', '--spot-y': '50%', '--tilt-x': '0deg', '--tilt-y': '0deg' }
  active.value = false
}
</script>

<template>
  <div ref="card" class="spotlight-card" :class="{ 'spotlight-card--active': active }" :style="style" @pointermove="move" @pointerleave="leave">
    <div class="spotlight-card__light" aria-hidden="true"></div>
    <slot />
  </div>
</template>
