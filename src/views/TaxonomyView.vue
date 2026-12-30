<script setup lang="ts">
import { computed, h, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute } from 'vue-router'
import { NButton, NDataTable, NEmpty, NForm, NFormItem, NInput, NInputNumber, NModal, NSelect, NTag, useDialog, useMessage, type DataTableColumns, type FormInst, type FormRules, type SelectOption } from 'naive-ui'
import { Plus, Pencil, Trash2, Search } from '@lucide/vue'
import { workspaceApi, type Id, type ManagedQuote } from '@/api/workspace'
import { can, flattenCategories } from '@/lib/workspace'
import { categoryTone } from '@/lib/ink'
import type { Category, Tag } from '@/types'

const route = useRoute()
const dialog = useDialog(), message = useMessage()
const kind = computed(() => route.meta.kind as 'categories' | 'tags' | 'quotes')
const singular = computed(() => ({ categories: 'category', tags: 'tag', quotes: 'quote' })[kind.value])
const title = computed(() => ({ categories: '分类管理', tags: '标签管理', quotes: '首页语句' })[kind.value])
const description = computed(() => ({ categories: '用清晰的脉络，整理每一份思考。', tags: '让相近的想法，在文字之间相遇。', quotes: '编排首屏主题，也为随笔留一点回响。' })[kind.value])
const unit = computed(() => ({ categories: '分类', tags: '标签', quotes: '语句' })[kind.value])

type Row = { id: Id; headline?: string | null; name?: string; label?: string; slug?: string; description?: string | null; parentId?: Id; sortOrder?: number; content?: string; attribution?: string | null; status?: number; articleCount?: number }
const categories = ref<Category[]>([]), rows = ref<Row[]>([]), keyword = ref(''), loading = ref(false), saving = ref(false), error = ref(''), notice = ref('')
const modalOpen = ref(false), baseline = ref(''), formRef = ref<FormInst | null>(null)
const form = reactive({ id: undefined as Id | undefined, name: '', slug: '', parentId: 0 as Id, description: '', sortOrder: 0, headline: '', content: '', attribution: '', status: 1 })
const filtered = computed(() => rows.value.filter(row => ((row.name || row.content || '') + (row.slug || '') + (row.headline || '') + (row.description || '') + (row.attribution || '')).toLowerCase().includes(keyword.value.trim().toLowerCase())))
const choices = computed<SelectOption[]>(() => flattenCategories(categories.value).filter(row => row.id !== form.id).map(row => ({ label: row.label.trim(), value: row.id as string | number })))
const dirty = computed(() => modalOpen.value && JSON.stringify(form) !== baseline.value)
const permitted = (operation: string) => can('content:' + singular.value + ':' + operation)
const parentOptions = computed<SelectOption[]>(() => [{ label: '顶级分类', value: 0 }, ...choices.value])
const statusOptions: SelectOption[] = [{ label: '启用', value: 1 }, { label: '停用', value: 0 }]
const rules = computed<FormRules>(() => {
  const result: FormRules = {}
  if (kind.value === 'quotes') result.content = { required: true, message: '语句内容不能为空', trigger: ['blur', 'input'] }
  else result.name = { required: true, message: `请填写${unit.value}名称`, trigger: ['blur', 'input'] }
  return result
})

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
  baseline.value = JSON.stringify(form); error.value = ''; notice.value = ''
  modalOpen.value = true
}
function close() { if (!saving.value && (!dirty.value || window.confirm('放弃尚未保存的修改？'))) modalOpen.value = false }
async function save() {
  if (saving.value) return
  if (!(kind.value === 'quotes' ? form.content : form.name).trim()) { message.warning('内容不能只有空白'); return }
  if (kind.value === 'quotes' && !!form.headline.trim() !== !!form.description.trim()) { message.warning('首屏标题和说明请成组填写，或同时留空'); return }
  saving.value = true; error.value = ''
  try {
    if (kind.value === 'categories') await workspaceApi.saveCategory({ id: form.id, name: form.name, slug: form.slug, parentId: form.parentId, description: form.description, sortOrder: form.sortOrder })
    else if (kind.value === 'tags') await workspaceApi.saveTag({ id: form.id, name: form.name, slug: form.slug })
    else await workspaceApi.saveQuote({ id: form.id, content: form.content, attribution: form.attribution, sortOrder: form.sortOrder, status: form.status, headline: form.headline, description: form.description })
    modalOpen.value = false; notice.value = '已保存。'; message.success('已保存'); await load()
  } catch (e) { error.value = e instanceof Error ? e.message : '保存失败，请重试'; message.error(error.value) }
  finally { saving.value = false }
}
function remove(row: Row) {
  if (saving.value) return
  dialog.warning({
    title: `删除${unit.value}`,
    content: `确定删除「${row.name || row.content}」？此操作不能在工作台恢复。`,
    positiveText: '删除',
    negativeText: '取消',
    onPositiveClick: async () => {
      saving.value = true; error.value = ''
      try { await workspaceApi.remove(kind.value, row.id); if (form.id === row.id) modalOpen.value = false; notice.value = '已删除。'; message.success('已删除'); await load() }
      catch (e) { error.value = e instanceof Error ? e.message : '删除失败'; message.error(error.value) }
      finally { saving.value = false }
    },
  })
}

