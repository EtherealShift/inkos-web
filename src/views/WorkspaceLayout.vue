<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { ArrowLeft, FileText, FolderTree, Tags, Quote, LogOut } from 'lucide-vue-next'
import { can, loadWorkspaceUser, workspaceUser } from '@/lib/workspace'
import { contentApi } from '@/api/content'
import { session } from '@/lib/session'
const router = useRouter()
const error = ref('')
const ready = ref(false)
const name = computed(() => workspaceUser.value?.nickname || workspaceUser.value?.username || workspaceUser.value?.user?.nickname || '作者')
const links = [
  { path: '/console', label: '文章管理', icon: FileText, permission: 'content:article:list' },
  { path: '/console/categories', label: '分类管理', icon: FolderTree, permission: 'content:category:list' },
  { path: '/console/tags', label: '标签管理', icon: Tags, permission: 'content:tag:list' },
  { path: '/console/quotes', label: '首页语句', icon: Quote, permission: 'content:quote:list' },
]
async function load() {
  error.value = ''
  try { await loadWorkspaceUser(); ready.value = true } catch (e) { error.value = e instanceof Error ? e.message : '工作台加载失败' }
}
async function logout() {
  const failure = await router.push('/')
  if (failure) return
  const logoutRequest = contentApi.logout()
  session.clear(); workspaceUser.value = null
  await logoutRequest.catch(() => undefined)
}
onMounted(load)
</script>
<template>
  <div class="workspace-shell page-width">
    <aside class="workspace-sidebar">
      <RouterLink to="/" class="back-link"><ArrowLeft :size="16" /> 公开阅读</RouterLink>
      <div class="workspace-identity"><h1>内容工作台</h1><p>{{ name }}，让思考落在纸上。</p></div>
      <nav aria-label="工作台导航"><template v-for="link in links" :key="link.path"><RouterLink v-if="can(link.permission)" :to="link.path" :class="{ selected: link.path === '/console' ? $route.path === '/console' || $route.path.startsWith('/console/articles') : $route.path === link.path }"><component :is="link.icon" :size="18" />{{ link.label }}</RouterLink></template></nav>
      <p class="workspace-sidebar-note">有所思 · 有所记 · 有所知</p>
      <button type="button" class="text-button" @click="logout"><LogOut :size="16" /> 登出</button>
    </aside>
    <div class="workspace-main">
      <div v-if="error" class="error-state" role="alert"><h2>工作台暂时无法加载</h2><p>{{ error }}</p><button class="button button--outline" @click="load">重试</button></div>
      <p v-else-if="!ready" role="status">正在读取工作台…</p>
      <RouterView v-else v-slot="{ Component }"><component :is="Component" :key="$route.path" /></RouterView>
    </div>
  </div>
</template>
