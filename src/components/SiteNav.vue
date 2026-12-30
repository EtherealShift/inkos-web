<script setup lang="ts">
import { ArrowUpRight, Menu, Moon, Sun } from '@lucide/vue'
import { NButton, NDrawer, NDrawerContent } from 'naive-ui'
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
        <button
          type="button"
          class="theme-toggle"
          role="switch"
          :aria-checked="themeState.isNight.value"
          :aria-label="themeState.isNight.value ? '切换到宣纸色日读' : '切换到墨色夜读'"
          :title="themeState.isNight.value ? '切换到日读' : '切换到夜读'"
          @click="themeState.toggle()"
        >
          <span class="theme-toggle__track" aria-hidden="true">
            <i class="theme-toggle__thumb"><Sun v-if="!themeState.isNight.value" :size="13" /><Moon v-else :size="13" /></i>
          </span>
          <span class="theme-toggle__label" aria-hidden="true">{{ themeState.isNight.value ? '夜读' : '日读' }}</span>
        </button>
        <n-button quaternary circle class="nav-burger" :aria-label="drawerOpen ? '关闭导航菜单' : '打开导航菜单'" :aria-expanded="drawerOpen" @click="drawerOpen = true">
          <template #icon><Menu :size="20" stroke-width="1.6" /></template>
        </n-button>
      </div>
    </div>

    <n-drawer v-model:show="drawerOpen" placement="right" :width="290" :native-scrollbar="false">
      <n-drawer-content :title="undefined" closable>
        <template #header>
          <span class="drawer-brand">
            <span class="seal seal--sm" aria-hidden="true">砚</span> 砚知
            <em class="drawer-brand__slip" aria-hidden="true">题签</em>
          </span>
        </template>
        <nav class="drawer-nav" aria-label="移动端导航">
          <RouterLink v-for="(item, index) in navItems" :key="item.to" :to="item.to" :class="{ active: active(item.name) }" @click="close">
            <span class="drawer-nav__index" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
            <span class="nav-label">{{ item.label }}</span>
          </RouterLink>
          <RouterLink :to="accountLink.to" class="drawer-account" :class="{ active: accountActive }" @click="close">{{ accountLink.label }}</RouterLink>
        </nav>
        <template #footer>
          <div class="drawer-theme">
            <span><Moon :size="15" style="vertical-align:-2px" /> 夜读模式</span>
            <button
              type="button"
              class="theme-toggle theme-toggle--drawer"
              role="switch"
              :aria-checked="themeState.isNight.value"
              :aria-label="themeState.isNight.value ? '切换到宣纸色日读' : '切换到墨色夜读'"
              @click="themeState.toggle()"
            >
              <span class="theme-toggle__track" aria-hidden="true">
                <i class="theme-toggle__thumb"><Sun v-if="!themeState.isNight.value" :size="13" /><Moon v-else :size="13" /></i>
              </span>
            </button>
          </div>
          <p class="drawer-foot-note">一笔一墨，皆有所知</p>
        </template>
      </n-drawer-content>
    </n-drawer>
  </header>
</template>
