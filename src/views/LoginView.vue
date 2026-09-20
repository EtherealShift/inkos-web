<script setup lang="ts">
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api/client'
import { contentApi } from '@/api/content'
import { safeReturnPath, session } from '@/lib/session'

const router = useRouter()
const route = useRoute()
const username = ref('')
const password = ref('')
const rememberMe = ref(false)
const showPassword = ref(false)
const loading = ref(false)
const error = ref('')
const diagnostics = ref('')
const submitted = ref(false)
const usernameInput = ref<HTMLInputElement | null>(null)
const passwordInput = ref<HTMLInputElement | null>(null)
const usernameError = computed(() => submitted.value && !username.value.trim() ? '请输入账号。' : '')
const passwordError = computed(() => submitted.value && !password.value ? '请输入密码。' : '')
const submit = async () => {
  if (loading.value) return
  submitted.value = true; error.value = ''; diagnostics.value = ''
  if (usernameError.value || passwordError.value) {
    ;(usernameError.value ? usernameInput.value : passwordInput.value)?.focus()
    return
  }
  loading.value = true
  try {
    const result = await contentApi.login({ username: username.value.trim(), password: password.value, rememberMe: rememberMe.value })
    session.set(result.tokenValue, rememberMe.value)
    password.value = ''
    await router.replace(safeReturnPath(route.query.redirect))
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : '登录失败，请稍后重试。'
    if (reason instanceof ApiError) diagnostics.value = [reason.status ? `HTTP ${reason.status}` : '', reason.requestId ? `请求编号 ${reason.requestId}` : ''].filter(Boolean).join(' · ')
  } finally { loading.value = false }
}
</script>

<template>
  <div class="page-width auth-page">
    <aside class="auth-story" aria-label="砚知工作台">
      <span class="auth-story__seal" aria-hidden="true">砚</span>
      <h2>让思考落笔，<br />让文字生长。</h2>
      <p>一方砚台，安放所思所知。<br />从每一页草稿，走向下一次分享。</p>
      <div class="auth-story__landscape" aria-hidden="true"><img src="/art/pond-distance.svg" alt="" /><img src="/art/lotus-front.svg" alt="" /></div>
      <span class="auth-story__foot">砚知 · 内容工作台</span>
    </aside>
    <section class="auth-panel" aria-labelledby="login-title">
      <div class="auth-panel__heading"><LockKeyhole :size="22" aria-hidden="true" /><h1 id="login-title">回到工作台</h1><p>登录，继续整理你的思考。</p></div>
      <p v-if="route.query.expired" class="service-notice" role="status">登录已过期，请重新登录后继续。</p>
      <form class="auth-form" novalidate :aria-busy="loading" @submit.prevent="submit">
        <div class="form-field"><label for="username">账号</label><input id="username" ref="usernameInput" v-model="username" autocomplete="username" placeholder="输入账号" :aria-invalid="!!usernameError" :aria-describedby="usernameError ? 'username-error' : undefined" :disabled="loading" /><p v-if="usernameError" id="username-error" class="field-error">{{ usernameError }}</p></div>
        <div class="form-field"><label for="password">密码</label><div class="password-field"><input id="password" ref="passwordInput" v-model="password" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" placeholder="输入密码" :aria-invalid="!!passwordError" :aria-describedby="passwordError ? 'password-error' : undefined" :disabled="loading" /><button type="button" class="icon-button" :aria-label="showPassword ? '隐藏密码' : '显示密码'" :aria-pressed="showPassword" @click="showPassword = !showPassword"><EyeOff v-if="showPassword" :size="18" /><Eye v-else :size="18" /></button></div><p v-if="passwordError" id="password-error" class="field-error">{{ passwordError }}</p></div>
        <label class="checkbox-label"><input v-model="rememberMe" type="checkbox" :disabled="loading" /> 在此设备上记住登录</label>
        <div v-if="error" class="form-error" role="alert"><p>{{ error }}</p><details v-if="diagnostics"><summary>查看诊断信息</summary><small>{{ diagnostics }}</small></details></div>
        <button class="button button--solid button--wide" :disabled="loading" type="submit"><span v-if="loading" class="loading-state__dot" aria-hidden="true"></span>{{ loading ? '正在验证…' : '进入工作台' }}<ArrowRight v-if="!loading" :size="18" /></button>
      </form>
      <p class="auth-note">公开文章无需登录即可阅读。</p>
      <RouterLink to="/" class="back-link"><ArrowLeft :size="16" /> 回到公开阅读</RouterLink>
    </section>
  </div>
</template>
