<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch, h } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter, RouterLink } from 'vue-router'
import { ArrowLeft, Save, Send, Eye, PenLine, Image } from 'lucide-vue-next'
import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { NButton, NForm, NFormItem, NInput, NSelect, NTabPane, NTabs, NCard, NTag, useMessage, type FormInst, type FormRules, type SelectOption } from 'naive-ui'
import { contentApi } from '@/api/content'
import { workspaceApi, type ArticleForm } from '@/api/workspace'
import { can, flattenCategories, articleStatuses } from '@/lib/workspace'
import type { Category, Tag } from '@/types'

const route = useRoute(), router = useRouter(), message = useMessage()
const form = reactive<ArticleForm>({ title: '', slug: '', summary: '', coverUrl: '', contentMd: '', categoryId: null, tagIds: [], visibility: 0 })
const status = ref(0), loading = ref(true), saving = ref(false), error = ref(''), notice = ref(''), saved = ref('')
const categories = ref<Category[]>([]), tags = ref<Tag[]>([]), mode = ref<'edit' | 'preview'>('edit')
const formRef = ref<FormInst | null>(null)
const html = computed(() => DOMPurify.sanitize(marked.parse(form.contentMd || '') as string))
const choices = computed(() => flattenCategories(categories.value))
const dirty = computed(() => !!saved.value && !loading.value && JSON.stringify(form) !== saved.value)
const editable = computed(() => status.value !== 4 && can(form.id == null ? 'content:article:add' : 'content:article:edit'))
const wordCount = computed(() => Array.from(form.contentMd.replace(/\s/g, '')).length)
const charCount = computed(() => form.contentMd.length)
const tagOptions = computed<SelectOption[]>(() => tags.value.map(tag => ({ label: tag.name, value: String(tag.id) })))
const categoryOptions = computed<SelectOption[]>(() => [{ label: '未分类', value: '' }, ...choices.value.map(item => ({ label: item.label.trim(), value: String(item.id) }))])
const visibilityOptions = [{ label: '公开', value: 0 }, { label: '私密（仅工作台可见）', value: 1 }]
// The API may return numeric or string ids; normalize against tag/category options.
const selectedTags = computed<string[]>({ get: () => form.tagIds.map(id => String(id)), set: (value) => { form.tagIds = value.map(value => tags.value.find(tag => String(tag.id) === value)?.id ?? value) } })
const selectedCategory = computed<string>({ get: () => form.categoryId == null ? '' : String(form.categoryId), set: (value) => { form.categoryId = value === '' ? null : (choices.value.find(item => String(item.id) === value)?.id ?? value) } })
const rules: FormRules = {
  title: { required: true, message: '请填写文章标题', trigger: ['blur', 'input'] },
  contentMd: { required: true, message: '请填写正文内容', trigger: ['blur', 'input'] },
}

let disposed = false
async function load() {
  loading.value = true; error.value = ''
  try {
    const [tree, cloud, article] = await Promise.all([contentApi.categories(), contentApi.tags(), route.params.id ? contentApi.adminArticle(String(route.params.id)) : Promise.resolve(null)])
    if (disposed) return
    categories.value = tree; tags.value = cloud
    if (article) {
      if (!article.tagIds) throw new Error('后端尚未提供编辑所需的标签数据，请先升级并重启后端。')
      Object.assign(form, { id: article.id, title: article.title, slug: article.slug, summary: article.summary || '', coverUrl: article.coverUrl || '', contentMd: article.contentMd || '', categoryId: article.categoryId ?? null, tagIds: [...article.tagIds], visibility: article.visibility ?? 0 })
      status.value = article.status ?? 0
    }
    saved.value = JSON.stringify(form)
  } catch (e) { error.value = e instanceof Error ? e.message : '文章加载失败' }
  finally { if (!disposed) loading.value = false }
}
async function save(publish = false) {
  if (saving.value || !editable.value) return
  try { await formRef.value?.validate() } catch { message.warning('请先填写标题和正文'); return }
  saving.value = true; error.value = ''; notice.value = ''
  let stored = false
  try {
    const body = { ...form, tagIds: [...form.tagIds] }
    const created = form.id == null
    if (created) form.id = await workspaceApi.create(body)
    else await workspaceApi.update(body)
    saved.value = JSON.stringify(form); stored = true
    if (publish) { await workspaceApi.action(form.id!, 'publish'); status.value = 2 }
    notice.value = publish ? '文章已发布。' : status.value === 2 ? '已保存并更新线上文章。' : '草稿已保存。'
    message.success(notice.value)
    // Keep the saved editor mounted under its canonical URL so a second click cannot create another draft.
    saving.value = false
    if (created) await router.replace('/console/articles/' + form.id + '/edit')
  } catch (e) { error.value = (stored && publish ? '文章已保存，但发布失败：' : '') + (e instanceof Error ? e.message : '保存失败，请重试。'); message.error(error.value) }
  finally { saving.value = false }
}
onBeforeRouteLeave(() => !saving.value && (!dirty.value || window.confirm('有尚未保存的修改，确定离开？')))
const unload = (event: BeforeUnloadEvent) => { if (dirty.value || saving.value) event.preventDefault() }
const shortcut = (event: KeyboardEvent) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); void save() } }
onMounted(async () => { await load(); await nextTick(); if (disposed) return; window.addEventListener('beforeunload', unload); window.addEventListener('keydown', shortcut) })
onBeforeUnmount(() => { disposed = true; window.removeEventListener('beforeunload', unload); window.removeEventListener('keydown', shortcut) })
</script>

