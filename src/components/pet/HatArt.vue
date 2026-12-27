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
/** 彩色巧克力米：x、y、角度、顏色 */
const SPRINKLES = [
  [60, 20, 30, '#6bb7e8'],
  [74, 10, -40, '#f8e06a'],
  [90, 16, 20, '#7cc36a'],
  [102, 25, -30, '#6bb7e8'],
  [82, 26, 70, '#ffffff'],
  [68, 31, -20, '#f8e06a'],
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
  'cat-ears': '20 -8 120 72',
  pirate: '10 -18 140 80',
  beret: '24 -14 116 72',
  frog: '22 -6 116 76',
  icecream: '30 -22 100 80',
  beanie: '26 -32 108 92',
  fire: '12 -14 136 78',
  unicorn: '28 -40 104 100',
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

    <!-- 貓耳髮箍 -->
    <template v-else-if="art === 'cat-ears'">
      <path
        d="M36 56Q46 34 80 34Q114 34 124 56"
        fill="none"
        stroke="#4a4458"
        stroke-width="6"
        stroke-linecap="round"
      />
      <g v-for="m in [1, -1]" :key="m" :transform="m === 1 ? undefined : 'matrix(-1 0 0 1 160 0)'">
        <path
          d="M36 46L39 4L70 32Z"
          fill="#4a4458"
          stroke="#4a4458"
          stroke-width="9"
          stroke-linejoin="round"
        />
        <path
          d="M43 38L44 14L62 31Z"
          fill="#f4a6bc"
          stroke="#f4a6bc"
          stroke-width="4"
          stroke-linejoin="round"
        />
        <path
          d="M34 36L37 8"
          stroke="#fff"
          stroke-width="2.4"
          stroke-linecap="round"
          opacity=".35"
        />
      </g>
    </template>

    <!-- 海盜帽：兩邊翹起來，金邊、骷髏頭 -->
    <template v-else-if="art === 'pirate'">
      <path
        d="M16 52Q26 28 44 26Q54 -10 80 -10Q106 -10 116 26Q134 28 144 52Q112 37 80 37Q48 37 16 52Z"
        fill="#3d3a50"
      />
      <path
        d="M16 52Q26 28 44 26Q54 -10 80 -10Q106 -10 116 26Q134 28 144 52Q112 37 80 37Q48 37 16 52Z"
        :fill="`url(#${gloss})`"
      />
      <path
        d="M17 51Q48 37 80 37Q112 37 143 51"
        fill="none"
        stroke="#f8d048"
        stroke-width="4.5"
        stroke-linecap="round"
      />
      <path d="M64 12L96 29M96 12L64 29" stroke="#fff" stroke-width="4.5" stroke-linecap="round" />
      <circle cx="80" cy="14" r="11" fill="#fff" />
      <rect x="74" y="20" width="12" height="9" rx="3" fill="#fff" />
      <circle cx="76" cy="15" r="2.8" fill="#3d3a50" />
      <circle cx="84" cy="15" r="2.8" fill="#3d3a50" />
    </template>

    <!-- 畫家帽：扁扁歪一邊 -->
    <template v-else-if="art === 'beret'">
      <path
        d="M80 8Q84 0 82 -6"
        fill="none"
        stroke="#a83a50"
        stroke-width="6"
        stroke-linecap="round"
      />
      <path
        d="M36 38C24 18 54 4 86 5C124 6 142 24 128 38C122 44 104 42 80 42C56 42 42 46 36 38Z"
        fill="#d9536b"
      />
      <path
        d="M36 38C24 18 54 4 86 5C124 6 142 24 128 38C122 44 104 42 80 42C56 42 42 46 36 38Z"
        :fill="`url(#${gloss})`"
      />
      <path
        d="M44 41Q80 32 116 41"
        fill="none"
        stroke="#a83a50"
        stroke-width="6"
        stroke-linecap="round"
      />
    </template>

    <!-- 青蛙帽：頭上兩顆大眼睛 -->
    <template v-else-if="art === 'frog'">
      <circle cx="54" cy="16" r="15" fill="#7cc36a" />
      <circle cx="106" cy="16" r="15" fill="#7cc36a" />
      <path d="M30 64Q28 16 80 16Q132 16 130 64Q108 44 80 44Q52 44 30 64Z" fill="#7cc36a" />
      <path
        d="M30 64Q28 16 80 16Q132 16 130 64Q108 44 80 44Q52 44 30 64Z"
        :fill="`url(#${gloss})`"
      />
      <g v-for="x in [54, 106]" :key="x">
        <circle :cx="x" cy="15" r="10" fill="#fff" />
        <circle :cx="x" cy="17" r="5.5" fill="#3a2a4a" />
        <circle :cx="x + 2" cy="14.500" r="2" fill="#fff" />
      </g>
      <path
        d="M66 31Q80 40 94 31"
        fill="none"
        stroke="#3f8a44"
        stroke-width="3"
        stroke-linecap="round"
      />
      <ellipse cx="54" cy="35" rx="5" ry="3" fill="#f7a8c4" />
      <ellipse cx="106" cy="35" rx="5" ry="3" fill="#f7a8c4" />
    </template>

    <!-- 冰淇淋帽：草莓冰淇淋、甜筒帽邊、櫻桃 -->
    <template v-else-if="art === 'icecream'">
      <path
        d="M80 -8Q84 -16 92 -18"
        fill="none"
        stroke="#6a9a40"
        stroke-width="2.6"
        stroke-linecap="round"
      />
      <path d="M38 38Q80 26 122 38L118 53Q80 42 42 53Z" fill="#d9a55c" />
      <path
        d="M50 35L56 49M64 32L70 45M78 31L84 44M92 32L98 46M106 34L111 49M58 34L48 50M73 31L63 46M88 31L78 44M102 33L93 45M114 36L107 48"
        stroke="#b5803c"
        stroke-width="1.8"
      />
      <path
        d="M46 34C44 4 62 -3 80 -3C98 -3 116 4 114 34C114 42 105 42 104 35C102 42 93 41 92 34C91 44 78 44 77 34C75 40 67 40 66 35C64 44 47 44 46 34Z"
        fill="#f7a8c4"
      />
      <path
        d="M46 34C44 4 62 -3 80 -3C98 -3 116 4 114 34C114 42 105 42 104 35C102 42 93 41 92 34C91 44 78 44 77 34C75 40 67 40 66 35C64 44 47 44 46 34Z"
        :fill="`url(#${gloss})`"
      />
      <rect
        v-for="(p, i) in SPRINKLES"
        :key="i"
        :x="p[0] - 4"
        :y="p[1] - 1.5"
        width="8"
        height="3"
        rx="1.5"
        :fill="p[3]"
        :transform="`rotate(${p[2]} ${p[0]} ${p[1]})`"
      />
      <circle cx="80" cy="-7" r="8" fill="#e0455e" />
      <circle cx="77" cy="-10" r="2.4" fill="#fff" opacity=".7" />
    </template>

    <!-- 毛線帽：反摺白邊、毛球 -->
    <template v-else-if="art === 'beanie'">
      <g fill="#fff">
        <circle
          v-for="(p, i) in [
            [80, -16, 11],
            [71, -14, 8],
            [89, -14, 8],
            [75, -23, 7],
            [86, -22, 7],
          ]"
          :key="i"
          :cx="p[0]"
          :cy="p[1]"
          :r="p[2]"
        />
      </g>
      <path d="M36 46Q36 -8 80 -8Q124 -8 124 46Z" fill="#5aa7d6" />
      <path d="M36 46Q36 -8 80 -8Q124 -8 124 46Z" :fill="`url(#${gloss})`" />
      <path
        d="M58 36Q58 8 72 -4M80 34V-5M102 36Q102 8 88 -4"
        fill="none"
        stroke="#fff"
        stroke-width="3"
        opacity=".45"
        stroke-linecap="round"
      />
      <path d="M32 40Q80 22 128 40Q132 54 125 57Q80 40 35 57Q28 54 32 40Z" fill="#fff" />
      <path
        d="M44 38L46 50M56 35L57 47M68 33L69 44M80 32V43M92 33L91 44M104 35L103 47M116 38L114 50"
        stroke="#cdd9ea"
        stroke-width="2.6"
        stroke-linecap="round"
      />
    </template>

    <!-- 消防帽：寬帽簷、金色徽章 -->
    <template v-else-if="art === 'fire'">
      <path d="M40 42Q38 -8 80 -8Q122 -8 120 42Z" fill="#de4a3c" />
      <path d="M40 42Q38 -8 80 -8Q122 -8 120 42Z" :fill="`url(#${gloss})`" />
      <path
        d="M56 32Q56 6 68 -3M104 32Q104 6 92 -3"
        fill="none"
        stroke="#a82c22"
        stroke-width="3"
        stroke-linecap="round"
        opacity=".6"
      />
      <path
        d="M16 50Q24 32 80 30Q136 32 144 50Q146 57 136 55Q80 38 24 55Q14 57 16 50Z"
        fill="#c23a2e"
      />
      <path
        d="M22 47Q80 25 138 47"
        fill="none"
        stroke="#fff"
        stroke-width="2"
        stroke-linecap="round"
        opacity=".45"
      />
      <path
        d="M80 -1Q87 5 96 4V16Q94 30 80 35Q66 30 64 16V4Q73 5 80 -1Z"
        fill="#f8cc45"
        stroke="#fff"
        stroke-width="2"
        stroke-linejoin="round"
      />
      <path
        d="M80 8C88 15 89 19 87 23C85 28 75 28 73 23C72 20 74 17 76 15C77 18 79 16 80 8Z"
        fill="#de4a3c"
      />
    </template>

    <!-- 獨角獸髮箍：金色螺旋角、兩朵花 -->
    <template v-else-if="art === 'unicorn'">
      <path
        d="M36 56Q46 34 80 34Q114 34 124 56"
        fill="none"
        stroke="#f4a6c8"
        stroke-width="6"
        stroke-linecap="round"
      />
      <path d="M67 36L80 -34L93 36Q80 42 67 36Z" fill="#f8d56b" />
      <path d="M67 36L80 -34L93 36Q80 42 67 36Z" :fill="`url(#${gloss})`" />
      <path
        d="M69.500 25Q82 26 90 18M73 7Q82 8 87 1M76 -11Q81 -11 84 -16"
        fill="none"
        stroke="#fff"
        stroke-width="3.2"
        stroke-linecap="round"
      />
      <g
        v-for="(f, i) in [
          [56, 38, '#f48ab8'],
          [104, 38, '#b79ae8'],
        ]"
        :key="i"
        :transform="`translate(${f[0]} ${f[1]})`"
      >
        <circle
          v-for="a in 5"
          :key="a"
          cx="0"
          cy="-8"
          r="6.5"
          :fill="String(f[2])"
          :transform="`rotate(${a * 72})`"
        />
        <circle r="4.6" fill="#f8e06a" />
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
