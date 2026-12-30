<script setup lang="ts">
import { NAvatar, NButton, NEmpty, NInput, NSpin, useMessage } from 'naive-ui'
import { CornerDownRight, MessageCircle, ThumbsUp } from 'lucide-vue-next'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { contentApi } from '@/api/content'
import { authenticated } from '@/lib/session'
import { formatDateTime } from '@/lib/format'
import type { CommentVO } from '@/types'

const props = defineProps<{ articleId: string | number }>()
const emit = defineEmits<{ count: [value: number] }>()
const message = useMessage()
const route = useRoute()
const router = useRouter()
const comments = ref<CommentVO[]>([])
const loading = ref(true)
const error = ref('')
const submitting = ref(false)
const guestName = ref('')
const content = ref('')
const replyTarget = ref<CommentVO | null>(null)
const replyContent = ref('')
const replyName = ref('')
const likeBusy = ref<string>('')

const total = computed(() => comments.value.reduce((sum, c) => sum + 1 + countChildren(c), 0))
const countChildren = (node: CommentVO): number => (node.children || []).reduce((sum, child) => sum + 1 + countChildren(child), 0)
const displayName = (node: CommentVO) => node.authorName || node.guestName || '访客'
const firstChar = (node: CommentVO) => Array.from(displayName(node))[0] || '客'

const load = async () => {
  loading.value = true; error.value = ''
  try {
    comments.value = (await contentApi.comments(props.articleId)) || []
    emit('count', total.value)
  } catch (reason) { error.value = reason instanceof Error ? reason.message : '评论加载失败' }
  finally { loading.value = false }
}

const requireLogin = () => {
  message.info('登录后才能继续此操作')
  void router.push({ name: 'login', query: { redirect: route.fullPath } })
}

const submit = async (parent: CommentVO | null) => {
  const text = (parent ? replyContent.value : content.value).trim()
  if (!text) { message.warning('评论内容不能为空'); return }
  if (!authenticated.value && !(parent ? replyName.value : guestName.value).trim()) { message.warning('请填写昵称后再发表评论'); return }
  if (text.length > 1000) { message.warning('评论内容不能超过 1000 字'); return }
  submitting.value = true
  try {
    const name = parent ? replyName.value.trim() : guestName.value.trim()
    await contentApi.addComment(props.articleId, { parentId: parent ? parent.id : null, content: text, guestName: authenticated.value ? null : name || null })
    message.success('评论已发表')
    if (parent) { replyContent.value = ''; replyTarget.value = null } else { content.value = '' }
    await load()
  } catch (reason) { message.error(reason instanceof Error ? reason.message : '评论发表失败') }
  finally { submitting.value = false }
}

const like = async (node: CommentVO) => {
  if (!authenticated.value) return requireLogin()
  const key = String(node.id)
  if (likeBusy.value === key) return
  likeBusy.value = key
  try {
    const liked = await contentApi.likeComment(node.id)
    node.liked = liked
    node.likeCount = Math.max(0, (node.likeCount || 0) + (liked ? 1 : -1))
  } catch (reason) { message.error(reason instanceof Error ? reason.message : '操作失败') }
  finally { likeBusy.value = '' }
}

const openReply = (node: CommentVO) => {
  if (replyTarget.value?.id === node.id) { replyTarget.value = null; return }
  replyTarget.value = node
  replyContent.value = ''
}

watch(() => props.articleId, () => { replyTarget.value = null; content.value = ''; void load() })
onMounted(load)
</script>

