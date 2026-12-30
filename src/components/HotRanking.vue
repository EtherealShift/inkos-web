<script setup lang="ts">
import { ArrowUpRight, Flame, Eye } from '@lucide/vue'
import { RouterLink } from 'vue-router'
import type { ArticleListItem } from '@/types'
import { categoryTone, formatNumber } from '@/lib/ink'

defineProps<{ items: ArticleListItem[]; loading?: boolean }>()
</script>

<template>
  <section class="hot-ranking" aria-labelledby="hot-ranking-title">
    <header class="hot-ranking__head">
      <div>
        <p class="section-heading__eyebrow">热读榜</p>
        <h2 id="hot-ranking-title" class="scroll-title"><span>读者最爱的<span class="heading-dot">。</span></span></h2>
      </div>
      <Flame :size="22" class="hot-ranking__flame" aria-hidden="true" />
    </header>
    <div v-if="loading && !items.length" class="hot-ranking__skeleton" aria-hidden="true">
      <i v-for="n in 4" :key="n"></i>
    </div>
    <ol v-else-if="items.length" class="hot-ranking__list">
      <li v-for="(item, index) in items.slice(0, 6)" :key="item.id" class="hot-ranking__item">
        <span class="hot-ranking__no" :class="{ 'is-top': index < 3 }" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
        <div class="hot-ranking__body">
          <RouterLink :to="`/article/${item.slug}`" class="hot-ranking__title">{{ item.title }}<ArrowUpRight :size="14" aria-hidden="true" /></RouterLink>
          <span class="hot-ranking__meta">
            <span v-if="item.categoryName" class="ink-tone" :data-tone="categoryTone(item.categoryName)">{{ item.categoryName }}</span>
            <span class="hot-ranking__views"><Eye :size="12" aria-hidden="true" /> {{ formatNumber(item.viewCount) }}</span>
          </span>
        </div>
      </li>
    </ol>
    <p v-else class="muted hot-ranking__empty">热读榜整理中，先去档案里翻一翻。</p>
  </section>
</template>
