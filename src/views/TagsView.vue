<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import PaperSuimoArt from '@/components/PaperSuimoArt.vue'
import { NEmpty } from 'naive-ui'
import { Hash } from '@lucide/vue'
import { contentApi } from '@/api/content'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import type { Tag } from '@/types'
import { categoryTone } from '@/lib/ink'

const tags = ref<Tag[]>([])
const loading = ref(true)
const error = ref('')
const sorted = computed(() => [...tags.value].sort((a, b) => (b.articleCount || 0) - (a.articleCount || 0) || a.name.localeCompare(b.name, 'zh-CN')))
const maxCount = computed(() => Math.max(1, ...sorted.value.map(tag => tag.articleCount || 0)))
const sizeClass = (tag: Tag) => {
  const ratio = (tag.articleCount || 0) / maxCount.value
  return ratio >= 0.8 ? 'size-xl' : ratio >= 0.5 ? 'size-lg' : ratio >= 0.25 ? 'size-md' : 'size-sm'
}

const load = async () => {
  loading.value = true; error.value = ''
  try { tags.value = (await contentApi.tags()) || [] }
  catch (e) { error.value = e instanceof Error ? e.message : '标签加载失败' }
  finally { loading.value = false }
}
onMounted(load)
</script>

<template>
  <div class="page-width taxonomy-page page-enter">
    <header class="page-header page-header--suimo">
      <PaperSuimoArt class="paper-suimo paper-suimo--header"></PaperSuimoArt>
      <div>
        <p class="page-header__eyebrow">04 — TAGS</p>
        <h1>星罗<em>标签</em></h1>
        <span class="page-header__caption">字随文生，标以聚思。</span>
      </div>
      <span class="title-slip" aria-hidden="true">星罗标签</span>
      <p class="page-header__desc">标签是文章之间的暗线。点击任意标签，查看使用它的所有文章。</p>
    </header>

    <LoadingState v-if="loading" :rows="2" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <n-empty v-else-if="!sorted.length" description="尚无标签，稍后再来看看。">
      <template #icon><Hash :size="34" stroke-width="1.2" aria-hidden="true" /></template>
    </n-empty>
    <div v-else class="tag-cloud-page" aria-label="全部标签">
      <span class="tag-cloud-page__slip" aria-hidden="true">标 · 签</span>
      <RouterLink v-for="tag in sorted" :key="tag.id" :to="{ name: 'archive', query: { tagId: tag.id } }" class="tag-pill" :class="sizeClass(tag)" :data-tone="categoryTone(tag.name)">
        <span>#{{ tag.name }}</span>
        <small v-if="tag.articleCount != null">{{ tag.articleCount }}</small>
      </RouterLink>
    </div>
  </div>
</template>
