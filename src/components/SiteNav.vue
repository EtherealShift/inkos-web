<script setup lang="ts">
import { ArrowUpRight, Menu, X } from 'lucide-vue-next'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { authenticated } from '@/lib/session'

const route = useRoute()
const open = ref(false)
const scrolled = ref(false)
let frame = 0

const close = () => {
  open.value = false
}
const syncScroll = () => {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => { scrolled.value = window.scrollY > 24 })
}
const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') close()
}

watch(() => route.fullPath, close)
onMounted(() => {
  syncScroll()
  window.addEventListener('scroll', syncScroll, { passive: true })
  window.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  window.removeEventListener('scroll', syncScroll)
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <header class="site-header" :class="{ 'site-header--scrolled': scrolled, 'site-header--menu-open': open }">
    <div class="site-header__inner">
      <RouterLink class="brand-lockup" to="/" @click="close" aria-label="返回砚知首页">
        <span class="brand-mark" aria-hidden="true">砚</span>
        <span>
          <strong>砚知</strong>
          <small>YANZHI · JOURNAL</small>
        </span>
      </RouterLink>

      <button class="nav-toggle" type="button" :aria-expanded="open" :aria-label="open ? '关闭导航' : '打开导航'" @click="open = !open">
        <X v-if="open" :size="20" stroke-width="1.5" />
        <Menu v-else :size="20" stroke-width="1.5" />
      </button>

      <nav class="main-nav" :class="{ 'main-nav--open': open }" aria-label="主导航">
        <RouterLink to="/" :class="{ active: route.name === 'home' }" @click="close">首页</RouterLink>
        <RouterLink to="/archive" :class="{ active: route.name === 'archive' }" @click="close">文章档案</RouterLink>
        <RouterLink :to="authenticated ? '/console' : '/login'" class="nav-workspace" :class="{ active: route.meta.workspace || route.name === 'login' }" @click="close">
          工作台 <ArrowUpRight :size="14" stroke-width="1.5" />
        </RouterLink>
      </nav>

      <div class="signal-status" aria-label="服务状态">
        <span class="nav-season">一笔一墨，皆有所知</span>
      </div>
    </div>
  </header>
</template>
