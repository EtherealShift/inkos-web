<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import PaperSuimoArt from '@/components/PaperSuimoArt.vue'
import { NEmpty, NTag } from 'naive-ui'
import { ArrowUpRight, FolderOpen } from '@lucide/vue'
import { contentApi } from '@/api/content'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import { useContent } from '@/composables/useContent'
import type { Category } from '@/types'
import { categoryTone, formatNumber } from '@/lib/ink'

const { categories, loading, error, loadTaxonomy } = useContent()
const failed = ref(false)
const roots = computed(() => categories.value)
const countOf = (category: Category): number => category.articleCount ?? (category.children || []).reduce((sum, child) => sum + (child.articleCount || 0), 0)

const load = async () => {
  failed.value = false
  try {
    categories.value = await contentApi.categories()
  } catch {
    failed.value = true
    await loadTaxonomy()
  }
}
onMounted(load)
</script>

<template>
  <div class="page-width taxonomy-page page-enter">
    <header class="page-header page-header--suimo">
      <PaperSuimoArt class="paper-suimo paper-suimo--header"></PaperSuimoArt>
      <div>
        <p class="page-header__eyebrow">03 — CATEGORIES</p>
        <h1>按类<em>索骥</em></h1>
        <span class="page-header__caption">以类聚文，循类探思。</span>
      </div>
      <span class="title-slip" aria-hidden="true">按类索骥</span>
      <p class="page-header__desc">每个分类是一扇门，推开之后是沿着主题延展的思考。</p>
    </header>

    <LoadingState v-if="loading && !roots.length" :rows="3" />
    <ErrorState v-else-if="failed && !roots.length" :message="error || '分类暂时无法加载'" @retry="load" />
    <n-empty v-else-if="!roots.length" description="尚无分类，稍后再来看看。">
      <template #icon><FolderOpen :size="34" stroke-width="1.2" aria-hidden="true" /></template>
    </n-empty>
    <div v-else class="category-grid">
      <article v-for="category in roots" :key="category.id" class="category-card card-press ink-tone" :data-tone="categoryTone(category.name)">
        <div class="category-card__head">
          <span class="category-card__seal ink-tone" :data-tone="categoryTone(category.name)" aria-hidden="true">{{ (category.name || '类').slice(0, 1) }}</span>
          <div>
            <h2>
              <RouterLink :to="{ name: 'archive', query: { categoryId: category.id } }">{{ category.name }}</RouterLink>
            </h2>
            <p class="category-card__count">{{ formatNumber(countOf(category)) }} 篇文章</p>
          </div>
          <RouterLink :to="{ name: 'archive', query: { categoryId: category.id } }" class="category-card__go" :aria-label="`查看分类：${category.name}`"><ArrowUpRight :size="18" aria-hidden="true" /></RouterLink>
        </div>
        <p v-if="category.description" class="category-card__desc">{{ category.description }}</p>
        <div v-if="category.children?.length" class="category-card__children">
          <RouterLink v-for="child in category.children" :key="child.id" :to="{ name: 'archive', query: { categoryId: child.id } }">
            <n-tag round :bordered="false" size="small">#{{ child.name }}<small v-if="child.articleCount != null"> {{ child.articleCount }}</small></n-tag>
          </RouterLink>
        </div>
      </article>
    </div>
  </div>
</template>
