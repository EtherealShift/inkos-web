<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import SiteNav from '@/components/SiteNav.vue'

const route = useRoute()
const mainContent = ref<HTMLElement | null>(null)

watch(() => route.name, async (nextName, previousName) => {
  if (!previousName || nextName === previousName) return
  await nextTick()
  mainContent.value?.focus({ preventScroll: true })
})
</script>

<template>
  <div class="app-shell app-shell--paper">
    <a class="skip-link" href="#main-content">跳到主要内容</a>
    <SiteNav />
    <main id="main-content" ref="mainContent" class="site-main" tabindex="-1">
      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in"><component :is="Component" /></Transition>
      </RouterView>
    </main>
    <footer class="site-footer">
      <div class="site-footer__grid">
        <p class="footer-brand">砚知 <span>/ YANZHI</span></p>
        <p>一方砚台，安放所思所知。</p>
        <p class="footer-note">© 2026 砚知 · 字里行间，与你相见</p>
      </div>
    </footer>
  </div>
</template>
