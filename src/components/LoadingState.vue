<script setup lang="ts">
import { NSkeleton } from 'naive-ui'
withDefaults(defineProps<{ rows?: number }>(), { rows: 3 })
</script>

<template>
  <div class="loading-state" role="status" aria-label="正在加载内容">
    <div v-for="row in rows" :key="row" class="loading-state__row">
      <n-skeleton text :repeat="1" style="width: 28%; height: 14px" />
      <n-skeleton text style="width: 72%; height: 22px; margin-top: 12px" />
      <n-skeleton text :repeat="2" style="margin-top: 10px" />
    </div>
  </div>
</template>
