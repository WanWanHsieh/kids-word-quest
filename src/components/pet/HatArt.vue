<script setup lang="ts">
import { useId } from 'vue'
import type { HatArtId } from '@/types/pet'

// 手繪的帽子（座標對齊 PetAvatar 的 160×170 畫布，頭頂約在 y=36）
defineProps<{ art: HatArtId }>()
const uid = useId()
const gloss = `hat-gloss-${uid}`
const clip = `hat-clip-${uid}`

/** 廚師帽的蓬蓬 */
const PUFFS = [
  [54, 12, 17],
  [106, 12, 17],
  [68, -2, 17],
  [92, -2, 17],
  [80, 8, 20],
] as const
const HELMET =
  'M20 112C2 60 26 14 80 14C134 14 158 60 140 112Q80 132 20 112ZM54 56Q32 56 32 78V90Q32 112 54 112H106Q128 112 128 90V78Q128 56 106 56Z'
</script>

<script lang="ts">
/** 商店小圖要框住的範圍（SVG viewBox） */
export const HAT_THUMB: Record<HatArtId, string> = {
  santa: '32 -14 104 76',
  antlers: '18 -26 124 84',
  chef: '28 -26 104 80',
  party: '34 -42 92 94',
  wizard: '22 -36 116 94',
  tiara: '32 -6 96 64',
  headphones: '4 8 152 104',
  helmet: '0 -10 160 140',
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
    <template v-else-if="art === 'antlers'">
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

    <!-- 廚師帽：蓬蓬的白帽子和一圈帽邊 -->
    <template v-else-if="art === 'chef'">
      <g fill="#fff">
        <circle v-for="(p, i) in PUFFS" :key="i" :cx="p[0]" :cy="p[1]" :r="p[2]" />
        <path d="M48 14H112L110 40H50Z" />
      </g>
      <g fill="none" stroke="#d8d0ea" stroke-width="2.4" stroke-linecap="round">
        <path d="M62 16V30" />
        <path d="M80 12V32" />
        <path d="M98 16V30" />
      </g>
      <path
        d="M37 14A17 17 0 0 0 50 28L50 40H110L110 28A17 17 0 0 0 123 14Q112 26 80 26T37 14Z"
        fill="#d8d0ea"
        opacity=".4"
      />
      <path d="M47 30Q80 38 113 30V46Q80 55 47 46Z" fill="#f4f0fb" />
      <path d="M47 43Q80 52 113 43V46Q80 55 47 46Z" fill="#d8d0ea" />
    </template>

    <!-- 派對帽：斜條紋、圓點、毛球 -->
    <template v-else-if="art === 'party'">
      <clipPath :id="clip"><path d="M80 -24L109 42Q80 53 51 42Z" /></clipPath>
      <g :clip-path="`url(#${clip})`">
        <rect x="46" y="-28" width="68" height="84" fill="#f88fb4" />
        <path
          d="M44 6L116 -14M44 28L116 8M44 50L116 30"
          stroke="#f8e06a"
          stroke-width="8"
          fill="none"
        />
        <rect x="46" y="-28" width="68" height="84" :fill="`url(#${gloss})`" />
      </g>
      <path
        d="M51 42Q80 53 109 42"
        fill="none"
        stroke="#fff"
        stroke-width="5"
        stroke-linecap="round"
      />
      <circle cx="80" cy="-25" r="10" fill="#88c8f0" />
      <circle cx="77" cy="-28" r="3.2" fill="#fff" opacity=".7" />
    </template>

    <!-- 魔法帽：尖尖彎彎的紫帽子，金色帽帶和星星 -->
    <template v-else-if="art === 'wizard'">
      <ellipse cx="80" cy="42" rx="54" ry="11" fill="#5b45a8" />
      <ellipse cx="80" cy="39.5" rx="54" ry="10" fill="#7a5cd4" />
      <path d="M50 40C60 22 62 -8 100 -30C96 -8 102 20 110 40Q80 50 50 40Z" fill="#6a50c0" />
      <path
        d="M50 40C60 22 62 -8 100 -30C96 -8 102 20 110 40Q80 50 50 40Z"
        :fill="`url(#${gloss})`"
      />
      <path d="M53 32Q80 42 107 31L110 40Q80 50 50 40Z" fill="#f8c830" />
      <path
        d="M80 5L83 12L90 12.6L84.8 17.4L86.4 24.4L80 20.6L73.6 24.4L75.2 17.4L70 12.6L77 12Z"
        fill="#f8e06a"
      />
      <circle cx="95" cy="4" r="2.6" fill="#f8e06a" />
      <circle cx="87" cy="-9" r="2" fill="#f8e06a" />
      <circle cx="67" cy="28" r="2" fill="#f8e06a" />
    </template>

    <!-- 公主頭冠：金色的，中間一顆粉紅寶石 -->
    <template v-else-if="art === 'tiara'">
      <path
        d="M40 52C46 42 50 34 54 24L65 34L80 4L95 34L106 24C110 34 114 42 120 52Q80 30 40 52Z"
        fill="#f8d058"
        stroke="#f8d058"
        stroke-width="3"
        stroke-linejoin="round"
      />
      <path
        d="M40 52C46 42 50 34 54 24L65 34L80 4L95 34L106 24C110 34 114 42 120 52Q80 30 40 52Z"
        :fill="`url(#${gloss})`"
      />
      <path
        d="M41 50Q80 28 119 50"
        fill="none"
        stroke="#fff3b8"
        stroke-width="2.4"
        stroke-linecap="round"
      />
      <path d="M80 15L88 27L80 38L72 27Z" fill="#f070a0" stroke="#fff" stroke-width="1.6" />
      <path d="M80 18L85 27L80 27Z" fill="#fff" opacity=".6" />
      <circle cx="80" cy="4" r="4.2" fill="#fff" />
      <circle cx="54" cy="23" r="3.6" fill="#88c8f0" />
      <circle cx="106" cy="23" r="3.6" fill="#88c8f0" />
      <circle cx="61" cy="39" r="2.4" fill="#fff" />
      <circle cx="99" cy="39" r="2.4" fill="#fff" />
    </template>

    <!-- 耳機：頭上一條弧，兩邊軟軟的耳罩 -->
    <template v-else-if="art === 'headphones'">
      <path
        d="M24 82C22 6 138 6 136 82"
        fill="none"
        stroke="#9a78f0"
        stroke-width="10"
        stroke-linecap="round"
      />
      <path
        d="M30 58C38 18 122 18 130 58"
        fill="none"
        stroke="#fff"
        stroke-width="2.4"
        stroke-linecap="round"
        opacity=".55"
      />
      <g v-for="m in [1, -1]" :key="m" :transform="m === 1 ? undefined : 'matrix(-1 0 0 1 160 0)'">
        <rect x="24" y="66" width="13" height="36" rx="6.5" fill="#fff" />
        <rect x="10" y="64" width="19" height="40" rx="9.5" fill="#f88fb4" />
        <rect x="10" y="64" width="19" height="40" rx="9.5" :fill="`url(#${gloss})`" />
        <path d="M18 91l-4.4-4.6a2.7 2.7 0 0 1 4.4-3a2.7 2.7 0 0 1 4.4 3Z" fill="#fff" />
      </g>
    </template>

    <!-- 太空頭盔：白色硬殼，臉的地方是透明面罩 -->
    <template v-else>
      <path d="M112 22L122 4" stroke="#aab4d0" stroke-width="4" stroke-linecap="round" />
      <circle cx="123" cy="1" r="6" fill="#ff6a78" />
      <path :d="HELMET" fill="#f4f6fb" fill-rule="evenodd" />
      <path :d="HELMET" :fill="`url(#${gloss})`" fill-rule="evenodd" />
      <rect
        x="32"
        y="56"
        width="96"
        height="56"
        rx="22"
        fill="#a8dcf8"
        fill-opacity=".2"
        stroke="#aab4d0"
        stroke-width="4"
      />
      <path
        d="M42 74Q44 65 54 64"
        fill="none"
        stroke="#fff"
        stroke-width="4.5"
        stroke-linecap="round"
        opacity=".9"
      />
      <g v-for="x in [8, 138]" :key="x">
        <rect :x="x" y="66" width="14" height="32" rx="7" fill="#ff9a5a" />
        <rect :x="x" y="66" width="14" height="32" rx="7" :fill="`url(#${gloss})`" />
      </g>
      <path
        d="M80 24L82.6 30L89 30.6L84.2 34.8L85.6 41L80 37.8L74.4 41L75.8 34.8L71 30.6L77.4 30Z"
        fill="#5878d8"
      />
    </template>
  </g>
</template>