const columns = computed<DataTableColumns<Row>>(() => {
  const base: DataTableColumns<Row> = []
  if (kind.value === 'quotes') {
    base.push(
      { title: '语句内容', key: 'content', minWidth: 220, render: (row) => h('div', { class: 'taxonomy-cell' }, [h('strong', null, row.content), row.headline ? h('small', { class: 'taxonomy-hero-label' }, '首屏主题 · ' + row.headline.split('\n').join(' ')) : null]) },
      { title: '出处', key: 'attribution', width: 110, render: (row) => row.attribution || '未署名' },
      { title: '状态', key: 'status', width: 84, render: (row) => h(NTag, { size: 'small', bordered: false, round: true, type: row.status === 1 ? 'success' : 'default' }, { default: () => row.status === 1 ? '启用' : '停用' }) },
      { title: '排序', key: 'sortOrder', width: 76, render: (row) => row.sortOrder ?? 0 },
    )
  } else {
    base.push(
      { title: '名称', key: 'name', minWidth: 180, render: (row) => h('div', { class: 'taxonomy-cell' }, [h('strong', null, [h('i', { class: `tone-dot ink-tone`, 'data-tone': categoryTone(row.name) }), row.label || row.name]), h('small', null, row.slug || '—')]) },
      ...(kind.value === 'categories' ? [{ title: '描述', key: 'description', minWidth: 200, ellipsis: { tooltip: true }, render: (row: Row) => row.description || '—' }, { title: '文章数', key: 'articleCount', width: 88, render: (row: Row) => row.articleCount ?? '—' }] : [{ title: '文章数', key: 'articleCount', width: 88, render: (row: Row) => row.articleCount ?? '—' }]),
      ...(kind.value === 'categories' ? [{ title: '排序', key: 'sortOrder', width: 76, render: (row: Row) => row.sortOrder ?? 0 }] : []),
    )
  }
  base.push({
    title: '操作', key: 'actions', width: 150,
    render: (row) => h('div', { class: 'console-actions' }, [
      permitted('edit') ? h(NButton, { size: 'tiny', quaternary: true, disabled: saving.value, 'aria-label': `编辑 ${row.name || row.content}`, onClick: () => open(row) }, { icon: () => h(Pencil, { size: 13 }), default: () => '编辑' }) : null,
      permitted('remove') ? h(NButton, { size: 'tiny', quaternary: true, type: 'error', disabled: saving.value, 'aria-label': `删除 ${row.name || row.content}`, onClick: () => remove(row) }, { icon: () => h(Trash2, { size: 13 }), default: () => '删除' }) : null,
    ]),
  })
  return base
})

onBeforeRouteLeave(() => !saving.value && !modalOpen.value && (!dirty.value || window.confirm('有尚未保存的修改，确定离开？')))
const unload = (e: BeforeUnloadEvent) => { if (dirty.value || saving.value) e.preventDefault() }
window.addEventListener('beforeunload', unload)
watch(kind, () => { modalOpen.value = false; keyword.value = ''; void load() }, { immediate: true })
onBeforeUnmount(() => { sequence++; window.removeEventListener('beforeunload', unload) })
</script>

