<script setup lang="ts">
import { Heart, Link2, Share2, Star } from 'lucide-vue-next'
import { NBadge, NButton, useMessage } from 'naive-ui'
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { contentApi } from '@/api/content'
import { authenticated } from '@/lib/session'
import type { ReactionState } from '@/types'

const props = defineProps<{ articleId: string | number; reactions: ReactionState }>()
const emit = defineEmits<{ change: [state: ReactionState] }>()
const message = useMessage()
const route = useRoute()
const router = useRouter()
const busy = ref<'like' | 'favorite' | null>(null)
const copied = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | undefined

const requireLogin = () => {
  message.info('登录后即可点赞与收藏')
  void router.push({ name: 'login', query: { redirect: route.fullPath } })
}
const toggle = async (kind: 'like' | 'favorite') => {
  if (!authenticated.value) return requireLogin()
  if (busy.value) return
  busy.value = kind
  try {
    const next = kind === 'like' ? await contentApi.like(props.articleId) : await contentApi.favorite(props.articleId)
    emit('change', next)
    message.success(kind === 'like' ? (next.liked ? '已点亮喜欢' : '已取消喜欢') : (next.favorited ? '已收入收藏' : '已取消收藏'))
  } catch (reason) {
    message.error(reason instanceof Error ? reason.message : '操作失败，请稍后重试')
  } finally { busy.value = null }
}
const share = async () => {
  const url = window.location.href
  try {
    if (navigator.share) {
      await navigator.share({ title: document.title, url })
      return
    }
    await navigator.clipboard.writeText(url)
    copied.value = true
    message.success('链接已复制到剪贴板')
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => { copied.value = false }, 1800)
  } catch {
    try { await navigator.clipboard.writeText(url); copied.value = true; message.success('链接已复制到剪贴板') } catch { message.error('复制失败，请从地址栏手动复制链接') }
  }
}
watch(() => props.articleId, () => { copied.value = false })
</script>

<template>
  <div class="article-actions" role="group" aria-label="文章互动">
    <n-badge :value="reactions.likeCount" :max="9999" show-zero :offset="[-4, 6]" type="error">
      <n-button :type="reactions.liked ? 'error' : 'default'" secondary :loading="busy === 'like'" :aria-pressed="reactions.liked" aria-label="喜欢这篇文章" @click="toggle('like')">
        <template #icon><Heart :size="17" :fill="reactions.liked ? 'currentColor' : 'none'" /></template>{{ reactions.liked ? '已喜欢' : '喜欢' }}
      </n-button>
    </n-badge>
    <n-badge :value="reactions.favoriteCount" :max="9999" show-zero :offset="[-4, 6]">
      <n-button :type="reactions.favorited ? 'primary' : 'default'" secondary :loading="busy === 'favorite'" :aria-pressed="reactions.favorited" aria-label="收藏这篇文章" @click="toggle('favorite')">
        <template #icon><Star :size="16" :fill="reactions.favorited ? 'currentColor' : 'none'" /></template>{{ reactions.favorited ? '已收藏' : '收藏' }}
      </n-button>
    </n-badge>
    <n-button secondary aria-label="分享并复制本页链接" @click="share">
      <template #icon><Link2 v-if="copied" :size="16" /><Share2 v-else :size="16" /></template>{{ copied ? '已复制链接' : '复制链接' }}
    </n-button>
  </div>
</template>
