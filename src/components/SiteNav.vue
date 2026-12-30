<script setup lang="ts">
import { ArrowUpRight, Menu, Moon, Sun } from 'lucide-vue-next'
import { NButton, NDrawer, NDrawerContent, NSwitch } from 'naive-ui'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { authenticated } from '@/lib/session'
import { themeState } from '@/lib/theme'

const route = useRoute()
const drawerOpen = ref(false)
const scrolled = ref(false)
let frame = 0

const navItems = [
  { to: '/', label: '首页', name: ['home'] },
  { to: '/archive', label: '归档', name: ['archive', 'article'] },
  { to: '/categories', label: '分类', name: ['categories'] },
  { to: '/tags', label: '标签', name: ['tags'] },
  { to: '/search', label: '搜索', name: ['search'] },
  { to: '/about', label: '关于', name: ['about'] },
  { to: '/favorites', label: '收藏', name: ['favorites'] },
]
const active = (names: string[]) => names.includes(String(route.name || ''))
const accountLink = computed(() => (authenticated.value ? { to: '/console', label: '工作台', names: ['console', 'article-new', 'article-edit', 'console-categories', 'console-tags', 'console-quotes'] } : { to: `/login?redirect=${encodeURIComponent(route.fullPath)}`, label: '登录', names: ['login'] }))
const accountActive = computed(() => active(accountLink.value.names))

const close = () => { drawerOpen.value = false }
const syncScroll = () => {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => { scrolled.value = window.scrollY > 24 })
}
watch(() => route.fullPath, close)
onMounted(() => {
  syncScroll()
  window.addEventListener('scroll', syncScroll, { passive: true })
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  window.removeEventListener('scroll', syncScroll)
})
</script>

<template>
  <header class="site-header" :class="{ 'site-header--scrolled': scrolled }">
    <div class="site-header__inner">
      <RouterLink class="brand-lockup" to="/" aria-label="返回砚知首页">
        <span class="seal" aria-hidden="true">砚</span>
        <span class="brand-word">
          <strong>砚知</strong>
          <small>YANZHI · JOURNAL</small>
        </span>
      </RouterLink>

      <nav class="main-nav" aria-label="主导航">
        <RouterLink v-for="item in navItems" :key="item.to" :to="item.to" :class="{ active: active(item.name) }" :aria-current="active(item.name) ? 'page' : undefined"><span class="nav-label">{{ item.label }}</span></RouterLink>
        <RouterLink :to="accountLink.to" class="nav-workspace" :class="{ active: accountActive }" :aria-current="accountActive ? 'page' : undefined">
          {{ accountLink.label }} <ArrowUpRight :size="14" stroke-width="1.6" aria-hidden="true" />
        </RouterLink>
      </nav>

      <div class="nav-tools">
        <n-switch :value="themeState.isNight.value" size="small" :aria-label="themeState.isNight.value ? '切换到宣纸色日读' : '切换到墨色夜读'" @update:value="themeState.toggle()">
          <template #checked-icon><Moon :size="13" /></template>
          <template #unchecked-icon><Sun :size="13" /></template>
        </n-switch>
        <span class="nav-tools__label" aria-hidden="true">夜读</span>
        <n-button quaternary circle class="nav-burger" :aria-label="drawerOpen ? '关闭导航菜单' : '打开导航菜单'" :aria-expanded="drawerOpen" @click="drawerOpen = true">
          <template #icon><Menu :size="20" stroke-width="1.6" /></template>
        </n-button>
      </div>
    </div>

    <n-drawer v-model:show="drawerOpen" placement="right" :width="290" :native-scrollbar="false">
      <n-drawer-content :title="undefined" closable>
        <template #header>
          <span class="drawer-brand"><span class="seal seal--sm" aria-hidden="true">砚</span> 砚知</span>
        </template>
        <nav class="drawer-nav" aria-label="移动端导航">
          <RouterLink v-for="item in navItems" :key="item.to" :to="item.to" :class="{ active: active(item.name) }" @click="close"><span class="nav-label">{{ item.label }}</span></RouterLink>
          <RouterLink :to="accountLink.to" class="drawer-account" :class="{ active: accountActive }" @click="close">{{ accountLink.label }}</RouterLink>
        </nav>
        <template #footer>
          <div class="drawer-theme">
            <span><Moon :size="15" style="vertical-align:-2px" /> 夜读模式</span>
            <n-switch :value="themeState.isNight.value" :aria-label="themeState.isNight.value ? '切换到宣纸色日读' : '切换到墨色夜读'" @update:value="themeState.toggle()" />
          </div>
          <p class="drawer-foot-note">一笔一墨，皆有所知</p>
        </template>
      </n-drawer-content>
    </n-drawer>
  </header>
</template>
