<script setup lang="ts">
import { computed } from 'vue'
import type { PublicStats } from '@/types'
import { formatNumber } from '@/lib/ink'

const props = defineProps<{ stats: PublicStats | null; loading?: boolean }>()

const items = computed(() => {
  const source = props.stats || {}
  const pick = (...keys: string[]) => {
    for (const key of keys) {
      const value = (source as Record<string, unknown>)[key]
      if (typeof value === 'number' && Number.isFinite(value)) return value
    }
    return undefined
  }
  const entries: { label: string; value: number | undefined; icon: string }[] = [
    { label: '文章', value: pick('articleCount', 'articles'), icon: '墨' },
    { label: '评论', value: pick('commentCount', 'comments'), icon: '评' },
    { label: '浏览', value: pick('viewCount', 'views'), icon: '阅' },
    { label: '点赞', value: pick('likeCount', 'likes'), icon: '赞' },
  ]
  const extra: { label: string; value: number | undefined; icon: string }[] = [
    { label: '分类', value: pick('categoryCount', 'categories'), icon: '类' },
    { label: '标签', value: pick('tagCount', 'tags'), icon: '签' },
  ]
  const withValue = entries.filter(item => item.value !== undefined)
  if (withValue.length < 4) {
    for (const item of extra) {
      if (item.value !== undefined && withValue.length < 4) withValue.push(item)
    }
  }
  return withValue
})
</script>

<template>
  <div v-if="loading || items.length" class="stats-strip" role="group" aria-label="站点数据">
    <span class="stats-strip__tag" aria-hidden="true">数 · 据</span>
    <div v-if="loading && !items.length" class="stats-strip__items stats-strip__items--loading" aria-hidden="true">
      <span v-for="n in 4" :key="n" class="stats-strip__skeleton"></span>
    </div>
    <dl v-else class="stats-strip__items">
      <div v-for="item in items" :key="item.label" class="stats-strip__item">
        <dt><span class="stats-strip__icon" aria-hidden="true">{{ item.icon }}</span>{{ item.label }}</dt>
        <dd>{{ formatNumber(item.value) }}</dd>
      </div>
    </dl>
  </div>
</template>
