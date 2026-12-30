<script setup lang="ts">
import { computed, h, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { NButton, NDataTable, NDrawer, NDrawerContent, NEmpty, NInput, NPagination, NSelect, NStatistic, NTag, useDialog, useMessage, type DataTableColumns } from 'naive-ui'
import { Plus, ArrowLeft, ArrowUpRight, Eye, Pencil, Search, FileText, FolderTree, Tags, Quote, AlertTriangle } from 'lucide-vue-next'
import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { contentApi } from '@/api/content'
import { workspaceApi, type Id } from '@/api/workspace'
import { can, articleStatuses, flattenCategories } from '@/lib/workspace'
import { formatDateTime } from '@/lib/format'
import type { ArticleDetail, Category, Tag, PageResult, ArticleListItem } from '@/types'

const route = useRoute(), router = useRouter()
const dialog = useDialog(), message = useMessage()
const keyword = ref(''), status = ref(''), categoryId = ref(''), tagId = ref(''), orderBy = ref('updateTime')
const page = ref(1), loading = ref(false), error = ref(''), busy = ref<Id | null>(null)
const articles = ref<PageResult<ArticleListItem> | null>(null), categories = ref<Category[]>([]), tags = ref<Tag[]>([])
const selectedId = ref<Id | null>(null), preview = ref<ArticleDetail | null>(null), previewError = ref(''), previewLoading = ref(false)
const previewOpen = computed({ get: () => selectedId.value !== null, set: (value: boolean) => { if (!value) closePreview() } })
const previewHtml = computed(() => DOMPurify.sanitize(preview.value?.contentMd ? marked.parse(preview.value.contentMd) as string : preview.value?.contentHtml || ''))

// Aggregated statistics from existing endpoints (best effort).
const stats = ref({ articles: 0, categories: 0, tags: 0, quotes: 0 })
const statLoading = ref(true)
let statsRequest = 0
const loadStats = async () => {
  if (!can('content:article:list')) { statLoading.value = false; return }
  const current = ++statsRequest
  statLoading.value = true
  const flattenCount = (items: Category[]): number => items.reduce((sum, item) => sum + 1 + flattenCount(item.children || []), 0)
  const [articlePage, categoryList, tagList, quoteList] = await Promise.allSettled([
    contentApi.adminArticles({ pageNum: 1, pageSize: 1 }),
    can('content:category:list') ? contentApi.categories() : Promise.reject(),
    can('content:tag:list') ? contentApi.tags() : Promise.reject(),
    can('content:quote:list') ? contentApi.quotes(200) : Promise.reject(),
  ])
  if (current !== statsRequest) return
  stats.value = {
    articles: articlePage.status === 'fulfilled' ? articlePage.value.total : 0,
    categories: categoryList.status === 'fulfilled' ? flattenCount(categoryList.value) : 0,
    tags: tagList.status === 'fulfilled' ? tagList.value.length : 0,
    quotes: quoteList.status === 'fulfilled' ? quoteList.value.length : 0,
  }
  statLoading.value = false
}

const choices = computed(() => flattenCategories(categories.value))
const statusOptions = [{ label: '全部状态', value: '' }, ...articleStatuses.map((label, index) => ({ label, value: String(index) }))]
const categoryOptions = computed(() => [{ label: '全部分类', value: '' }, ...choices.value.map(item => ({ label: item.label.trim(), value: String(item.id) }))])
const tagOptions = computed(() => [{ label: '全部标签', value: '' }, ...tags.value.map(tag => ({ label: tag.name, value: String(tag.id) }))])
const orderOptions = [{ label: '最近更新', value: 'updateTime' }, { label: '发布时间', value: 'publishedAt' }, { label: '阅读量', value: 'viewCount' }]
const canList = computed(() => can('content:article:list'))

let request = 0, previewRequest = 0
async function load() {
  if (!can('content:article:list')) { error.value = '你没有文章列表权限，请从侧栏选择可用功能。'; return }
  const current = ++request; loading.value = true; error.value = ''
  try {
    const result = await contentApi.adminArticles({ keyword: keyword.value || undefined, status: status.value || undefined, categoryId: categoryId.value || undefined, tagId: tagId.value || undefined, orderBy: orderBy.value, pageNum: page.value, pageSize: 10 })
    if (current === request) { articles.value = result; void loadStats() }
  } catch (e) { if (current === request) error.value = e instanceof Error ? e.message : '文章加载失败' }
  finally { if (current === request) loading.value = false }
}
async function search(nextPage = 1) {
  const query = { keyword: keyword.value.trim() || undefined, status: status.value || undefined, categoryId: categoryId.value || undefined, tagId: tagId.value || undefined, orderBy: orderBy.value, page: String(nextPage) }
  if (JSON.stringify(route.query) === JSON.stringify(query)) await load()
  else await router.push({ path: '/console', query })
}
const submitSearch = () => search(1)
function closePreview() { previewRequest++; selectedId.value = null; preview.value = null; previewError.value = ''; previewLoading.value = false }
async function openPreview(id: Id) {
  if (selectedId.value === id) return closePreview()
  const current = ++previewRequest; selectedId.value = id; preview.value = null; previewError.value = ''; previewLoading.value = true
  try { const article = await contentApi.adminArticle(id); if (current === previewRequest) preview.value = article }
  catch (e) { if (current === previewRequest) previewError.value = e instanceof Error ? e.message : '预览失败' }
  finally { if (current === previewRequest) previewLoading.value = false }
}
const actionNames = { publish: '发布', offline: '下线', recycle: '移入回收站', restore: '恢复为草稿' }
function action(item: ArticleListItem, operation: keyof typeof actionNames) {
  if (busy.value !== null) return
  dialog.warning({
    title: '请确认操作',
    content: `确定将「${item.title}」${actionNames[operation]}？`,
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      busy.value = item.id; error.value = ''
      try {
        await workspaceApi.action(item.id, operation)
        message.success(`「${item.title}」已${actionNames[operation]}。`)
        closePreview(); await load()
        if (!articles.value?.records.length && page.value > 1) await search(page.value - 1)
      } catch (e) { error.value = e instanceof Error ? e.message : '操作失败，请重试'; message.error(error.value) }
      finally { busy.value = null }
    },
  })
}
const statusType = (value?: number | null) => value === 2 ? 'success' : value === 4 ? 'error' : value === 1 ? 'warning' : 'default'
const columns = computed<DataTableColumns<ArticleListItem>>(() => [
  {
    title: '文章', key: 'title', minWidth: 260,
    render: (item) => h('div', { class: 'console-title-cell' }, [
      can('content:article:query')
        ? h('button', { type: 'button', class: 'console-title-link', onClick: () => openPreview(item.id) }, item.title)
        : h('strong', null, item.title),
      h('small', null, `${item.categoryName || '未分类'} · ${item.authorName || '作者未标记'}`),
    ]),
  },
  { title: '状态', key: 'status', width: 96, render: (item) => h(NTag, { size: 'small', type: statusType(item.status), bordered: false, round: true }, { default: () => articleStatuses[item.status ?? 0] }) },
  { title: '阅读 / 点赞', key: 'viewCount', width: 110, render: (item) => h('span', { class: 'console-num' }, `${item.viewCount || 0} / ${item.likeCount || 0}`) },
  { title: '更新时间', key: 'updateTime', width: 150, render: (item) => h('time', { class: 'console-time' }, formatDateTime(item.updateTime)) },
  {
    title: '操作', key: 'actions', width: 300,
    render: (item) => h('div', { class: 'console-actions' }, [
      can('content:article:query') ? h(NButton, { size: 'tiny', quaternary: true, 'aria-label': `预览 ${item.title}`, onClick: () => openPreview(item.id) }, { icon: () => h(Eye, { size: 14 }), default: () => '预览' }) : null,
      item.status !== 4 && can('content:article:edit') && can('content:article:query')
        ? h(NButton, { size: 'tiny', quaternary: true, 'aria-label': `编辑 ${item.title}`, onClick: () => router.push('/console/articles/' + item.id + '/edit') }, { icon: () => h(Pencil, { size: 14 }), default: () => '编辑' })
        : null,
      item.status !== 4 && can('content:article:publish')
        ? h(NButton, { size: 'tiny', quaternary: true, disabled: busy.value !== null, 'aria-label': `${item.status === 2 ? '下线' : '发布'} ${item.title}`, onClick: () => action(item, item.status === 2 ? 'offline' : 'publish') }, { default: () => item.status === 2 ? '下线' : '发布' })
        : null,
      item.status !== 4 && can('content:article:remove')
        ? h(NButton, { size: 'tiny', quaternary: true, type: 'error', disabled: busy.value !== null, 'aria-label': `将 ${item.title} 移入回收站`, onClick: () => action(item, 'recycle') }, { default: () => '回收' })
        : null,
      item.status === 4 && can('content:article:restore')
        ? h(NButton, { size: 'tiny', quaternary: true, disabled: busy.value !== null, 'aria-label': `恢复 ${item.title} 为草稿`, onClick: () => action(item, 'restore') }, { default: () => '恢复' })
        : null,
      item.status === 2 && item.visibility === 0
        ? h(NButton, { size: 'tiny', quaternary: true, tag: 'a', 'aria-label': `阅读：${item.title}`, onClick: () => router.push('/article/' + item.slug) }, { icon: () => h(ArrowUpRight, { size: 14 }), default: () => '阅读' })
        : null,
    ]),
  },
])