<template>
  <section>
    <header class="workspace-heading">
      <div>
        <p class="workspace-eyebrow">MANAGE — 内容管理</p>
        <h2>{{ title }}</h2>
        <p>{{ description }}</p>
      </div>
      <div class="workspace-heading__actions">
        <span class="title-slip title-slip--compact" aria-hidden="true">{{ title.slice(0, 2) }}</span>
        <n-button v-if="permitted('add')" type="primary" :disabled="saving" @click="open()"><template #icon><Plus :size="17" /></template>新增{{ unit }}</n-button>
      </div>
    </header>

    <div class="taxonomy-toolbar">
      <n-input v-model:value="keyword" clearable size="large" :aria-label="'搜索' + title" :placeholder="kind === 'quotes' ? '搜索语句、主题或出处' : kind === 'tags' ? '搜索标签名称或标识' : '搜索分类名称或标识'">
        <template #prefix><Search :size="16" aria-hidden="true" /></template>
      </n-input>
    </div>

    <p v-if="notice" class="save-notice" role="status">{{ notice }}</p>
    <div v-if="error" class="form-error" role="alert">{{ error }} <n-button v-if="!modalOpen" size="tiny" quaternary @click="load">重试</n-button></div>

    <div class="archive-summary" role="status">
      <span>{{ loading ? '正在读取内容…' : '共 ' + filtered.length + ' 项' }}</span>
      <span v-if="kind === 'quotes'">首页展示启用语句，按排序值轮换</span>
    </div>

    <div class="console-table-wrap taxonomy-table" :aria-busy="loading">
      <n-data-table remote :columns="columns" :data="filtered" :loading="loading" :bordered="false" :single-line="false" :row-key="(row: Row) => row.id" :scroll-x="720" :row-class-name="(row: Row) => `taxonomy-row ink-tone tone-${categoryTone(row.name)}`" />
      <n-empty v-if="!loading && !filtered.length && !error" style="display:none" />
    </div>

    <n-modal v-model:show="modalOpen" preset="card" :title="(form.id == null ? '新增' : '编辑') + unit" style="max-width: 640px" :mask-closable="!dirty" :closable="!saving" :on-mask-click="close">
      <n-form ref="formRef" :model="form" :rules="rules" label-placement="top" :disabled="saving" @submit.prevent="save">
        <div class="field-grid">
          <template v-if="kind === 'quotes'">
            <div class="field-wide hero-copy-editor">
              <h4>首屏主题轮换</h4>
              <p class="muted">标题与说明成组轮换；两项留空时，仅展示下方随笔语句。</p>
              <n-form-item label="首屏标题">
                <n-input v-model:value="form.headline" type="textarea" :autosize="{ minRows: 2, maxRows: 3 }" maxlength="80" placeholder="写下所知，&#10;为未知留白。" />
              </n-form-item>
              <n-form-item label="首屏说明">
                <n-input v-model:value="form.description" type="textarea" :autosize="{ minRows: 2, maxRows: 4 }" maxlength="240" placeholder="与标题一起轮换的说明文字，支持换行" />
              </n-form-item>
              <div v-if="form.headline" class="hero-copy-editor__preview">
                <strong>{{ form.headline }}</strong>
                <p>{{ form.description }}</p>
              </div>
            </div>
            <n-form-item label="语句内容" path="content" class="field-wide">
              <n-input v-model:value="form.content" type="textarea" :autosize="{ minRows: 2, maxRows: 4 }" maxlength="180" show-count />
            </n-form-item>
            <n-form-item label="出处 / 署名">
              <n-input v-model:value="form.attribution" maxlength="80" />
            </n-form-item>
            <n-form-item label="展示状态">
              <n-select v-model:value="form.status" :options="statusOptions" />
            </n-form-item>
          </template>
          <template v-else>
            <n-form-item label="名称" path="name">
              <n-input v-model:value="form.name" maxlength="64" />
            </n-form-item>
            <n-form-item label="URL 标识">
              <n-input v-model:value="form.slug" :maxlength="kind === 'tags' ? 64 : 96" placeholder="留空由名称生成" />
            </n-form-item>
          </template>
          <template v-if="kind === 'categories'">
            <n-form-item label="父分类">
              <n-select v-model:value="form.parentId" :options="parentOptions" />
            </n-form-item>
            <n-form-item label="排序值">
              <n-input-number v-model:value="form.sortOrder" :min="0" :max="2147483647" style="width: 100%" />
            </n-form-item>
            <n-form-item label="描述" class="field-wide">
              <n-input v-model:value="form.description" type="textarea" :autosize="{ minRows: 2, maxRows: 4 }" maxlength="255" show-count />
            </n-form-item>
          </template>
          <n-form-item v-if="kind === 'quotes'" label="排序值" class="field-wide">
            <n-input-number v-model:value="form.sortOrder" :min="0" :max="2147483647" style="width: 100%" />
            <p class="muted" style="margin-top: 4px">数字越小，展示越靠前。</p>
          </n-form-item>
        </div>
      </n-form>
      <template #footer>
        <div class="modal-footer-actions">
          <n-button :disabled="saving" @click="close">取消</n-button>
          <n-button type="primary" :loading="saving" @click="save">保存</n-button>
        </div>
      </template>
    </n-modal>
  </section>
</template>
