<script setup lang="ts">
import { ArrowUpRight, Clock3, Eye } from 'lucide-vue-next'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import type { ArticleListItem } from '@/types'

const props = defineProps<{ article: ArticleListItem; featured?: boolean; index?: number }>()

const dateLabel = computed(() => {
  if (!props.article.publishedAt) return '未标记日期'
  return new Intl.DateTimeFormat('zh-CN', { month: 'short', day: '2-digit', year: 'numeric' }).format(new Date(props.article.publishedAt.replace(' ', 'T')))
})
</script>

<template>
  <article class="article-card" :class="{ 'article-card--featured': featured }">
    <div class="article-card__index">{{ String((index ?? 0) + 1).padStart(2, '0') }}</div>
    <div class="article-card__body">
      <div class="article-card__meta">
        <span>{{ article.categoryName || '未分类' }}</span>
        <span>{{ dateLabel }}</span>
      </div>
      <RouterLink :to="`/article/${article.slug}`" class="article-card__title">
        {{ article.title }}
        <ArrowUpRight :size="18" stroke-width="1.35" />
      </RouterLink>
      <p v-if="article.summary" class="article-card__summary">{{ article.summary }}</p>
      <div class="article-card__foot">
        <span>{{ article.authorName || '砚知作者' }}</span>
        <span class="article-card__stats"><Clock3 :size="13" /> {{ article.readingMinutes || 1 }} min <Eye :size="13" /> {{ article.viewCount || 0 }}</span>
      </div>
    </div>
    <div v-if="featured" class="article-card__signal" aria-hidden="true"><span></span><span></span><span></span></div>
  </article>
</template>
