<script setup lang="ts">
import { Dices } from '@lucide/vue'
import { NButton, useMessage } from 'naive-ui'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { usePublicExtras } from '@/composables/usePublicExtras'

const props = withDefaults(defineProps<{ size?: 'small' | 'medium' | 'large'; label?: string }>(), { size: 'medium', label: '随机读一篇' })
const emit = defineEmits<{ fallback: [] }>()
const router = useRouter()
const message = useMessage()
const { fetchRandomSlug } = usePublicExtras()
const busy = ref(false)

const go = async () => {
  if (busy.value) return
  busy.value = true
  try {
    const slug = await fetchRandomSlug()
    if (slug) {
      await router.push(`/article/${encodeURIComponent(slug)}`)
      return
    }
    // 接口不可用时：回退到站内归档，由调用方决定是否额外提示。
    emit('fallback')
    message.info('随机入口暂不可用，先去文章档案里挑一篇。')
    await router.push('/archive')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <n-button :size="props.size" class="random-read-btn" :loading="busy" aria-label="随机读一篇文章" @click="go">
    <template #icon><Dices :size="16" aria-hidden="true" /></template>
    {{ props.label }}
  </n-button>
</template>
