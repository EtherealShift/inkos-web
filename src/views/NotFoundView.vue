<script setup lang="ts">
import { ArrowLeft, Compass } from 'lucide-vue-next'
import { RouterLink } from 'vue-router'
</script>

<template><div class="page-width empty-page"><Compass :size="32" stroke-width="1" /><h1>这个坐标还没有内容。</h1><p>返回文章档案，换一个方向继续。</p><RouterLink to="/archive" class="button button--solid"><ArrowLeft :size="16" /> 回到档案</RouterLink></div></template>
