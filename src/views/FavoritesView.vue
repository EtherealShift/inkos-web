<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { NButton, NEmpty, NPagination } from 'naive-ui'
import { Star } from '@lucide/vue'
import { contentApi } from '@/api/content'
import ArticleCard from '@/components/ArticleCard.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import { authenticated } from '@/lib/session'
import type { ArticleListItem, PageResult } from '@/types'

const router = useRouter()
const favorites = ref<PageResult<ArticleListItem> | null>(null)
const page = ref(1)
const loading = ref(false)
const error = ref('')
let request = 0
const records = computed(() => favorites.value?.records || [])
const pages = computed(() => favorites.value?.pages || 0)

const load = async () => {
  const current = ++request
  loading.value = true; error.value = ''
  try {
    const result = await contentApi.favorites({ pageNum: page.value, pageSize: 8 })
    if (current === request) favorites.value = result
  } catch (e) { if (current === request) error.value = e instanceof Error ? e.message : '收藏加载失败' }
  finally { if (current === request) loading.value = false }
}
const goPage = (next: number) => { page.value = next; window.scrollTo({ top: 0, behavior: 'smooth' }); void load() }
onMounted(() => { if (!authenticated.value) { void router.replace({ name: 'login', query: { redirect: '/favorites' } }); return } void load() })
</script>

<template>
  <div class="page-width favorites-page page-enter">
    <header class="page-header page-header--suimo">
      <PaperSuimoArt class="paper-suimo paper-suimo--header"></PaperSuimoArt>
      <div>
        <p class="page-header__eyebrow">05 — FAVORITES</p>
        <h1>收藏<em>书笺</em></h1>
        <span class="page-header__caption">凡心所喜，皆藏于此。</span>
      </div>
      <span class="title-slip" aria-hidden="true">收藏书笺</span>
      <p class="page-header__desc">在文章页点击「收藏」，将值得重读的文字留在这里。</p>
    </header>

    <div v-if="!authenticated" class="archive-empty">
      <n-empty description="请先登录后查看收藏">
        <template #extra><n-button type="primary" @click="router.push({ name: 'login', query: { redirect: '/favorites' } })">去登录</n-button></template>
      </n-empty>
    </div>
    <LoadingState v-else-if="loading && !records.length" :rows="3" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <div v-else-if="!records.length" class="archive-empty">
      <n-empty description="还没有收藏的文章">
        <template #icon><Star :size="34" stroke-width="1.2" aria-hidden="true" /></template>
        <template #extra>
          <p>遇到喜欢的文章，点一下「收藏」就能随时回来阅读。</p>
          <n-button type="primary" ghost @click="router.push('/archive')">去档案看看</n-button>
        </template>
      </n-empty>
    </div>
    <div v-else>
      <div class="archive-summary"><span>共收藏 {{ favorites?.total || 0 }} 篇文章</span></div>
      <div class="favorites-list" :class="{ 'is-refreshing': loading }">
        <ArticleCard v-for="(article, index) in records" :key="article.id" :article="article" :index="(page - 1) * 8 + index" />
      </div>
    </div>

    <nav v-if="pages > 1" class="archive-pagination" aria-label="收藏分页">
      <n-pagination :page="page" :page-count="pages" :disabled="loading" @update:page="goPage" />
    </nav>
  </div>
</template>
