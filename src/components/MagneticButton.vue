<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { RouterLink } from 'vue-router'

defineProps<{ to?: string; href?: string; ariaLabel?: string }>()
const surface = ref<HTMLElement | null>(null)
const offset = ref({ x: 0, y: 0 })
let frame = 0

const move = (event: PointerEvent) => {
  if (matchMedia('(prefers-reduced-motion: reduce), (pointer: coarse)').matches) return
  const element = event.currentTarget as HTMLElement | null
  if (!element) return
  const rect = element.getBoundingClientRect()
  const x = (event.clientX - rect.left - rect.width / 2) / rect.width
  const y = (event.clientY - rect.top - rect.height / 2) / rect.height
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    offset.value = { x: x * 8, y: y * 6 }
  })
}
const reset = () => { cancelAnimationFrame(frame); offset.value = { x: 0, y: 0 } }
onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>

<template>
  <RouterLink v-if="to" ref="surface" :to="to" class="magnetic-button" :aria-label="ariaLabel" :style="{ '--mag-x': `${offset.x}px`, '--mag-y': `${offset.y}px` }" @pointermove="move" @pointerleave="reset">
    <span class="magnetic-button__shine" aria-hidden="true"></span><span class="magnetic-button__content"><slot /></span>
  </RouterLink>
  <a v-else ref="surface" :href="href" class="magnetic-button" :aria-label="ariaLabel" @pointermove="move" @pointerleave="reset" :style="{ '--mag-x': `${offset.x}px`, '--mag-y': `${offset.y}px` }">
    <span class="magnetic-button__shine" aria-hidden="true"></span><span class="magnetic-button__content"><slot /></span>
  </a>
</template>
