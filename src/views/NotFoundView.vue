<script setup lang="ts">
import { ArrowLeft, Compass } from '@lucide/vue'
import { RouterLink } from 'vue-router'
import InkLandscape from '@/components/InkLandscape.vue'
import PaperSuimoArt from '@/components/PaperSuimoArt.vue'
</script>

<template>
  <div class="page-width empty-page page-enter">
    <div class="empty-page__art" aria-hidden="true">
      <PaperSuimoArt class="paper-suimo"></PaperSuimoArt>
      <span class="empty-page__slip">此路不通</span>
      <InkLandscape variant="panel" />
      <span class="empty-page__number">404</span>
    </div>
    <span class="seal" aria-hidden="true">隐</span>
    <h1>此路不通</h1>
    <p>山高水长，此处留白。你要找的这一页，或许尚未题写。</p>
    <div class="empty-page__actions">
      <RouterLink to="/" class="btn-primary-link"><ArrowLeft :size="16" aria-hidden="true" /> 返回首页</RouterLink>
      <RouterLink to="/archive" class="btn-outline-link"><Compass :size="16" aria-hidden="true" /> 浏览文章档案</RouterLink>
    </div>
    <p class="empty-page__ref" aria-hidden="true">REF · 404 — NOT FOUND / 纸页留白</p>
  </div>
</template>
