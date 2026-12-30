<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import {
  NConfigProvider, NDialogProvider, NGlobalStyle, NLoadingBarProvider, NMessageProvider,
  NNotificationProvider, NBackTop, zhCN, dateZhCN,
} from 'naive-ui'
import SiteNav from '@/components/SiteNav.vue'
import { setupGlobalMicroMotion, bindReveal, setupMagnets } from '@/composables/useMicroMotion'
import { naiveOverrides, naiveTheme } from '@/lib/theme'

const route = useRoute()
const mainContent = ref<HTMLElement | null>(null)
const shell = ref<HTMLElement | null>(null)
const scrollProgress = ref(0)
let progressFrame = 0

const updateProgress = () => {
  progressFrame = 0
  const max = document.documentElement.scrollHeight - window.innerHeight
  scrollProgress.value = max > 0 ? Math.min(1, window.scrollY / max) : 0
}
const onScroll = () => { if (!progressFrame) progressFrame = requestAnimationFrame(updateProgress) }

// 路由切换：焦点管理 + 对新页面内容重新绑定浮现 / 磁吸（一次性观察，幂等）
watch(() => route.name, async (nextName, previousName) => {
  if (!previousName || nextName === previousName) return
  await nextTick()
  mainContent.value?.focus({ preventScroll: true })
  bindReveal(mainContent.value)
  setupMagnets(mainContent.value)
})

// 回顶按钮：弹性按压反馈（NBackTop 挂载在 body 下，需手动绑定）
let backTopCleanup: (() => void) | undefined

onMounted(() => {
  setupGlobalMicroMotion()
  updateProgress()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
  backTopCleanup = bindBackTop()
})
onBeforeUnmount(() => {
  cancelAnimationFrame(progressFrame)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  backTopCleanup?.()
})

function bindBackTop() {
  const el = document.querySelector<HTMLElement>('.n-back-top')
  if (!el) return
  const press = () => el.classList.add('is-pressed')
  const release = () => window.setTimeout(() => el.classList.remove('is-pressed'), 140)
  el.addEventListener('pointerdown', press)
  el.addEventListener('pointerup', release)
  el.addEventListener('pointerleave', release)
  return () => {
    el.removeEventListener('pointerdown', press)
    el.removeEventListener('pointerup', release)
    el.removeEventListener('pointerleave', release)
  }
}
</script>

<template>
  <n-config-provider
    :theme="naiveTheme"
    :theme-overrides="naiveOverrides"
    :locale="zhCN"
    :date-locale="dateZhCN"
    :css-vars="true"
  >
    <n-global-style />
    <n-loading-bar-provider>
      <n-notification-provider placement="top-right">
        <n-dialog-provider>
          <n-message-provider placement="top">
            <div ref="shell" class="app-shell">
              <a class="skip-link" href="#main-content">跳到主要内容</a>
              <!-- 全站滚动进度：弹性刻度条 -->
              <div class="site-progress" aria-hidden="true" :style="{ '--progress': scrollProgress.toFixed(4) }"><i></i></div>
              <SiteNav />
              <main id="main-content" ref="mainContent" class="site-main" tabindex="-1">
                <RouterView v-slot="{ Component, route: viewRoute }">
                  <Transition name="page" mode="out-in">
                    <component :is="Component" :key="viewRoute.path" />
                  </Transition>
                </RouterView>
              </main>
              <footer class="site-footer">
                <div class="site-footer__inner page-width">
                  <div class="footer-brand-block">
                    <span class="seal seal--sm" aria-hidden="true">砚</span>
                    <div>
                      <p class="footer-brand">砚知 <span>YANZHI · JOURNAL</span></p>
                      <p class="footer-motto">一方砚台，安放所思所知。</p>
                    </div>
                    <span class="footer-slips" aria-hidden="true">
                      <em>字里行间</em>
                      <em>与你相见</em>
                    </span>
                  </div>
                  <nav class="footer-links" aria-label="页脚导航">
                    <RouterLink to="/archive">文章档案</RouterLink>
                    <RouterLink to="/categories">分类</RouterLink>
                    <RouterLink to="/tags">标签</RouterLink>
                    <RouterLink to="/search">搜索</RouterLink>
                    <RouterLink to="/about">关于</RouterLink>
                    <RouterLink to="/favorites">我的收藏</RouterLink>
                  </nav>
                  <div class="footer-note">
                    <span>© 2026 砚知 · 字里行间，与你相见</span>
                    <span class="footer-fret" aria-hidden="true"></span>
                  </div>
                </div>
              </footer>
              <n-back-top :right="28" :bottom="36" :visibility-height="720" style="z-index: 40">
                <span class="back-top-seal" aria-label="回到顶部">回顶</span>
              </n-back-top>
            </div>
          </n-message-provider>
        </n-dialog-provider>
      </n-notification-provider>
    </n-loading-bar-provider>
  </n-config-provider>
</template>
