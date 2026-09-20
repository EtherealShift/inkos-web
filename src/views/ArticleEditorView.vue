<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter, RouterLink } from 'vue-router'
import { ArrowLeft, Save, Send, Eye, PenLine } from 'lucide-vue-next'
import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { contentApi } from '@/api/content'
import { workspaceApi, type ArticleForm } from '@/api/workspace'
import { can, flattenCategories, articleStatuses } from '@/lib/workspace'
import type { Category, Tag } from '@/types'
const route = useRoute(), router = useRouter()
const form = reactive<ArticleForm>({ title: '', slug: '', summary: '', coverUrl: '', contentMd: '', categoryId: null, tagIds: [], visibility: 0 })
const status = ref(0), loading = ref(true), saving = ref(false), error = ref(''), notice = ref(''), saved = ref('')
const categories = ref<Category[]>([]), tags = ref<Tag[]>([]), mode = ref<'edit' | 'preview'>('edit')
const html = computed(() => DOMPurify.sanitize(marked.parse(form.contentMd) as string))
const choices = computed(() => flattenCategories(categories.value))
const dirty = computed(() => !!saved.value && !loading.value && JSON.stringify(form) !== saved.value)
const editable = computed(() => status.value !== 4 && can(form.id == null ? 'content:article:add' : 'content:article:edit'))
const wordCount = computed(() => Array.from(form.contentMd.replace(/\s/g, '')).length)
const submitForm = ref<HTMLFormElement | null>(null)
let disposed = false
async function load() {
  loading.value = true; error.value = ''
  try {
    const [tree, cloud, article] = await Promise.all([contentApi.categories(), contentApi.tags(), route.params.id ? contentApi.adminArticle(String(route.params.id)) : Promise.resolve(null)])
    if (disposed) return
    categories.value = tree; tags.value = cloud
    if (article) {
      if (!article.tagIds) throw new Error('后端尚未提供编辑所需的标签数据，请先升级并重启后端。')
      Object.assign(form, { id: article.id, title: article.title, slug: article.slug, summary: article.summary || '', coverUrl: article.coverUrl || '', contentMd: article.contentMd || '', categoryId: article.categoryId ?? null, tagIds: article.tagIds, visibility: article.visibility ?? 0 })
      status.value = article.status ?? 0
    }
    saved.value = JSON.stringify(form)
  } catch (e) { error.value = e instanceof Error ? e.message : '文章加载失败' }
  finally { if (!disposed) loading.value = false }
}
async function save(publish = false) {
  if (saving.value || !editable.value || !submitForm.value?.reportValidity()) return
  if (!form.title.trim() || !form.contentMd.trim()) { error.value = '请填写标题和正文。'; return }
  saving.value = true; error.value = ''; notice.value = ''
  let stored = false
  try {
    const body = { ...form, tagIds: [...form.tagIds] }
    if (form.id == null) form.id = await workspaceApi.create(body)
    else await workspaceApi.update(body)
    saved.value = JSON.stringify(form); stored = true
    if (publish) { await workspaceApi.action(form.id!, 'publish'); status.value = 2 }
    notice.value = publish ? '文章已发布。' : status.value === 2 ? '已保存并更新线上文章。' : '草稿已保存。'
    // Keep the saved editor mounted so a second click cannot create another draft.
    saving.value = false
    if (!route.params.id) await router.replace('/console/articles/' + form.id + '/edit')
  } catch (e) { error.value = (stored && publish ? '文章已保存，但发布失败：' : '') + (e instanceof Error ? e.message : '保存失败，请重试。') }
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
    <RouterLink to="/console" class="back-link"><ArrowLeft :size="16" /> 返回文章</RouterLink>
    <header class="workspace-heading"><div><h2>{{ form.id == null ? '写一篇新文章' : '编辑文章' }}</h2><p>{{ articleStatuses[status] }} · {{ wordCount }} 字<span v-if="dirty"> · 尚未保存</span></p></div></header>
    <p v-if="loading" role="status">正在准备稿纸…</p>
    <div v-if="error" role="alert" class="form-error">{{ error }} <button v-if="!saved" class="text-button" @click="load">重新加载</button></div>
    <p v-if="notice" class="save-notice" role="status">{{ notice }}</p>
    <form v-if="!loading && saved" ref="submitForm" class="editor-form" @submit.prevent="save()">
      <fieldset :disabled="saving || !editable" class="editor-fields">
        <label class="editor-title-field">文章标题<input v-model="form.title" required maxlength="200" placeholder="给这份思考一个名字" /></label>
        <div class="editor-mobile-switch" aria-label="编辑模式"><button type="button" :aria-pressed="mode === 'edit'" @click="mode = 'edit'"><PenLine :size="16" /> 编辑</button><button type="button" :aria-pressed="mode === 'preview'" @click="mode = 'preview'"><Eye :size="16" /> 预览</button></div>
        <div class="editor-panels" :data-mode="mode"><label class="editor-source">Markdown 正文<textarea v-model="form.contentMd" required spellcheck="false" placeholder="从一段文字开始…" /></label><section class="editor-preview" aria-label="实时预览"><h3>阅读预览</h3><div v-if="form.contentMd" class="article-content" v-html="html"></div><p v-else class="muted">开始写作，文字将在这里呈现。</p></section></div>
        <details class="editor-options" open><summary>文章设置</summary><div class="field-grid">
          <label>分类<select v-model="form.categoryId" aria-label="分类"><option :value="null">未分类</option><option v-for="item in choices" :key="item.id" :value="item.id">{{ item.label }}</option></select></label>
          <label>可见性<select v-model="form.visibility" aria-label="可见性"><option :value="0">公开</option><option :value="1">私密（仅工作台可见）</option></select></label>
          <label>URL 标识<input v-model="form.slug" maxlength="220" placeholder="留空由标题生成" /></label><label>封面 URL<input v-model="form.coverUrl" type="url" maxlength="512" placeholder="https://…" /></label>
          <label class="field-wide">摘要<textarea v-model="form.summary" maxlength="500" rows="3" placeholder="留空由正文生成" /></label>
          <fieldset class="field-wide tag-picker"><legend>标签</legend><label v-for="tag in tags" :key="tag.id"><input v-model="form.tagIds" type="checkbox" :value="tag.id" />{{ tag.name }}</label><p v-if="!tags.length" class="muted">尚无标签，可在标签管理中创建。</p></fieldset>
        </div></details>
      </fieldset>
      <div class="editor-savebar"><span class="muted">{{ saving ? '正在保存，请稍候…' : dirty ? '修改尚未保存' : '内容已保存' }}</span><div><button v-if="editable" class="button button--outline" type="submit" :disabled="saving"><Save :size="16" />{{ status === 2 ? '保存并更新线上' : '保存草稿' }}</button><button v-if="editable && status !== 2 && can('content:article:publish')" type="button" class="button button--solid" :disabled="saving" @click="save(true)"><Send :size="16" /> 保存并发布</button></div></div>
    </form>
  </div>
</template>
