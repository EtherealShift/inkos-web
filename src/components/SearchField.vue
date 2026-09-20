<script setup lang="ts">
import { Search, X } from 'lucide-vue-next'
import { ref } from 'vue'
defineProps<{ modelValue: string; label?: string; placeholder?: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: string]; clear: [] }>()
const input = ref<HTMLInputElement | null>(null)
const clear = () => { emit('update:modelValue', ''); emit('clear'); input.value?.focus() }
</script>
<template>
  <label class="search-field"><Search :size="19" aria-hidden="true" /><input ref="input" :value="modelValue" type="search" :aria-label="label || '搜索标题或摘要'" :placeholder="placeholder || '搜索标题或摘要'" maxlength="200" @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)" /><button v-if="modelValue" type="button" class="search-clear" aria-label="清除搜索" @click="clear"><X :size="17" aria-hidden="true" /></button></label>
</template>
