<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { Plus, ArrowLeft, ArrowRight, ArrowUpRight, X, Eye, Pencil } from 'lucide-vue-next'
import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { contentApi } from '@/api/content'
import { workspaceApi, type Id } from '@/api/workspace'
import { can, articleStatuses, flattenCategories } from '@/lib/workspace'
import type { ArticleDetail, Category, Tag, PageResult, ArticleListItem } from '@/types'
import SearchField from '@/components/SearchField.vue'
const route = useRoute(), router = useRouter()
const keyword = ref(''), status = ref(''), categoryId = ref(''), tagId = ref(''), orderBy = ref('updateTime')
const page = ref(1), loading = ref(false), error = ref(''), notice = ref(''), busy = ref<Id | null>(null)
const articles = ref<PageResult<ArticleListItem> | null>(null), categories = ref<Category[]>([]), tags = ref<Tag[]>([])
const selectedId = ref<Id | null>(null), preview = ref<ArticleDetail | null>(null), previewError = ref(''), previewLoading = ref(false)
const previewHtml = computed(() => DOMPurify.sanitize(preview.value?.contentMd ? marked.parse(preview.value.contentMd) as string : preview.value?.contentHtml || ''))
const choices = computed(() => flattenCategories(categories.value))
let request = 0, previewRequest = 0
async function load() {
  if (!can('content:article:list')) { error.value = '你没有文章列表权限，请从侧栏选择可用功能。'; return }
  const current = ++request; loading.value = true; error.value = ''
  try {
    const result = await contentApi.adminArticles({ keyword: keyword.value || undefined, status: status.value || undefined, categoryId: categoryId.value || undefined, tagId: tagId.value || undefined, orderBy: orderBy.value, pageNum: page.value, pageSize: 10 })
    if (current === request) articles.value = result
  } catch (e) { if (current === request) error.value = e instanceof Error ? e.message : '文章加载失败' }
  finally { if (current === request) loading.value = false }
}
async function search(nextPage = 1) {
  const query = { keyword: keyword.value.trim() || undefined, status: status.value || undefined, categoryId: categoryId.value || undefined, tagId: tagId.value || undefined, orderBy: orderBy.value, page: String(nextPage) }
  if (JSON.stringify(route.query) === JSON.stringify(query)) await load()
  else await router.push({ path: '/console', query })
}
function closePreview() { previewRequest++; selectedId.value = null; preview.value = null; previewError.value = ''; previewLoading.value = false }
async function openPreview(id: Id) {
  if (selectedId.value === id) return closePreview()
  const current = ++previewRequest; selectedId.value = id; preview.value = null; previewError.value = ''; previewLoading.value = true
  try { const article = await contentApi.adminArticle(id); if (current === previewRequest) preview.value = article }
  catch (e) { if (current === previewRequest) previewError.value = e instanceof Error ? e.message : '预览失败' }
  finally { if (current === previewRequest) previewLoading.value = false }
}
const actionNames = { publish: '发布', offline: '下线', recycle: '移入回收站', restore: '恢复为草稿' }
async function action(item: ArticleListItem, operation: keyof typeof actionNames) {
  if (busy.value !== null) return
  if (!window.confirm('确定将「' + item.title + '」' + actionNames[operation] + '？')) return
  busy.value = item.id; error.value = ''; notice.value = ''
  try {
    await workspaceApi.action(item.id, operation)
    notice.value = '「' + item.title + '」已' + actionNames[operation] + '。'
    closePreview(); await load()
    if (!articles.value?.records.length && page.value > 1) await search(page.value - 1)
  } catch (e) { error.value = e instanceof Error ? e.message : '操作失败，请重试' }
  finally { busy.value = null }
}
watch(() => route.query, query => {
  keyword.value = String(query.keyword || ''); status.value = String(query.status || '')
  categoryId.value = String(query.categoryId || ''); tagId.value = String(query.tagId || '')
  orderBy.value = String(query.orderBy || 'updateTime'); page.value = Math.max(1, Number(query.page) || 1)
  closePreview(); void load()
}, { immediate: true })
Promise.all([contentApi.categories(), contentApi.tags()]).then(([tree, cloud]) => { categories.value = tree; tags.value = cloud }).catch(() => undefined)
onBeforeUnmount(() => { request++; previewRequest++ })
</script>
<template>
  <div class="console-page">
    <header class="workspace-heading"><div><h2>文章管理</h2><p>从一份草稿，到一次分享。</p></div><RouterLink v-if="can('content:article:add')" to="/console/articles/new" class="button button--solid"><Plus :size="18" /> 写文章</RouterLink></header>
    <p v-if="$route.query.denied" class="form-error" role="alert">没有访问该功能的权限。</p>
    <form class="workspace-filters" role="search" @submit.prevent="search()">
      <div class="archive-search"><SearchField v-model="keyword" label="搜索后台文章" @clear="search()" /><button class="button button--solid" type="submit">搜索</button></div>
      <div class="workspace-filter-row"><label>文章状态<select aria-label="文章状态" v-model="status" @change="search()"><option value="">全部状态</option><option v-for="(label, index) in articleStatuses" :key="index" :value="String(index)">{{ label }}</option></select></label>
      <label>分类<select aria-label="分类" v-model="categoryId" @change="search()"><option value="">全部分类</option><option v-for="item in choices" :key="item.id" :value="String(item.id)">{{ item.label }}</option></select></label>
      <label>标签<select aria-label="标签" v-model="tagId" @change="search()"><option value="">全部标签</option><option v-for="tag in tags" :key="tag.id" :value="String(tag.id)">{{ tag.name }}</option></select></label>
      <label>排序<select aria-label="排序" v-model="orderBy" @change="search()"><option value="updateTime">最近更新</option><option value="publishedAt">发布时间</option><option value="viewCount">阅读量</option></select></label></div>
    </form>
    <div class="archive-summary" aria-live="polite"><span>{{ loading ? '正在读取内容…' : '共 ' + (articles?.total || 0) + ' 篇文章' }}</span><span>草稿与私密内容仅在工作台可见</span></div>
    <div v-if="error" class="form-error" role="alert">{{ error }} <button class="text-button" @click="load">重试</button></div>
    <p v-if="notice" role="status" class="save-notice">{{ notice }}</p>
    <section class="workspace-list" :aria-busy="loading">
      <p v-if="!loading && !articles?.records.length && !error" class="archive-empty">没有匹配的文章。试试调整筛选，或写下第一篇文章。</p>
      <article v-for="item in articles?.records" :key="item.id" class="workspace-item">
        <div class="workspace-item-top"><div class="workspace-title"><button v-if="can('content:article:query')" type="button" :aria-expanded="selectedId === item.id" @click="openPreview(item.id)">{{ item.title }}</button><strong v-else>{{ item.title }}</strong><small>{{ item.categoryName || '未分类' }} · {{ item.authorName || '作者未标记' }}</small></div><span :class="['status-label', { 'status-label--published': item.status === 2 }]">{{ articleStatuses[item.status ?? 0] }}</span></div>
        <div class="workspace-item-bottom"><time>{{ item.updateTime?.replace('T', ' ').slice(0, 16) || '—' }}</time><div class="workspace-actions">
          <button v-if="can('content:article:query')" class="text-button" @click="openPreview(item.id)"><Eye :size="15" /> 预览</button>
          <RouterLink v-if="item.status !== 4 && can('content:article:edit') && can('content:article:query')" :to="'/console/articles/' + item.id + '/edit'" class="text-button"><Pencil :size="15" /> 编辑</RouterLink>
          <button v-if="item.status !== 4 && can('content:article:publish')" class="text-button" :disabled="busy !== null" @click="action(item, item.status === 2 ? 'offline' : 'publish')">{{ item.status === 2 ? '下线' : '发布' }}</button>
          <button v-if="item.status !== 4 && can('content:article:remove')" class="text-button danger-text" :disabled="busy !== null" @click="action(item, 'recycle')">移入回收站</button>
          <button v-if="item.status === 4 && can('content:article:restore')" class="text-button" :disabled="busy !== null" @click="action(item, 'restore')">恢复为草稿</button>
          <RouterLink v-if="item.status === 2 && item.visibility === 0" :to="'/article/' + item.slug" :aria-label="'阅读：' + item.title" class="text-button">阅读 <ArrowUpRight :size="15" /></RouterLink>
        </div></div>
        <section v-if="selectedId === item.id" id="article-preview" class="workspace-preview" aria-label="文章预览"><div class="section-heading"><h3>文章预览</h3><button class="text-button" @click="closePreview"><X :size="16" /> 关闭预览</button></div><p v-if="previewLoading" role="status">正在读取正文…</p><p v-else-if="previewError" role="alert">{{ previewError }}</p><template v-else-if="preview"><h3>{{ preview.title }}</h3><div class="article-content" v-html="previewHtml"></div></template></section>
      </article>
    </section>
    <nav v-if="(articles?.pages || 0) > 1 || page > 1" class="pagination" aria-label="后台分页"><button aria-label="上一页" :disabled="loading || page <= 1" @click="search(page - 1)"><ArrowLeft :size="16" /></button><span>第 {{ page }} 页 / 共 {{ articles?.pages || 0 }} 页</span><button aria-label="下一页" :disabled="loading || page >= (articles?.pages || 0)" @click="search(page + 1)"><ArrowRight :size="16" /></button></nav>
  </div>
</template>
