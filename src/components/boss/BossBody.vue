<script setup lang="ts">
import { computed, useId } from 'vue'
import type { MapThemeId } from '@/types/content'
import { bossColor } from '@/data/bosses'

// 魔王（原創手寫 SVG）：跟寵物同一系列的圓麻糬，加上小角和一顆小虎牙，可愛不嚇人。
// 只畫內容（160×170），外面自己包 <svg>；小屋的娃娃也用這個
const props = withDefaults(
  defineProps<{
    theme: MapThemeId
    /** 第幾隻（從 0 起算）：顏色和配件不一樣 */
    rank?: number
    mood?: 'idle' | 'hurt' | 'laugh' | 'happy'
  }>(),
  { rank: 0, mood: 'idle' },
)
const color = computed(() => bossColor(props.theme, props.rank))
const gear = computed(() => props.rank % 4)
const uid = useId()
const shine = `boss-shine-${uid}`
const shade = `boss-shade-${uid}`
const BODY =
  'M80 38C38 38 20 70 22 104C24 138 52 152 80 152C108 152 136 138 138 104C140 70 122 38 80 38Z'
/** 雪怪一圈蓬蓬的毛 */
const FLUFF = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2
  return [80 + Math.cos(a) * 54, 97 + Math.sin(a) * 51] as const
})
</script>