watch(() => route.query, query => {
  keyword.value = String(query.keyword || ''); status.value = String(query.status || '')
  categoryId.value = String(query.categoryId || ''); tagId.value = String(query.tagId || '')
  orderBy.value = String(query.orderBy || 'updateTime'); page.value = Math.max(1, Number(query.page) || 1)
  closePreview(); void load()
}, { immediate: true })
void loadStats()
Promise.all([contentApi.categories(), contentApi.tags()]).then(([tree, cloud]) => { categories.value = tree; tags.value = cloud }).catch(() => undefined)
onBeforeUnmount(() => { request++; previewRequest++ })
</script>

<template>
  <div class="console-page">
    <header class="workspace-heading">
      <div>
        <h2>文章管理</h2>
        <p>从一份草稿，到一次分享。</p>
      </div>
      <RouterLink v-if="can('content:article:add')" to="/console/articles/new" class="btn-primary-link"><Plus :size="18" aria-hidden="true" /> 写文章</RouterLink>
    </header>

    <p v-if="$route.query.denied" class="form-error denied-notice" role="alert">
      <AlertTriangle :size="16" style="vertical-align:-3px" /> 没有访问该功能的权限，已为你返回文章管理。请从侧栏选择可用功能，或联系管理员申请权限。
    </p>

    <section class="stat-grid" aria-label="内容统计">
      <article class="stat-card">
        <span class="stat-card__icon"><FileText :size="20" aria-hidden="true" /></span>
        <n-statistic label="文章" :value="statLoading ? '…' : stats.articles" :tabular-nums="true" />
      </article>
      <article class="stat-card">
        <span class="stat-card__icon"><FolderTree :size="20" aria-hidden="true" /></span>
        <n-statistic label="分类" :value="statLoading ? '…' : stats.categories" :tabular-nums="true" />
      </article>
      <article class="stat-card">
        <span class="stat-card__icon"><Tags :size="20" aria-hidden="true" /></span>
        <n-statistic label="标签" :value="statLoading ? '…' : stats.tags" :tabular-nums="true" />
      </article>
      <article class="stat-card">
        <span class="stat-card__icon"><Quote :size="20" aria-hidden="true" /></span>
        <n-statistic label="语句" :value="statLoading ? '…' : stats.quotes" :tabular-nums="true" />
      </article>
    </section>

    <form class="workspace-filters" role="search" @submit.prevent="submitSearch">
      <div class="workspace-filter-search">
        <n-input v-model:value="keyword" size="large" clearable placeholder="搜索标题、摘要" aria-label="搜索后台文章" @keyup.enter="submitSearch" @clear="submitSearch">
          <template #prefix><Search :size="16" aria-hidden="true" /></template>
        </n-input>
        <n-button type="primary" size="large" attr-type="submit">搜索</n-button>
      </div>
      <div class="workspace-filter-row">
        <n-select v-model:value="status" :options="statusOptions" placeholder="文章状态" aria-label="文章状态" @update:value="search(1)" />
        <n-select v-model:value="categoryId" :options="categoryOptions" placeholder="分类" aria-label="分类" @update:value="search(1)" />
        <n-select v-model:value="tagId" :options="tagOptions" placeholder="标签" aria-label="标签" @update:value="search(1)" />
        <n-select v-model:value="orderBy" :options="orderOptions" placeholder="排序" aria-label="排序" @update:value="search(1)" />
      </div>
    </form>

    <div class="archive-summary" aria-live="polite">
      <span>{{ loading ? '正在读取内容…' : '共 ' + (articles?.total || 0) + ' 篇文章' }}</span>
      <span>草稿与私密内容仅在工作台可见</span>
    </div>

    <div v-if="error" class="form-error" role="alert">
      {{ error }} <n-button size="tiny" quaternary @click="load">重试</n-button>
    </div>

    <p v-if="!canList && !error" class="permission-empty-hint" role="status">当前账号没有文章列表权限，已为你隐藏文章表格。</p>
    <section v-if="canList" class="console-table-wrap" :aria-busy="loading">
      <n-data-table
        remote
        :columns="columns"
        :data="articles?.records || []"
        :loading="loading"
        :bordered="false"
        :single-line="false"
        :row-key="(row: ArticleListItem) => row.id"
        :scroll-x="1020"
        size="medium"
      >
        <template #empty>
          <n-empty description="没有匹配的文章">
            <template #extra>
              <n-button size="small" secondary @click="router.push({ path: '/console' })">清除筛选</n-button>
            </template>
          </n-empty>
        </template>
      </n-data-table>
    </section>
    <section v-else-if="!error" class="permission-empty">
      <n-empty description="暂无可用的文章管理权限，请从侧栏选择可用功能或联系管理员。">
        <template #extra>
          <n-button secondary @click="router.push({ path: '/console', query: { denied: '1' } })">查看可用功能</n-button>
        </template>
      </n-empty>
    </section>

    <nav v-if="canList && (articles?.pages || 0) > 1" class="archive-pagination" aria-label="后台分页">
      <n-pagination :page="page" :page-count="articles?.pages || 1" :disabled="loading" @update:page="(next: number) => search(next)" />
    </nav>

    <n-drawer v-model:show="previewOpen" placement="right" :width="680" :native-scrollbar="false">
      <n-drawer-content :title="preview?.title || '文章预览'" closable>
        <p v-if="previewLoading" class="muted" role="status">正在读取正文…</p>
        <p v-else-if="previewError" class="form-error" role="alert">{{ previewError }}</p>
        <div v-else-if="preview" class="workspace-preview">
          <h2>{{ preview.title }}</h2>
          <div class="article-content" v-html="previewHtml"></div>
        </div>
        <template #footer>
          <div class="drawer-footer-actions">
            <n-button v-if="preview" secondary @click="router.push('/console/articles/' + preview.id + '/edit')"><template #icon><Pencil :size="15" /></template>编辑</n-button>
            <n-button quaternary @click="closePreview"><template #icon><ArrowLeft :size="15" /></template>关闭预览</n-button>
          </div>
        </template>
      </n-drawer-content>
    </n-drawer>
  </div>
</template>
