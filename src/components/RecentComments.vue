<script setup lang="ts">
import { MessageCircle } from '@lucide/vue'
import { RouterLink } from 'vue-router'
import type { RecentComment } from '@/types'
import { relativeTime } from '@/lib/ink'

defineProps<{ items: RecentComment[]; loading?: boolean }>()

const linkOf = (item: RecentComment) => {
  const slug = item.articleSlug || item.slug
  return slug ? `/article/${slug}#comments` : '/archive'
}
const displayName = (item: RecentComment) => item.authorName || item.guestName || '访客'
const firstChar = (item: RecentComment) => Array.from(displayName(item))[0] || '客'
</script>

<template>
  <section class="recent-comments" aria-labelledby="recent-comments-title">
    <header class="recent-comments__head">
      <div>
        <p class="section-heading__eyebrow">茶余 · 闲谈</p>
        <h2 id="recent-comments-title" class="scroll-title"><span>最近评论</span></h2>
      </div>
      <MessageCircle :size="20" aria-hidden="true" class="recent-comments__icon" />
    </header>
    <div v-if="loading && !items.length" class="recent-comments__skeleton" aria-hidden="true">
      <i v-for="n in 3" :key="n"></i>
    </div>
    <ul v-else-if="items.length" class="recent-comments__list">
      <li v-for="item in items.slice(0, 4)" :key="item.id" class="recent-comments__item">
        <span class="recent-comments__avatar" aria-hidden="true">{{ firstChar(item) }}</span>
        <div class="recent-comments__body">
          <p class="recent-comments__meta">
            <strong>{{ displayName(item) }}</strong>
            <time v-if="item.createTime">{{ relativeTime(item.createTime) }}</time>
          </p>
          <p class="recent-comments__text">{{ item.content }}</p>
          <RouterLink v-if="item.articleTitle" :to="linkOf(item)" class="recent-comments__link">
            — 评于《{{ item.articleTitle }}》
          </RouterLink>
        </div>
      </li>
    </ul>
    <p v-else class="muted recent-comments__empty">评论区静悄悄的，等你来说一句。</p>
  </section>
</template>
