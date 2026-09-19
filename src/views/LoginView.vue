<script setup lang="ts">
import { ArrowLeft, ArrowRight, LockKeyhole } from 'lucide-vue-next'
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { ApiError } from '@/api/client'
import { contentApi } from '@/api/content'

const router = useRouter()
const username = ref('admin')
const password = ref('admin123')
const rememberMe = ref(true)
const loading = ref(false)
const error = ref('')

const submit = async () => {
  if (!username.value || !password.value) { error.value = '请输入账号与密码。'; return }
  loading.value = true; error.value = ''
  try {
    const result = await contentApi.login({ username: username.value, password: password.value, rememberMe: rememberMe.value })
    localStorage.setItem('inkos_token', result.tokenValue)
    await router.push('/console')
  } catch (reason) {
    error.value = reason instanceof ApiError ? reason.message : '登录失败，请稍后重试。'
  } finally { loading.value = false }
}
</script>

<template>
  <div class="page-width auth-page">
    <div class="auth-panel">
      <div class="auth-panel__mark"><LockKeyhole :size="20" /><span>PRIVATE WORKSPACE</span></div>
      <h1>回到你的<br /><em>工作台。</em></h1>
      <p>登录后查看当前账号的信息与内容概览。公开文章无需登录即可阅读。</p>
      <form class="auth-form" @submit.prevent="submit">
        <label>账号<input v-model="username" autocomplete="username" placeholder="输入账号" /></label>
        <label>密码<input v-model="password" type="password" autocomplete="current-password" placeholder="输入密码" /></label>
        <label class="checkbox-label"><input v-model="rememberMe" type="checkbox" /> 记住本次登录</label>
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <button class="button button--solid button--wide" :disabled="loading" type="submit">{{ loading ? '正在验证…' : '进入工作台' }} <ArrowRight :size="16" /></button>
      </form>
      <RouterLink to="/" class="back-link"><ArrowLeft :size="15" /> 回到公开阅读</RouterLink>
    </div>
  </div>
</template>
