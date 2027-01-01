<script setup lang="ts">
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole } from '@lucide/vue'
import { NButton, NCheckbox, NForm, NFormItem, NInput, useMessage, type FormInst, type FormRules } from 'naive-ui'
import { computed, reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api/client'
import { contentApi } from '@/api/content'
import InkLandscape from '@/components/InkLandscape.vue'
import PaperSuimoArt from '@/components/PaperSuimoArt.vue'
import { safeReturnPath, session } from '@/lib/session'

const router = useRouter()
const route = useRoute()
const message = useMessage()
const formRef = ref<FormInst | null>(null)
const model = reactive({ username: '', password: '' })
const username = computed({ get: () => model.username, set: (value: string) => { model.username = value } })
const password = computed({ get: () => model.password, set: (value: string) => { model.password = value } })
const rememberMe = ref(false)
const showPassword = ref(false)
const loading = ref(false)
const error = ref('')
const diagnostics = ref('')

const rules: FormRules = {
  username: { required: true, message: '请输入账号', trigger: ['blur', 'input'] },
  password: { required: true, message: '请输入密码', trigger: ['blur', 'input'] },
}

const submit = async () => {
  if (loading.value) return
  error.value = ''; diagnostics.value = ''
  try { await formRef.value?.validate() } catch { return }
  loading.value = true
  try {
    const result = await contentApi.login({ username: username.value.trim(), password: password.value, rememberMe: rememberMe.value })
    session.set(result.tokenValue, rememberMe.value)
    password.value = ''
    message.success('登录成功，欢迎回来')
    await router.replace(safeReturnPath(route.query.redirect))
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : '登录失败，请稍后重试。'
    if (reason instanceof ApiError) diagnostics.value = [reason.status ? `HTTP ${reason.status}` : '', reason.requestId ? `请求编号 ${reason.requestId}` : ''].filter(Boolean).join(' · ')
    message.error(error.value)
  } finally { loading.value = false }
}
</script>

<template>
  <div class="page-width auth-page page-enter">
    <PaperSuimoArt class="paper-suimo auth-page__suimo"></PaperSuimoArt>
    <aside class="auth-story" aria-label="砚知工作台">
      <PaperSuimoArt class="paper-suimo auth-story__suimo"></PaperSuimoArt>
      <div class="auth-story__landscape" aria-hidden="true"><InkLandscape variant="panel" /></div>
      <span class="seal auth-story__seal" aria-hidden="true">砚</span>
      <h2>让思考落笔，<br />让文字生长。</h2>
      <p>一方砚台，安放所思所知。<br />从每一页草稿，走向下一次分享。</p>
      <span class="auth-story__foot">砚知 · 内容工作台</span>
    </aside>

    <section class="auth-panel login-paper" aria-labelledby="login-title">
      <span class="login-paper__no" aria-hidden="true">06 — LOGIN</span>
      <span class="login-paper__seal seal" aria-hidden="true">砚</span>
      <div class="auth-panel__heading">
        <div>
          <h1 id="login-title">回到工作台</h1>
          <p>登录，继续整理你的思考。</p>
        </div>
      </div>
      <p v-if="route.query.expired" class="service-notice" role="status">登录已过期，请重新登录后继续。</p>
      <n-form ref="formRef" :model="model" :rules="rules" label-placement="top" size="large" class="auth-form" @submit.prevent="submit">
        <n-form-item path="username" label="账号">
          <n-input v-model:value="username" placeholder="输入账号" autocomplete="username" :disabled="loading" :input-props="{ id: 'username', 'aria-label': '账号' }">
            <template #prefix><LockKeyhole :size="16" aria-hidden="true" /></template>
          </n-input>
        </n-form-item>
        <n-form-item path="password" label="密码">
          <n-input v-model:value="password" :type="showPassword ? 'text' : 'password'" placeholder="输入密码" autocomplete="current-password" :disabled="loading" :input-props="{ id: 'password', 'aria-label': '密码' }" @keyup.enter="submit">
            <template #suffix>
              <button type="button" class="icon-button" :aria-label="showPassword ? '隐藏密码' : '显示密码'" :aria-pressed="showPassword" @click="showPassword = !showPassword">
                <EyeOff v-if="showPassword" :size="17" /><Eye v-else :size="17" />
              </button>
            </template>
          </n-input>
        </n-form-item>
        <n-checkbox v-model:checked="rememberMe" :disabled="loading">在此设备上记住登录</n-checkbox>
        <div v-if="error" class="form-error" role="alert">
          <p>{{ error }}</p>
          <details v-if="diagnostics"><summary>查看诊断信息</summary><small>{{ diagnostics }}</small></details>
        </div>
        <n-button type="primary" attr-type="submit" size="large" block :loading="loading" :disabled="loading">
          {{ loading ? '正在验证…' : '进入工作台' }}
          <template v-if="!loading" #icon><ArrowRight :size="18" /></template>
        </n-button>
      </n-form>
      <p class="auth-note">公开文章无需登录即可阅读。</p>
      <RouterLink to="/" class="back-link"><ArrowLeft :size="16" aria-hidden="true" /> 回到公开阅读</RouterLink>
      <span class="login-paper__rule" aria-hidden="true"></span>
    </section>
  </div>
</template>