<template>
  <g>
    <defs>
      <radialGradient :id="shine" cx="36%" cy="26%" r="64%">
        <stop offset="0" stop-color="#fff" stop-opacity=".6" />
        <stop offset=".5" stop-color="#fff" stop-opacity=".1" />
        <stop offset="1" stop-color="#fff" stop-opacity="0" />
      </radialGradient>
      <linearGradient :id="shade" x1="0" y1="0" x2="0" y2="1">
        <stop offset=".5" stop-color="#4a2a6a" stop-opacity="0" />
        <stop offset="1" stop-color="#4a2a6a" stop-opacity=".26" />
      </linearGradient>
    </defs>
    <ellipse cx="80" cy="161" rx="50" ry="7" fill="#2b1b5e" opacity=".14" />

    <!-- 披風 -->
    <path v-if="gear === 2" d="M40 84Q6 124 12 158Q80 144 148 158Q154 124 120 84Z" fill="#8f5fd0" />

    <!-- 身體後面的東西 -->
    <g v-if="theme === 'meadow'">
      <path d="M34 66Q4 62 2 36Q34 34 46 56Z" fill="#6fb84e" />
      <path d="M126 66Q156 62 158 36Q126 34 114 56Z" fill="#6fb84e" />
      <path
        d="M8 41Q26 46 38 60M152 41Q134 46 122 60"
        fill="none"
        stroke="#a5de84"
        stroke-width="3"
        stroke-linecap="round"
      />
    </g>
    <g v-else-if="theme === 'ocean'">
      <path d="M30 76Q4 64 2 88Q12 90 8 104Q22 104 28 100Z" :fill="color" />
      <path d="M130 76Q156 64 158 88Q148 90 152 104Q138 104 132 100Z" :fill="color" />
      <path
        d="M30 76Q4 64 2 88Q12 90 8 104Q22 104 28 100ZM130 76Q156 64 158 88Q148 90 152 104Q138 104 132 100Z"
        :fill="`url(#${shade})`"
      />
    </g>
    <g v-else-if="theme === 'snow'" :fill="color">
      <circle v-for="([x, y], i) in FLUFF" :key="i" :cx="x" :cy="y" r="15" />
    </g>
    <g v-else-if="theme === 'candy'">
      <path d="M30 96L2 74Q10 96 2 118Z" fill="#fff3b8" />
      <path d="M130 96L158 74Q150 96 158 118Z" fill="#fff3b8" />
      <path
        d="M26 96L6 86M26 96L6 106M134 96L154 86M134 96L154 106"
        stroke="#ffd45e"
        stroke-width="3"
        stroke-linecap="round"
      />
    </g>
    <g v-else>
      <path
        d="M54 48Q44 26 34 20M106 48Q116 26 126 20"
        fill="none"
        :stroke="color"
        stroke-width="6"
        stroke-linecap="round"
      />
      <circle cx="33" cy="18" r="9" fill="#ffe45e" /><circle
        cx="127"
        cy="18"
        r="9"
        fill="#ffe45e"
      />
      <circle cx="30" cy="15" r="3" fill="#fff" /><circle cx="124" cy="15" r="3" fill="#fff" />
    </g>

    <!-- 小角 -->
    <g v-if="theme !== 'space'" fill="#fff1d0">
      <path d="M44 56Q34 34 42 20Q58 30 64 46Z" /><path d="M116 56Q126 34 118 20Q102 30 96 46Z" />
      <path
        d="M39 38Q48 40 54 35M121 38Q112 40 106 35"
        fill="none"
        stroke="#e8c890"
        stroke-width="3"
        stroke-linecap="round"
      />
    </g>

    <!-- 腳 -->
    <template v-if="theme === 'ocean'">
      <ellipse
        v-for="x in [40, 66, 94, 120]"
        :key="x"
        :cx="x"
        cy="149"
        rx="15"
        ry="11"
        :fill="color"
      />
    </template>
    <g v-else :fill="color">
      <ellipse cx="56" cy="152" rx="16" ry="9" /><ellipse cx="104" cy="152" rx="16" ry="9" />
    </g>
    <g :fill="`url(#${shade})`">
      <ellipse cx="56" cy="152" rx="16" ry="9" /><ellipse cx="104" cy="152" rx="16" ry="9" />
    </g>

    <path :d="BODY" :fill="color" />
    <ellipse cx="80" cy="122" rx="34" ry="24" fill="#fff" opacity=".45" />
    <!-- 身上的花樣 -->
    <g v-if="theme === 'ocean'" fill="#fff" opacity=".45">
      <circle cx="44" cy="74" r="6" /><circle cx="56" cy="60" r="4" /><circle
        cx="116"
        cy="70"
        r="6"
      />
    </g>
    <g v-else-if="theme === 'candy'">
      <path
        v-for="([x, y, r, c], i) in [
          [50, 66, 30, '#fff'],
          [66, 54, -20, '#ffe45e'],
          [98, 54, 40, '#fff'],
          [114, 70, -35, '#8fd8ff'],
          [38, 116, 60, '#ffe45e'],
          [122, 118, 20, '#fff'],
        ] as const"
        :key="i"
        d="M-5 0H5"
        :transform="`translate(${x} ${y}) rotate(${r})`"
        :stroke="c"
        stroke-width="4.5"
        stroke-linecap="round"
      />
    </g>
    <g v-else-if="theme === 'space'" fill="#fff" opacity=".6">
      <path
        v-for="([x, y], i) in [
          [48, 66],
          [112, 62],
          [38, 118],
        ] as const"
        :key="i"
        d="M0-6L1.6-1.6L6 0L1.6 1.6L0 6L-1.6 1.6L-6 0L-1.6-1.6Z"
        :transform="`translate(${x} ${y})`"
      />
    </g>
    <path :d="BODY" :fill="`url(#${shade})`" />
    <path :d="BODY" :fill="`url(#${shine})`" />

    <!-- 小手 -->
    <g :fill="color">
      <ellipse cx="25" cy="118" rx="9" ry="13" transform="rotate(24 25 118)" />
      <ellipse cx="135" cy="118" rx="9" ry="13" transform="rotate(-24 135 118)" />
    </g>

    <!-- 臉 -->
    <g fill="#ff7f9f" opacity=".5">
      <ellipse cx="45" cy="101" rx="9" ry="6" /><ellipse cx="115" cy="101" rx="9" ry="6" />
    </g>
    <template v-if="mood === 'idle'">
      <circle cx="59" cy="88" r="8.5" fill="#3a2a4a" /><circle
        cx="101"
        cy="88"
        r="8.5"
        fill="#3a2a4a"
      />
      <circle cx="62" cy="85" r="3" fill="#fff" /><circle cx="104" cy="85" r="3" fill="#fff" />
      <path
        d="M48 73L67 79M112 73L93 79"
        stroke="#3a2a4a"
        stroke-width="4.5"
        stroke-linecap="round"
      />
      <path
        d="M68 104Q80 112 92 104"
        fill="none"
        stroke="#3a2a4a"
        stroke-width="4"
        stroke-linecap="round"
      />
      <path d="M84 107L88 115L91 105Z" fill="#fff" />
    </template>
    <template v-else-if="mood === 'hurt'">
      <path
        d="M52 81L66 88L52 95M108 81L94 88L108 95"
        fill="none"
        stroke="#3a2a4a"
        stroke-width="4.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <ellipse cx="80" cy="110" rx="8" ry="9" fill="#7a3048" />
    </template>
    <template v-else>
      <path
        d="M50 91Q59 79 68 91M92 91Q101 79 110 91"
        fill="none"
        stroke="#3a2a4a"
        stroke-width="4.5"
        stroke-linecap="round"
      />
      <path d="M64 101Q80 105 96 101Q94 121 80 121Q66 121 64 101Z" fill="#7a3048" />
      <path d="M71 115Q80 109 89 115Q85 121 80 121Q75 121 71 115Z" fill="#ff8fa8" />
      <path v-if="mood === 'laugh'" d="M86 103.5L89 110L93 102Z" fill="#fff" />
    </template>

    <!-- 配件：領結、披風的領子、皇冠 -->
    <g v-if="gear === 1">
      <path d="M80 134L58 124V146ZM80 134L102 124V146Z" fill="#e0566e" /><circle
        cx="80"
        cy="134"
        r="6"
        fill="#ff8fa0"
      />
    </g>
    <g v-else-if="gear === 2">
      <path
        d="M40 124Q80 146 120 124"
        fill="none"
        stroke="#8f5fd0"
        stroke-width="7"
        stroke-linecap="round"
      /><circle cx="80" cy="136" r="7" fill="#ffd84a" />
    </g>
    <g v-else-if="gear === 3">
      <path d="M58 44L54 14L69 27L80 8L91 27L106 14L102 44Q80 50 58 44Z" fill="#ffd23e" />
      <path d="M58 44L57 36Q80 42 103 36L102 44Q80 50 58 44Z" fill="#f0a820" />
      <circle cx="80" cy="30" r="4.5" fill="#e0566e" />
    </g>
  </g>
</template>
