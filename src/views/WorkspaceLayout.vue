<script setup lang="ts">
import { computed, h, onMounted, ref } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { ArrowLeft, FileText, FolderTree, Tags, Quote, LogOut, LayoutDashboard } from '@lucide/vue'
import { NAvatar, NButton, NDrawer, NDrawerContent, NMenu, NSkeleton, type MenuOption } from 'naive-ui'
import { can, loadWorkspaceUser, workspaceUser } from '@/lib/workspace'
import { contentApi } from '@/api/content'
import { session } from '@/lib/session'

const router = useRouter()
const route = useRoute()
const error = ref('')
const ready = ref(false)
const drawerOpen = ref(false)
const name = computed(() => String(workspaceUser.value?.nickname || workspaceUser.value?.username || workspaceUser.value?.user?.nickname || '作者'))

const links = [
  { path: '/console', label: '文章管理', icon: FileText, permission: 'content:article:list', name: 'console' },
  { path: '/console/categories', label: '分类管理', icon: FolderTree, permission: 'content:category:list', name: 'console-categories' },
  { path: '/console/tags', label: '标签管理', icon: Tags, permission: 'content:tag:list', name: 'console-tags' },
  { path: '/console/quotes', label: '首页语句', icon: Quote, permission: 'content:quote:list', name: 'console-quotes' },
]
const visibleLinks = computed(() => links.filter(link => can(link.permission)))
const menuOptions = computed<MenuOption[]>(() => visibleLinks.value.map(link => ({
  label: link.label,
  key: link.path,
  icon: () => h(link.icon, { size: 18, strokeWidth: 1.6 }),
})))
const activeKey = computed(() => {
  const current = visibleLinks.value.find(link => (link.path === '/console'
    ? route.path === '/console' || route.path.startsWith('/console/articles')
    : route.path === link.path))
  return current?.path || ''
})
const go = (key: string) => { drawerOpen.value = false; void router.push(key) }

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
    <aside class="workspace-sidebar" aria-label="工作台侧栏">
      <RouterLink to="/" class="back-link"><ArrowLeft :size="16" aria-hidden="true" /> 公开阅读</RouterLink>
      <div class="workspace-identity">
        <span class="seal seal--sm" aria-hidden="true">砚</span>
        <div>
          <p class="workspace-identity__no" aria-hidden="true">CONSOLE</p>
          <h1>内容工作台</h1>
          <p>{{ ready ? `${name}，让思考落在纸上。` : '正在读取身份…' }}</p>
        </div>
      </div>
      <nav aria-label="工作台导航" class="workspace-nav">
        <n-menu :options="menuOptions" :value="activeKey" :collapsed-width="64" :indent="18" @update:value="go" />
      </nav>
      <p class="workspace-sidebar-note">有所思 · 有所记 · 有所知</p>
      <n-button quaternary size="small" @click="logout"><template #icon><LogOut :size="16" /></template>登出</n-button>
    </aside>

    <div class="workspace-main">
      <div class="workspace-topbar">
        <n-button quaternary size="small" class="workspace-menu-toggle" aria-label="打开工作台导航" @click="drawerOpen = true">
          <LayoutDashboard :size="16" /> 导航
        </n-button>
        <div class="workspace-topbar__user">
          <n-avatar round :size="30" class="workspace-avatar">{{ name.slice(0, 1) || '砚' }}</n-avatar>
          <span>{{ name }}</span>
        </div>
      </div>
      <div v-if="error" class="error-state" role="alert">
        <p class="error-state__title">工作台暂时无法加载</p>
        <p class="error-state__message">{{ error }}</p>
        <n-button type="primary" ghost @click="load">重试</n-button>
      </div>
      <div v-else-if="!ready" class="workspace-skeleton" role="status" aria-label="正在读取工作台">
        <n-skeleton text :repeat="1" style="width: 30%; height: 28px" />
        <n-skeleton text :repeat="2" style="margin-top: 16px" />
        <n-skeleton :repeat="3" text style="margin-top: 28px; height: 64px" />
      </div>
      <RouterView v-else v-slot="{ Component }"><component :is="Component" :key="$route.path" /></RouterView>
    </div>

    <n-drawer v-model:show="drawerOpen" placement="left" :width="280">
      <n-drawer-content title="内容工作台" closable>
        <nav aria-label="工作台导航（移动端）">
          <n-menu :options="menuOptions" :value="activeKey" @update:value="go" />
        </nav>
        <template #footer>
          <n-button block secondary @click="logout"><template #icon><LogOut :size="16" /></template>登出</n-button>
        </template>
      </n-drawer-content>
    </n-drawer>
  </div>
</template>