<template>
  <div class="editor-page">
    <RouterLink to="/console" class="back-link"><ArrowLeft :size="16" aria-hidden="true" /> 返回文章列表</RouterLink>
    <header class="workspace-heading">
      <div>
        <h2>{{ form.id == null ? '写一篇新文章' : '编辑文章' }}</h2>
        <p>{{ articleStatuses[status] }} · {{ wordCount }} 字<span v-if="dirty"> · 尚未保存</span></p>
      </div>
      <n-tag v-if="status === 2" type="success" :bordered="false" round>已发布</n-tag>
      <n-tag v-else-if="status === 4" type="error" :bordered="false" round>回收站</n-tag>
      <n-tag v-else-if="form.id != null" :bordered="false" round>{{ articleStatuses[status] }}</n-tag>
    </header>

    <div v-if="loading" class="workspace-skeleton" role="status" aria-label="正在准备稿纸">
      <n-input placeholder="正在准备稿纸…" disabled />
    </div>
    <div v-if="error" role="alert" class="form-error">
      {{ error }} <n-button v-if="!saved" size="tiny" quaternary @click="load">重新加载</n-button>
    </div>
    <p v-if="notice" class="save-notice" role="status">{{ notice }}</p>

    <n-form v-if="!loading && saved" ref="formRef" :model="form" :rules="rules" label-placement="top" :disabled="saving || !editable" class="editor-form" @submit.prevent="save()">
      <n-form-item label="文章标题" path="title" class="editor-title-item">
        <n-input v-model:value="form.title" size="large" maxlength="200" placeholder="给这份思考一个名字" aria-label="文章标题" />
      </n-form-item>

      <div class="editor-mobile-switch" aria-label="编辑模式">
        <button type="button" :aria-pressed="mode === 'edit'" @click="mode = 'edit'"><PenLine :size="16" /> 编辑</button>
        <button type="button" :aria-pressed="mode === 'preview'" @click="mode = 'preview'"><Eye :size="16" /> 预览</button>
      </div>

      <div class="editor-panels" :data-mode="mode">
        <n-form-item label="Markdown 正文" path="contentMd" class="editor-source">
          <n-input v-model:value="form.contentMd" type="textarea" :autosize="{ minRows: 18, maxRows: 60 }" spellcheck="false" placeholder="从一段文字开始… # 标题、**加粗**、`代码`，写作从第一行开始。" aria-label="Markdown 正文" class="editor-textarea" />
        </n-form-item>
        <section class="editor-preview" aria-label="实时预览">
          <n-tabs type="line" size="small" :value="'preview'">
            <n-tab-pane name="preview" tab="阅读预览" />
          </n-tabs>
          <article v-if="form.contentMd" class="article-content editor-preview__content" v-html="html"></article>
          <p v-else class="muted">开始写作，文字将在这里实时呈现。</p>
        </section>
      </div>

      <n-card class="editor-options" title="文章设置" size="small">
        <div class="field-grid">
          <n-form-item label="分类">
            <n-select v-model:value="selectedCategory" :options="categoryOptions" aria-label="分类" placeholder="未分类" />
          </n-form-item>
          <n-form-item label="可见性">
            <n-select v-model:value="form.visibility" :options="visibilityOptions" aria-label="可见性" />
          </n-form-item>
          <n-form-item label="URL 标识">
            <n-input v-model:value="form.slug" maxlength="220" placeholder="留空由标题生成" aria-label="URL 标识" />
          </n-form-item>
          <n-form-item label="封面 URL">
            <n-input v-model:value="form.coverUrl" maxlength="512" placeholder="https://…" aria-label="封面 URL">
              <template #prefix><Image :size="15" aria-hidden="true" /></template>
            </n-input>
          </n-form-item>
          <n-form-item label="摘要" class="field-wide">
            <n-input v-model:value="form.summary" type="textarea" :autosize="{ minRows: 2, maxRows: 5 }" maxlength="500" show-count placeholder="留空由正文生成" aria-label="摘要" />
          </n-form-item>
          <n-form-item label="标签" class="field-wide">
            <n-select v-model:value="selectedTags" multiple filterable clearable :options="tagOptions" :placeholder="tags.length ? '选择或搜索标签' : '尚无标签，可在标签管理中创建'" aria-label="标签" />
            <p v-if="!tags.length" class="muted" style="margin-top:6px">尚无标签，可在标签管理中创建。</p>
          </n-form-item>
        </div>
      </n-card>

      <div class="editor-savebar">
        <span class="muted">{{ saving ? '正在保存，请稍候…' : dirty ? '修改尚未保存' : '内容已保存' }} · 共 {{ charCount }} 字符</span>
        <div>
          <n-button v-if="editable" secondary size="large" attr-type="submit" :loading="saving" :disabled="saving">
            <template #icon><Save :size="16" /></template>{{ status === 2 ? '保存并更新线上' : '保存草稿' }}
          </n-button>
          <n-button v-if="editable && status !== 2 && can('content:article:publish')" type="primary" size="large" :loading="saving" :disabled="saving" @click="save(true)">
            <template #icon><Send :size="16" /></template>保存并发布
          </n-button>
        </div>
      </div>
    </n-form>
  </div>
</template>
