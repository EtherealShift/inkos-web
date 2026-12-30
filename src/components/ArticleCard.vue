<script setup lang="ts">
import { Heart, MessageCircle, Clock3, ArrowUpRight } from 'lucide-vue-next'
import { NTag } from 'naive-ui'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { formatDate } from '@/lib/format'
import type { ArticleListItem } from '@/types'

const props = defineProps<{ article: ArticleListItem; featured?: boolean; index?: number }>()
const dateLabel = computed(() => formatDate(props.article.publishedAt))
const cover = computed(() => props.article.coverUrl || '')
</script>

<template>
  <article class="article-card" :class="{ 'article-card--featured': featured }">
    <div v-if="cover || featured" class="article-card__cover" :class="{ 'article-card__cover--empty': !cover }" aria-hidden="true">
      <img v-if="cover" :src="cover" :alt="`${article.title} 的封面`" loading="lazy" decoding="async" />
      <div v-else class="article-card__cover-motif">
        <span class="seal seal--sm">砚</span>
        <svg viewBox="0 0 200 90" fill="none"><path d="M0 70 C40 46 70 62 100 44 C130 26 160 56 200 38" stroke="currentColor" stroke-width="1" opacity=".45" /><path d="M0 82 C50 66 90 80 130 66 C160 56 180 66 200 60" stroke="currentColor" stroke-width=".7" opacity=".3" /></svg>
      </div>
    </div>
    <div class="article-card__body">
      <div class="article-card__meta">
        <span class="article-card__category">{{ article.categoryName || '未分类' }}</span>
        <span>{{ dateLabel }}</span>
      </div>
      <RouterLink :to="`/article/${article.slug}`" class="article-card__title">
        {{ article.title }} <ArrowUpRight :size="17" stroke-width="1.5" aria-hidden="true" />
      </RouterLink>
      <p v-if="article.summary" class="article-card__summary">{{ article.summary }}</p>
      <div v-if="article.tags?.length" class="article-card__tags">
        <n-tag v-for="tag in article.tags.slice(0, 4)" :key="tag" size="small" :bordered="false" round>#{{ tag }}</n-tag>
      </div>
      <div class="article-card__foot">
        <span class="article-card__author">{{ article.authorName || '砚知作者' }}</span>
        <span class="article-card__stats">
          <span><Clock3 :size="13" aria-hidden="true" /> {{ article.readingMinutes || 1 }} 分钟</span>
          <span><Heart :size="13" aria-hidden="true" /> {{ article.likeCount || 0 }}</span>
          <span><MessageCircle :size="13" aria-hidden="true" /> {{ article.commentCount || 0 }}</span>
        </span>
      </div>
    </div>
  </article>
</template>
