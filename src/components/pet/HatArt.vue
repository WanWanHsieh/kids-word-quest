<script setup lang="ts">
import { useId } from 'vue'
import type { HatArtId } from '@/types/pet'

// 手繪的帽子（座標對齊 PetAvatar 的 160×170 畫布，頭頂約在 y=36）
defineProps<{ art: HatArtId }>()
const uid = useId()
const gloss = `hat-gloss-${uid}`
</script>

<script lang="ts">
/** 商店小圖要框住的範圍（SVG viewBox） */
export const HAT_THUMB: Record<HatArtId, string> = {
  santa: '32 -14 104 76',
  antlers: '18 -26 124 84',
}
</script>

<template>
  <g>
    <defs>
      <linearGradient :id="gloss" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".4" />
        <stop offset=".5" stop-color="#fff" stop-opacity="0" />
        <stop offset="1" stop-color="#3a2a4a" stop-opacity=".18" />
      </linearGradient>
    </defs>

    <!-- 聖誕帽：紅色尖帽往右垂，白色絨毛邊和毛球 -->
    <template v-if="art === 'santa'">
      <path
        d="M46 44C48 14 66 -6 88 -6C108 -6 122 6 124 24C116 16 108 14 102 16C110 26 114 34 114 44Z"
        fill="#e04a52"
      />
      <path
        d="M46 44C48 14 66 -6 88 -6C108 -6 122 6 124 24C116 16 108 14 102 16C110 26 114 34 114 44Z"
        :fill="`url(#${gloss})`"
      />
      <path
        d="M102 16C96 12 90 11 84 12"
        fill="none"
        stroke="#3a2a4a"
        stroke-opacity=".2"
        stroke-width="2.5"
        stroke-linecap="round"
      />
      <g fill="#fff">
        <rect x="38" y="36" width="84" height="17" rx="8.5" />
        <circle v-for="x in [46, 58, 70, 82, 94, 106, 115]" :key="x" :cx="x" cy="38" r="7" />
        <circle v-for="x in [50, 64, 78, 92, 108]" :key="`b${x}`" :cx="x" cy="50" r="6.5" />
        <circle cx="125" cy="28" r="10" />
      </g>
      <g fill="#d8d0ea" opacity=".55">
        <path d="M42 50Q80 62 118 50Q80 57 42 50Z" />
        <path d="M117 33Q125 42 134 32Q126 37 117 33Z" />
      </g>
    </template>

    <!-- 鹿角髮箍：兩支圓圓的鹿角，中間一顆小蝴蝶結 -->
    <template v-else>
      <g v-for="m in [1, -1]" :key="m" :transform="m === 1 ? undefined : 'matrix(-1 0 0 1 160 0)'">
        <g fill="none" stroke="#a87048" stroke-width="9" stroke-linecap="round">
          <path d="M58 40C54 24 46 10 38 -10" />
          <path d="M50 16C42 16 34 12 28 4" />
          <path d="M45 6C50 0 52 -6 52 -14" />
        </g>
        <g fill="none" stroke="#d8a070" stroke-width="3" stroke-linecap="round" opacity=".8">
          <path d="M55 34C51 20 44 8 37 -9" />
          <path d="M46 14C40 13 34 9 29 4" />
        </g>
      </g>
      <path
        d="M36 56Q46 34 80 34Q114 34 124 56"
        fill="none"
        stroke="#e04a52"
        stroke-width="7"
        stroke-linecap="round"
      />
      <path
        d="M38 53Q48 33 80 32Q112 33 122 53"
        fill="none"
        stroke="#fff"
        stroke-width="1.8"
        stroke-linecap="round"
        opacity=".6"
      />
      <g fill="#5cb06a" stroke="#fff" stroke-width="1.6" stroke-linejoin="round">
        <path d="M80 34L64 25Q59 34 64 43Z" />
        <path d="M80 34L96 25Q101 34 96 43Z" />
      </g>
      <circle cx="80" cy="34" r="5.5" fill="#f8d048" stroke="#fff" stroke-width="1.6" />
    </template>
  </g>
</template>
