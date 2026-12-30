<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const progress = ref(0)
const update = () => {
  const max = document.documentElement.scrollHeight - window.innerHeight
  progress.value = max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0
}
onMounted(() => {
  update()
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize', update)
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', update)
  window.removeEventListener('resize', update)
})
const style = computed(() => ({ transform: `scaleX(${progress.value / 100})` }))
</script>

<template><div class="reading-progress" aria-hidden="true"><span :style="style"></span></div></template>
