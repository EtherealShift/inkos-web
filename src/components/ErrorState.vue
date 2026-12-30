<script setup lang="ts">
import { NButton, NEmpty } from 'naive-ui'
import { RefreshCw } from 'lucide-vue-next'
defineProps<{ message?: string; title?: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="error-state" role="alert">
    <n-empty :description="title || '暂时无法加载内容'">
      <template #extra>
        <p class="error-state__message">{{ message || '服务没有返回可读内容，请稍后重试。' }}</p>
        <n-button type="primary" ghost @click="$emit('retry')"><template #icon><RefreshCw :size="15" /></template>重试</n-button>
      </template>
    </n-empty>
  </div>
</template>
