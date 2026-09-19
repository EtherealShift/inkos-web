<script setup lang="ts">
import { onMounted, ref } from 'vue'

defineProps<{ lines: string[] }>()
const visible = ref(false)
onMounted(() => requestAnimationFrame(() => { visible.value = true }))
</script>

<template>
  <h1 class="split-reveal" :class="{ 'split-reveal--visible': visible }">
    <span class="sr-only">{{ lines.join('') }}</span>
    <span v-for="(line, lineIndex) in lines" :key="lineIndex" class="split-reveal__line" aria-hidden="true">
      <span v-for="(character, characterIndex) in Array.from(line)" :key="`${lineIndex}-${characterIndex}`" class="split-reveal__character" :style="{ '--character-index': lineIndex * 6 + characterIndex }">{{ character === ' ' ? '\u00a0' : character }}</span>
      <br v-if="lineIndex < lines.length - 1" />
    </span>
  </h1>
</template>
