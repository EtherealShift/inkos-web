<script setup lang="ts">
withDefaults(defineProps<{ variant?: 'hero' | 'footer' | 'panel' }>(), { variant: 'hero' })
</script>

<template>
  <svg class="ink-landscape" :class="`ink-landscape--${variant}`" viewBox="0 0 640 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="ink-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="var(--land-mist)" stop-opacity="0" />
        <stop offset="1" stop-color="var(--land-mist)" stop-opacity=".9" />
      </linearGradient>
      <linearGradient id="ink-far" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="var(--land-far)" stop-opacity=".38" />
        <stop offset="1" stop-color="var(--land-far)" stop-opacity="0" />
      </linearGradient>
    </defs>
    <circle cx="470" cy="108" r="52" fill="var(--land-sun)" opacity=".55" />
    <circle cx="470" cy="108" r="70" fill="none" stroke="var(--land-gold)" stroke-opacity=".3" stroke-width=".8" />
    <path d="M0 300 C90 268 150 286 224 262 C300 236 360 286 432 272 C520 254 574 276 640 252 L640 420 L0 420 Z" fill="url(#ink-far)" />
    <path d="M0 330 C70 300 140 322 226 290 C290 266 346 320 420 300 C506 276 566 310 640 288 L640 420 L0 420 Z" fill="url(#ink-far)" opacity=".55" />
    <path class="ink-landscape__ridge" d="M0 342 C92 316 150 334 238 302 C318 272 372 336 452 312 C540 286 584 322 640 304 L640 420 L0 420 Z" fill="none" stroke="var(--land-line)" stroke-width="1.1" stroke-linecap="round" />
    <path class="ink-landscape__ridge" d="M0 356 C104 338 194 348 302 322 C384 302 452 342 532 326 C572 318 610 330 640 322" fill="none" stroke="var(--land-line)" stroke-width=".8" stroke-linecap="round" opacity=".6" />
    <path class="ink-landscape__water" d="M24 374 C130 356 220 392 330 372 C420 356 510 386 616 366" fill="none" stroke="var(--land-line)" stroke-width=".9" stroke-linecap="round" opacity=".55" />
    <path class="ink-landscape__water" d="M120 398 C220 384 310 410 414 392 C490 378 552 398 600 390" fill="none" stroke="var(--land-line)" stroke-width=".7" stroke-linecap="round" opacity=".4" />
    <g class="ink-landscape__clouds" fill="none" stroke="var(--land-gold)" stroke-width=".9" stroke-linecap="round" opacity=".45">
      <path d="M70 122 c26 -12 52 -8 62 4 c16 -8 34 -2 32 10 c-10 8 -38 8 -56 2 c-22 8 -46 4 -56 -2" />
      <path d="M420 62 c18 -8 36 -6 44 2 c12 -6 24 -2 22 8 c-8 6 -26 6 -40 2 c-14 6 -30 2 -40 -2" />
      <path d="M250 170 c14 -6 28 -4 34 2 c10 -4 18 -2 16 6 c-6 4 -20 4 -30 2 c-10 4 -22 2 -28 -2" />
    </g>
    <path class="ink-landscape__bird" d="M318 142 q8 -8 14 0 q6 -8 14 0" fill="none" stroke="var(--land-line)" stroke-width="1" stroke-linecap="round" opacity=".7" />
    <path class="ink-landscape__bird" d="M352 128 q6 -6 10 0 q5 -6 10 0" fill="none" stroke="var(--land-line)" stroke-width=".8" stroke-linecap="round" opacity=".5" />
  </svg>
</template>
