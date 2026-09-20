<script setup lang="ts">
defineProps<{ message?: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="error-state" role="alert">
    <strong>暂时无法加载内容</strong>
    <p>{{ message || '服务没有返回可读内容，请稍后重试。' }}</p>
    <button type="button" class="button button--outline" @click="$emit('retry')">重试</button>
  </div>
</template>