<template>
  <section class="comments-section" aria-labelledby="comments-title">
    <header class="comments-header">
      <h2 id="comments-title"><MessageCircle :size="20" aria-hidden="true" /> 评论 <small>{{ total }}</small></h2>
      <p>留下你的思考，与文字对话。</p>
    </header>

    <form class="comment-form" aria-label="发表评论" @submit.prevent="submit(null)">
      <div v-if="!authenticated" class="comment-form__guest">
        <n-input v-model:value="guestName" placeholder="你的昵称（游客评论必填）" maxlength="40" aria-label="游客昵称" />
      </div>
      <n-input v-model:value="content" type="textarea" :autosize="{ minRows: 3, maxRows: 8 }" maxlength="1000" show-count placeholder="说说你的看法…" aria-label="评论内容" />
      <div class="comment-form__actions">
        <n-button type="primary" attr-type="submit" :loading="submitting">发表评论</n-button>
        <span v-if="!authenticated" class="comment-form__hint">当前为游客身份，<router-link :to="{ name: 'login', query: { redirect: route.fullPath } }">登录</router-link> 后可使用简化昵称与评论点赞。</span>
      </div>
    </form>

    <n-spin :show="loading">
      <div v-if="error && !loading" class="comments-error" role="alert">
        <p>{{ error }}</p>
        <n-button size="small" secondary @click="load">重试</n-button>
      </div>
      <n-empty v-else-if="!loading && !comments.length" description="还没有评论，来写下第一条吧。" />
      <ul v-else class="comment-list">
        <li v-for="node in comments" :key="node.id" class="comment-item">
          <div class="comment-main">
            <n-avatar round :size="36" class="comment-avatar">{{ firstChar(node) }}</n-avatar>
            <div class="comment-body">
              <div class="comment-meta">
                <strong>{{ displayName(node) }}</strong>
                <span v-if="!node.authorName" class="comment-guest-tag">游客</span>
                <time>{{ formatDateTime(node.createTime) }}</time>
              </div>
              <p class="comment-content">{{ node.content }}</p>
              <div class="comment-tools">
                <button type="button" class="comment-tool" :class="{ liked: node.liked }" :aria-label="`点赞评论，当前 ${node.likeCount || 0} 个赞`" :aria-pressed="node.liked" :disabled="likeBusy === String(node.id)" @click="like(node)"><ThumbsUp :size="14" :fill="node.liked ? 'currentColor' : 'none'" /> {{ node.likeCount || 0 }}</button>
                <button type="button" class="comment-tool" :aria-label="`回复 ${displayName(node)}`" @click="openReply(node)"><CornerDownRight :size="14" /> 回复</button>
              </div>
              <form v-if="replyTarget?.id === node.id" class="comment-reply-form" :aria-label="`回复 ${displayName(node)}`" @submit.prevent="submit(node)">
                <n-input v-if="!authenticated" v-model:value="replyName" placeholder="你的昵称（游客必填）" maxlength="40" aria-label="游客昵称" />
                <n-input v-model:value="replyContent" type="textarea" :autosize="{ minRows: 2, maxRows: 6 }" maxlength="1000" placeholder="回复这条评论…" :aria-label="`回复 ${displayName(node)}`" />
                <div class="comment-reply-form__actions">
                  <n-button size="small" type="primary" attr-type="submit" :loading="submitting">发送</n-button>
                  <n-button size="small" quaternary @click="replyTarget = null">取消</n-button>
                </div>
              </form>
              <ul v-if="node.children?.length" class="comment-children">
                <li v-for="child in node.children" :key="child.id" class="comment-child">
                  <div class="comment-main">
                    <n-avatar round :size="28" class="comment-avatar">{{ firstChar(child) }}</n-avatar>
                    <div class="comment-body">
                      <div class="comment-meta">
                        <strong>{{ displayName(child) }}</strong>
                        <span v-if="!child.authorName" class="comment-guest-tag">游客</span>
                        <time>{{ formatDateTime(child.createTime) }}</time>
                      </div>
                      <p class="comment-content">{{ child.content }}</p>
                      <div class="comment-tools">
                        <button type="button" class="comment-tool" :class="{ liked: child.liked }" :aria-label="`点赞评论，当前 ${child.likeCount || 0} 个赞`" :aria-pressed="child.liked" :disabled="likeBusy === String(child.id)" @click="like(child)"><ThumbsUp :size="13" :fill="child.liked ? 'currentColor' : 'none'" /> {{ child.likeCount || 0 }}</button>
                        <button type="button" class="comment-tool" :aria-label="`回复 ${displayName(child)}`" @click="openReply(child)"><CornerDownRight :size="13" /> 回复</button>
                      </div>
                      <form v-if="replyTarget?.id === child.id" class="comment-reply-form" :aria-label="`回复 ${displayName(child)}`" @submit.prevent="submit(child)">
                        <n-input v-if="!authenticated" v-model:value="replyName" placeholder="你的昵称（游客必填）" maxlength="40" aria-label="游客昵称" />
                        <n-input v-model:value="replyContent" type="textarea" :autosize="{ minRows: 2, maxRows: 6 }" maxlength="1000" placeholder="回复这条评论…" :aria-label="`回复 ${displayName(child)}`" />
                        <div class="comment-reply-form__actions">
                          <n-button size="small" type="primary" attr-type="submit" :loading="submitting">发送</n-button>
                          <n-button size="small" quaternary @click="replyTarget = null">取消</n-button>
                        </div>
                      </form>
                    </div>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </li>
      </ul>
    </n-spin>
  </section>
</template>
