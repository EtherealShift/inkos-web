<script setup lang="ts">
import { ArrowLeft, ArrowUpRight, FileText, LogOut, ShieldCheck, UserRound } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { contentApi } from '@/api/content'
import type { PageResult, UserInfo, ArticleListItem } from '@/types'

const router = useRouter()
const userInfo = ref<UserInfo | null>(null)
const articles = ref<PageResult<ArticleListItem> | null>(null)
const error = ref('')
const loading = ref(true)
const displayName = computed(() => String(userInfo.value?.user?.nickname || userInfo.value?.user?.username || 'InkOS 用户'))

onMounted(async () => {
  try {
    const [info, list] = await Promise.all([contentApi.userInfo(), contentApi.adminArticles({ pageSize: 10 })])
    userInfo.value = info; articles.value = list
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : '登录状态已失效。'
    localStorage.removeItem('inkos_token')
  } finally { loading.value = false }
})
const logout = async () => { await contentApi.logout().catch(() => undefined); localStorage.removeItem('inkos_token'); await router.push('/') }
</script>

<template>
  <div class="page-width console-page">
    <div class="console-topline"><RouterLink to="/" class="back-link"><ArrowLeft :size="15" /> 公开阅读</RouterLink><button type="button" class="text-button" @click="logout"><LogOut :size="15" /> 登出</button></div>
    <header class="console-header"><div><span class="section-kicker"><ShieldCheck :size="12" /> PRIVATE FIELD</span><h1>你好，{{ displayName }}。</h1><p>这里是内容工作的入口。公开阅读与后台管理共享同一个内容源。</p></div><div class="console-header__stamp"><UserRound :size="22" /><span>SESSION<br />ACTIVE</span></div></header>
    <p v-if="error" class="form-error" role="alert">{{ error }} <RouterLink to="/login">重新登录</RouterLink></p>
    <div v-else-if="loading" class="loading-state"><span class="loading-state__dot"></span>正在读取工作台</div>
    <div v-else class="console-grid">
      <section class="console-stat"><FileText :size="20" /><strong>{{ articles?.total || 0 }}</strong><span>内容记录</span></section>
      <section class="console-stat"><ShieldCheck :size="20" /><strong>{{ userInfo?.roles?.length || 0 }}</strong><span>角色范围</span></section>
      <section class="console-stat"><UserRound :size="20" /><strong>{{ userInfo?.permissions?.length || 0 }}</strong><span>权限项</span></section>
      <section class="console-feed"><div class="section-heading section-heading--compact"><h2>最近内容</h2><span>LIVE DATA</span></div><div v-for="item in articles?.records || []" :key="item.id" class="console-feed__row"><span>{{ item.categoryName || '未分类' }}</span><RouterLink :to="`/article/${item.slug}`">{{ item.title }} <ArrowUpRight :size="14" /></RouterLink><small>{{ item.authorName || '—' }}</small></div></section>
    </div>
  </div>
</template>
