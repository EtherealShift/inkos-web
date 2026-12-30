<script setup lang="ts">
import { computed } from 'vue'
import { ListTree } from 'lucide-vue-next'

const props = defineProps<{ html: string; prefix?: string }>()
interface TocItem { id: string; text: string; level: number }

const items = computed<TocItem[]>(() => {
  const doc = new DOMParser().parseFromString(`<div id="toc-root">${props.html}</div>`, 'text/html')
  const root = doc.getElementById('toc-root')
  if (!root) return []
  return Array.from(root.querySelectorAll('h1, h2, h3, h4')).map((heading, index) => ({
    id: `toc-${index + 1}`,
    text: (heading.textContent || '').trim(),
    level: Number(heading.tagName.slice(1)),
  })).filter(item => item.text)
})

const prefix = () => props.prefix || ''
const toTop = () => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
const scrollTo = (id: string) => {
  const el = document.getElementById(`${prefix()}${id}`)
  if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
}
</script>

<template>
  <nav class="toc-panel" aria-label="文章目录">
    <p class="aside-title"><ListTree :size="14" aria-hidden="true" /> 目录</p>
    <ul v-if="items.length" class="toc-list">
      <li v-for="item in items" :key="item.id" :style="{ paddingLeft: `${(item.level - 1) * 12}px` }">
        <a :href="`#${prefix()}${item.id}`" @click.prevent="scrollTo(item.id)">{{ item.text }}</a>
      </li>
    </ul>
    <p v-else class="toc-empty">本文暂无目录</p>
    <button type="button" class="back-link toc-back" @click="toTop">回到顶部</button>
  </nav>
</template>
