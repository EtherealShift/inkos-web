<script setup lang="ts">
import { ArrowUpRight } from 'lucide-vue-next'
import { RouterLink } from 'vue-router'
import { computed } from 'vue'
import type { Category, Tag } from '@/types'

const props = defineProps<{ categories: Category[]; tags: Tag[] }>()
const categoriesForDisplay = computed(() => {
  const flatten = (items: Category[]): Category[] => items.flatMap(item => [item, ...flatten(item.children || [])])
  return flatten(props.categories)
})
</script>

<template>
  <section class="category-rail" aria-labelledby="category-title">
    <div class="section-heading section-heading--compact">
      <h2 id="category-title">沿着主题进入</h2>
      <RouterLink to="/archive" class="text-link">查看全部 <ArrowUpRight :size="15" /></RouterLink>
    </div>
    <div class="category-rail__items">
      <RouterLink v-for="category in categoriesForDisplay" :key="category.id" :to="{ name: 'archive', query: { categoryId: category.id } }" class="category-link">
        <span>{{ category.name }}</span>
        <ArrowUpRight :size="17" aria-hidden="true" />
      </RouterLink>
    </div>
    <div v-if="tags.length" class="tag-line" aria-label="热门标签">
      <span class="tag-line__label">索引</span>
      <RouterLink v-for="tag in tags.slice(0, 8)" :key="tag.id" :to="{ name: 'archive', query: { tagId: tag.id } }">#{{ tag.name }}</RouterLink>
    </div>
  </section>
</template>
