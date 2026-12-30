<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import { NTag } from 'naive-ui'
import { RouterLink } from 'vue-router'
import { computed } from 'vue'
import type { Category, Tag } from '@/types'
import { categoryTone } from '@/lib/ink'

const props = defineProps<{ categories: Category[]; tags: Tag[] }>()
const categoriesForDisplay = computed(() => {
  const flatten = (items: Category[]): Category[] => items.flatMap(item => [item, ...flatten(item.children || [])])
  return flatten(props.categories)
})
</script>

<template>
  <section class="category-rail" aria-labelledby="category-title">
    <div class="section-heading">
      <div>
        <p class="section-heading__eyebrow">题签</p>
        <h2 id="category-title">沿分类进入</h2>
        <p>按主题浏览文章，找到你的下一条阅读线索。</p>
      </div>
      <RouterLink to="/categories" class="text-link">全部分类 <ArrowUpRight :size="15" aria-hidden="true" /></RouterLink>
    </div>
    <div class="category-rail__items">
      <RouterLink v-for="category in categoriesForDisplay" :key="category.id" :to="{ name: 'archive', query: { categoryId: category.id } }" class="category-link ink-tone" :data-tone="categoryTone(category.name)">
        <span class="category-link__mark" aria-hidden="true">{{ (category.name || '类').slice(0, 1) }}</span>
        <span class="category-link__name">{{ category.name }}<small v-if="category.articleCount != null">{{ category.articleCount }} 篇</small></span>
        <ArrowUpRight :size="17" aria-hidden="true" />
      </RouterLink>
    </div>
    <div v-if="tags.length" class="tag-cloud" aria-label="热门标签">
      <span class="tag-cloud__label">标签云</span>
      <div class="tag-cloud__items">
        <RouterLink v-for="tag in tags.slice(0, 14)" :key="tag.id" :to="{ name: 'archive', query: { tagId: tag.id } }">
          <n-tag :bordered="false" round size="medium" class="tag-cloud__tag">#{{ tag.name }}<small v-if="tag.articleCount != null">{{ tag.articleCount }}</small></n-tag>
        </RouterLink>
      </div>
      <RouterLink to="/tags" class="text-link tag-cloud__more">全部标签 <ArrowUpRight :size="14" aria-hidden="true" /></RouterLink>
    </div>
  </section>
</template>
