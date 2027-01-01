<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NButton, NEmpty, NInput, NPagination, NTag } from 'naive-ui'
import { Search, ArrowUpRight, Clock3 } from '@lucide/vue'
import { contentApi } from '@/api/content'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import { escapeHtml, formatDate, stripHtml } from '@/lib/format'
import type { PageResult, SearchResult } from '@/types'

const route = useRoute(), router = useRouter()
const keyword = ref(typeof route.query.keyword === 'string' ? route.query.keyword : '')
const page = computed(() => /^\d+$/.test(String(route.query.pageNum || '')) ? Math.max(1, Math.min(100000, Number(route.query.pageNum))) : 1)
const queryKeyword = computed(() => (typeof route.query.keyword === 'string' ? route.query.keyword.trim() : ''))
const result = ref<PageResult<SearchResult> | null>(null)
const loading = ref(false), error = ref(''), searched = ref(false)
const activeKeyword = ref('')
let request = 0

// Highlight on the raw text, then escape each segment so user content can never inject markup.
const highlight = (text: string, word: string) => {
  if (!word) return escapeHtml(text)
  const pattern = new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')
  let output = ''
  let lastIndex = 0
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0
    output += escapeHtml(text.slice(lastIndex, index)) + `<mark>${escapeHtml(match[0])}</mark>`
    lastIndex = index + match[0].length
  }
  return output + escapeHtml(text.slice(lastIndex))
}

const fetchResults = async () => {
  const current = ++request
  const word = queryKeyword.value
  activeKeyword.value = word
  if (!word) { result.value = null; loading.value = false; error.value = ''; searched.value = false; return }
  loading.value = true; error.value = ''; searched.value = true
  try {
    const pageResult = await contentApi.search({ keyword: word, pageNum: page.value, pageSize: 8 })
    if (current === request) result.value = pageResult
  } catch (e) {
    if (current === request) { error.value = e instanceof Error ? e.message : '搜索失败，请稍后重试'; result.value = null }
  } finally { if (current === request) loading.value = false }
}
const submit = () => {
  const word = keyword.value.trim()
  void router.push({ name: 'search', query: word ? { keyword: word, pageNum: 1 } : {} })
}
const goPage = (next: number) => { void router.push({ name: 'search', query: { keyword: queryKeyword.value, pageNum: next > 1 ? next : undefined } }) }
const records = computed(() => result.value?.records || [])
const pages = computed(() => result.value?.pages || 0)
const total = computed(() => result.value?.total || 0)
watch(() => route.query, () => { keyword.value = queryKeyword.value; void fetchResults() }, { immediate: true })
onBeforeUnmount(() => { request++ })
</script>

<template>
  <div class="page-width search-page page-enter">
    <header class="page-header page-header--suimo">
      <PaperSuimoArt class="paper-suimo paper-suimo--header"></PaperSuimoArt>
      <div>
        <p class="page-header__eyebrow">02 — SEARCH</p>
        <h1>寻字<em>觅句</em></h1>
        <span class="page-header__caption">于墨海之中，寻一字一句。</span>
      </div>
      <span class="title-slip" aria-hidden="true">寻字觅句</span>
      <p class="page-header__desc">输入关键词，检索文章标题与正文内容。</p>
    </header>

    <form class="search-hero-form card-press" role="search" @submit.prevent="submit">
      <n-input v-model:value="keyword" size="large" clearable placeholder="输入关键词，如：架构、阅读、MySQL" aria-label="搜索关键词" maxlength="100" class="search-hero-form__input" @keyup.enter="submit" @clear="submit">
        <template #prefix><Search :size="18" aria-hidden="true" /></template>
      </n-input>
      <n-button type="primary" size="large" attr-type="submit">搜索</n-button>
    </form>

    <div v-if="searched" class="archive-summary" aria-live="polite">
      <span>{{ loading ? '正在检索…' : `关于「${activeKeyword}」共找到 ${total} 条结果` }}</span>
    </div>

    <section class="search-results" :aria-busy="loading" aria-label="搜索结果">
      <LoadingState v-if="loading && !records.length" :rows="3" />
      <ErrorState v-else-if="error" :message="error" title="搜索暂时不可用" @retry="fetchResults" />
      <div v-else-if="!searched" class="search-tips">
        <n-empty description="输入关键词开始搜索，可按标题或正文检索文章。">
          <template #icon><Search :size="34" stroke-width="1.2" aria-hidden="true" /></template>
        </n-empty>
        <div class="search-suggest" aria-label="热门关键词建议">
          <span>试试：</span>
          <n-tag v-for="word in ['架构', '阅读', '随笔', '系统设计']" :key="word" round :bordered="false" style="cursor:pointer" @click="keyword = word; submit()">{{ word }}</n-tag>
        </div>
      </div>
      <div v-else-if="!records.length" class="archive-empty">
        <n-empty description="没有找到相关文章">
          <template #extra>
            <p>换个关键词试试，或到 <router-link to="/archive" class="text-link">文章档案</router-link> 中按分类、标签浏览。</p>
          </template>
        </n-empty>
      </div>
      <ul v-else class="search-list" :class="{ 'is-refreshing': loading }">
        <li v-for="item in records" :key="item.article.id" class="search-item card-press">
          <div class="search-item__meta">
            <span class="search-item__category">{{ item.article.categoryName || '未分类' }}</span>
            <span>{{ formatDate(item.article.publishedAt) }}</span>
          </div>
          <router-link :to="`/article/${item.article.slug}`" class="search-item__title" v-html="highlight(item.article.title, activeKeyword)"></router-link>
          <p v-if="item.snippet" class="search-item__snippet" v-html="highlight(stripHtml(item.snippet), activeKeyword)"></p>
          <p v-else-if="item.article.summary" class="search-item__snippet" v-html="highlight(item.article.summary, activeKeyword)"></p>
          <div class="search-item__foot">
            <span><Clock3 :size="13" aria-hidden="true" /> {{ item.article.readingMinutes || 1 }} 分钟</span>
            <router-link :to="`/article/${item.article.slug}`" class="text-link">阅读全文 <ArrowUpRight :size="14" aria-hidden="true" /></router-link>
          </div>
        </li>
      </ul>
    </section>

    <nav v-if="pages > 1" class="archive-pagination" aria-label="搜索结果分页">
      <n-pagination :page="page" :page-count="pages" :disabled="loading" @update:page="goPage" />
    </nav>
  </div>
</template>
