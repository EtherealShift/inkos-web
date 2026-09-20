<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute } from 'vue-router'
import { Plus, Pencil, Trash2, X, Check } from 'lucide-vue-next'
import { workspaceApi, type Id, type ManagedQuote } from '@/api/workspace'
import { can, flattenCategories } from '@/lib/workspace'
import type { Category, Tag } from '@/types'
import SearchField from '@/components/SearchField.vue'
const route = useRoute()
const kind = computed(() => route.meta.kind as 'categories' | 'tags' | 'quotes')
const singular = computed(() => ({ categories: 'category', tags: 'tag', quotes: 'quote' })[kind.value])
const title = computed(() => ({ categories: '分类管理', tags: '标签管理', quotes: '首页语句' })[kind.value])
const description = computed(() => ({ categories: '用清晰的脉络，整理每一份思考。', tags: '让相近的想法，在文字之间相遇。', quotes: '编排首屏主题，也为随笔留一点回响。' })[kind.value])
type Row = { id: Id; headline?: string | null; name?: string; label?: string; slug?: string; description?: string | null; parentId?: Id; sortOrder?: number; content?: string; attribution?: string | null; status?: number; articleCount?: number }
const categories = ref<Category[]>([]), rows = ref<Row[]>([]), keyword = ref(''), loading = ref(false), saving = ref(false), error = ref(''), notice = ref(''), editing = ref(false), baseline = ref('')
const editor = ref<HTMLElement | null>(null)
const form = reactive({ id: undefined as Id | undefined, name: '', slug: '', parentId: 0 as Id, description: '', sortOrder: 0, headline: '', content: '', attribution: '', status: 1 })
const filtered = computed(() => rows.value.filter(row => ((row.name || row.content || '') + (row.slug || '') + (row.headline || '') + (row.description || '') + (row.attribution || '')).toLowerCase().includes(keyword.value.trim().toLowerCase())))
const choices = computed(() => flattenCategories(categories.value).filter(row => row.id !== form.id))
const dirty = computed(() => editing.value && JSON.stringify(form) !== baseline.value)
const permitted = (operation: string) => can('content:' + singular.value + ':' + operation)
let sequence = 0
async function load() {
  const current = ++sequence; loading.value = true; error.value = ''
  try {
    if (kind.value === 'categories') { const result = await workspaceApi.categories(); if (current === sequence) { categories.value = result; rows.value = flattenCategories(result) } }
    else { const result: (Tag | ManagedQuote)[] = kind.value === 'tags' ? await workspaceApi.tags() : await workspaceApi.quotes(); if (current === sequence) rows.value = result }
  } catch (e) { if (current === sequence) error.value = e instanceof Error ? e.message : '内容加载失败' }
  finally { if (current === sequence) loading.value = false }
}
async function open(row?: Row) {
  if (saving.value || (dirty.value && !window.confirm('放弃尚未保存的修改？'))) return
  Object.assign(form, { id: row?.id, name: row?.name || '', slug: row?.slug || '', parentId: row?.parentId ?? 0, description: row?.description || '', sortOrder: row?.sortOrder ?? 0, headline: row?.headline || '', content: row?.content || '', attribution: row?.attribution || '', status: row?.status ?? 1 })
  baseline.value = JSON.stringify(form); editing.value = true; error.value = ''; notice.value = ''
  await nextTick(); editor.value?.querySelector('input,textarea')?.dispatchEvent(new Event('focus'))
  ;(editor.value?.querySelector('input,textarea') as HTMLElement | null)?.focus()
}
function close() { if (!saving.value && (!dirty.value || window.confirm('放弃尚未保存的修改？'))) editing.value = false }
async function save() {
  if (saving.value) return
  if (!(kind.value === 'quotes' ? form.content : form.name).trim()) { error.value = '内容不能只有空白。'; return }
  if (kind.value === 'quotes' && !!form.headline.trim() !== !!form.description.trim()) { error.value = '首屏标题和说明请成组填写，或同时留空。'; return }
  saving.value = true; error.value = ''
  try {
    if (kind.value === 'categories') await workspaceApi.saveCategory({ id: form.id, name: form.name, slug: form.slug, parentId: form.parentId, description: form.description, sortOrder: form.sortOrder })
    else if (kind.value === 'tags') await workspaceApi.saveTag({ id: form.id, name: form.name, slug: form.slug })
    else await workspaceApi.saveQuote({ id: form.id, content: form.content, attribution: form.attribution, sortOrder: form.sortOrder, status: form.status, headline: form.headline, description: form.description })
    editing.value = false; notice.value = '已保存。'; await load()
  } catch (e) { error.value = e instanceof Error ? e.message : '保存失败，请重试' }
  finally { saving.value = false }
}
async function remove(row: Row) {
  if (saving.value || !window.confirm('确定删除「' + (row.name || row.content) + '」？此操作不能在工作台恢复。')) return
  saving.value = true; error.value = ''
  try { await workspaceApi.remove(kind.value, row.id); if (form.id === row.id) editing.value = false; notice.value = '已删除。'; await load() }
  catch (e) { error.value = e instanceof Error ? e.message : '删除失败' }
  finally { saving.value = false }
}
onBeforeRouteLeave(() => !saving.value && (!dirty.value || window.confirm('有尚未保存的修改，确定离开？')))
const unload = (e: BeforeUnloadEvent) => { if (dirty.value || saving.value) e.preventDefault() }
window.addEventListener('beforeunload', unload)
watch(() => [form.headline, form.description], () => {
  if (error.value === '首屏标题和说明请成组填写，或同时留空。' && !!form.headline.trim() === !!form.description.trim()) error.value = ''
})
watch(kind, () => { editing.value = false; keyword.value = ''; void load() }, { immediate: true })
onBeforeUnmount(() => { sequence++; window.removeEventListener('beforeunload', unload) })
</script>
<template>
  <section>
    <header class="workspace-heading"><div><h2>{{ title }}</h2><p>{{ description }}</p></div><button v-if="permitted('add')" class="button button--solid" :disabled="saving" @click="open()"><Plus :size="18" />{{ kind === 'quotes' ? '新增语句' : kind === 'tags' ? '新增标签' : '新增分类' }}</button></header>
    <SearchField v-model="keyword" :label="'搜索' + title" :placeholder="kind === 'quotes' ? '搜索语句、主题或出处' : kind === 'tags' ? '搜索标签名称或标识' : '搜索分类名称或标识'" />
    <p v-if="notice" class="save-notice" role="status">{{ notice }}</p>
    <div v-if="error" class="form-error" role="alert">{{ error }} <button v-if="!editing" class="text-button" @click="load">重试</button></div>
    <section v-if="editing" ref="editor" class="taxonomy-editor" :aria-label="form.id == null ? '新增内容' : '编辑内容'"><div class="section-heading"><h3>{{ form.id == null ? '新增' : '编辑' }}{{ kind === 'quotes' ? '语句' : kind === 'tags' ? '标签' : '分类' }}</h3><button class="text-button" :disabled="saving" @click="close"><X :size="16" /> 取消</button></div>
      <form @submit.prevent="save"><fieldset class="field-grid" :disabled="saving">
        <template v-if="kind === 'quotes'"><div class="field-wide hero-copy-editor"><h4>首屏主题轮换</h4><p>标题与说明成组轮换；两项留空时，仅展示下方随笔语句。</p><label>首屏标题<textarea v-model="form.headline" maxlength="80" rows="2" placeholder="写下所知，&#10;为未知留白。" /></label><label>首屏说明<textarea v-model="form.description" maxlength="240" rows="3" placeholder="与标题一起轮换的说明文字，支持换行" /></label><div v-if="form.headline" class="hero-copy-editor__preview"><strong>{{ form.headline }}</strong><p>{{ form.description }}</p></div></div><label class="field-wide">语句内容<textarea v-model="form.content" required maxlength="180" rows="3" /></label><label>出处 / 署名<input v-model="form.attribution" maxlength="80" /></label><label>展示状态<select v-model="form.status" aria-label="展示状态"><option :value="1">启用</option><option :value="0">停用</option></select></label></template>
        <template v-else><label>名称<input v-model="form.name" required maxlength="64" /></label><label>URL 标识<input v-model="form.slug" :maxlength="kind === 'tags' ? 64 : 96" placeholder="留空由名称生成" /></label></template>
        <template v-if="kind === 'categories'"><label>父分类<select v-model="form.parentId" aria-label="父分类"><option :value="0">顶级分类</option><option v-for="item in choices" :key="item.id" :value="item.id">{{ item.label }}</option></select></label><label class="field-wide">描述<textarea v-model="form.description" maxlength="255" rows="3" /></label></template>
        <label v-if="kind !== 'tags'">排序值<input v-model.number="form.sortOrder" type="number" min="0" max="2147483647" step="1" required /><small>数字越小，展示越靠前。</small></label>
        <div class="field-wide"><button type="submit" class="button button--solid"><Check :size="16" />{{ saving ? '正在保存…' : '保存' }}</button></div>
      </fieldset></form>
    </section>
    <div class="archive-summary" role="status"><span>{{ loading ? '正在读取内容…' : '共 ' + filtered.length + ' 项' }}</span><span v-if="kind === 'quotes'">首页展示启用语句，按排序值轮换</span></div>
    <div class="taxonomy-list" :aria-busy="loading"><article v-for="row in filtered" :key="row.id" class="taxonomy-row"><div><h3>{{ row.label || row.name || row.content }}</h3><p v-if="kind === 'quotes' && row.headline" class="taxonomy-hero-label">首屏主题 · {{ row.headline.split('\n').join(' ') }}</p><p v-if="kind === 'quotes'">{{ row.attribution || '未署名' }} · 排序 {{ row.sortOrder }} · {{ row.status === 1 ? '启用' : '停用' }}</p><p v-else>{{ row.slug }}<span v-if="row.description"> · {{ row.description }}</span></p></div><div class="workspace-actions"><button v-if="permitted('edit')" class="text-button" :disabled="saving" @click="open(row)"><Pencil :size="15" /> 编辑</button><button v-if="permitted('remove')" class="text-button danger-text" :disabled="saving" @click="remove(row)"><Trash2 :size="15" /> 删除</button></div></article><p v-if="!loading && !filtered.length && !error" class="archive-empty">{{ keyword ? '没有匹配结果，请调整关键词。' : '尚无内容，点击新增开始整理。' }}</p></div>
  </section>
</template>
