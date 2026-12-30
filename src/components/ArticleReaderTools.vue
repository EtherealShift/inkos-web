<script setup lang="ts">
import { NDivider, NSlider, NTabPane, NTabs } from 'naive-ui'
import { Palette, Type } from 'lucide-vue-next'
import { FONT_SIZE_RANGE, PAPER_TONES, readerSettings, setReaderFontSize, setReaderTone, type PaperTone } from '@/composables/useReader'
</script>

<template>
  <div class="reader-tools" aria-label="阅读设置">
    <p class="aside-title"><Type :size="14" aria-hidden="true" /> 阅读设置</p>
    <div class="reader-tools__row">
      <span>字号 <em>{{ readerSettings.fontSize.value }}px</em></span>
      <n-slider :value="readerSettings.fontSize.value" :min="FONT_SIZE_RANGE.min" :max="FONT_SIZE_RANGE.max" :step="FONT_SIZE_RANGE.step" :tooltip="false" aria-label="正文字号" @update:value="(value: number) => setReaderFontSize(value)" />
    </div>
    <n-divider style="margin: 14px 0" />
    <p class="aside-title"><Palette :size="14" aria-hidden="true" /> 纸色</p>
    <n-tabs type="segment" size="small" :value="readerSettings.paperTone.value" aria-label="阅读纸色" @update:value="(value: string) => setReaderTone(value as PaperTone)">
      <n-tab-pane v-for="tone in PAPER_TONES" :key="tone.value" :name="tone.value" :tab="tone.label" />
    </n-tabs>
    <div class="reader-tools__swatches" aria-hidden="true">
      <span v-for="tone in PAPER_TONES" :key="tone.value" :class="['swatch', { active: readerSettings.paperTone.value === tone.value }]" :style="{ background: tone.swatch }" />
    </div>
  </div>
</template>
