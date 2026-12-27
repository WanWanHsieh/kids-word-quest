<script setup lang="ts">
import { useId } from 'vue'
import type { OutfitShape } from '@/types/pet'

// 寵物的衣服（手寫 SVG，座標對齊 PetAvatar 的 160×170 畫布）。
// layer：back 畫在身體後面（披風、翅膀）、body 畫在身體上（衣服、裙子，
// 之後還會蓋上身體的光影）、front 畫在臉下面最前面（領結、圍巾、項鍊）。
// 一件衣服可以分好幾層畫，例如披風本體在 back、領口的繩子在 front。
// 商店小圖用 all，整件畫出來。
const props = defineProps<{ shape: OutfitShape; color: string; layer: OutfitLayer | 'all' }>()
const uid = useId()
const clip = `outfit-clip-${uid}`
const clip2 = `outfit-clip2-${uid}`
const gloss = `outfit-gloss-${uid}`
const fade = `outfit-fade-${uid}`

const on = (l: OutfitLayer): boolean => props.layer === 'all' || props.layer === l

/** 沿著脖子的弧線取點（項鍊、花環用） */
function neckPoint(t: number): { x: number; y: number } {
  const [x0, y0, cx, cy, x1, y1] = [44, 111, 80, 136, 116, 111]
  const u = 1 - t
  return {
    x: u * u * x0 + 2 * u * t * cx + t * t * x1,
    y: u * u * y0 + 2 * u * t * cy + t * t * y1,
  }
}
const PEARLS = Array.from({ length: 13 }, (_, i) => neckPoint(i / 12))
const WREATH_FLOWERS = [0.06, 0.28, 0.5, 0.72, 0.94].map(neckPoint)
const WREATH_LEAVES = [0.17, 0.39, 0.61, 0.83].map((t) => {
  const p = neckPoint(t)
  const q = neckPoint(t + 0.01)
  return { ...p, a: (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI }
})

/** 五角星的 points 字串 */
function star(cx: number, cy: number, r: number): string {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.48 : r
    const a = (Math.PI / 5) * i - Math.PI / 2
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`)
  }
  return pts.join(' ')
}
const SKIRT_STARS = [
  [40, 140, 3.4],
  [56, 147, 2.6],
  [70, 140, 3],
  [88, 146, 3.4],
  [104, 140, 2.6],
  [120, 146, 3.2],
  [62, 154, 2.2],
  [98, 154, 2.4],
  [30, 150, 2.2],
  [132, 152, 2.2],
] as const

/** 草莓背心的籽（交錯排） */
const SEEDS = [0, 1, 2, 3].flatMap((r) =>
  Array.from({ length: 8 }, (_, i) => ({ x: 30 + (r % 2) * 7 + i * 14, y: 122 + r * 8 })),
)
/** 草莓背心領口的葉子 */
const BERRY_LEAVES = Array.from({ length: 8 }, (_, i) => {
  const t = i / 7
  const u = 1 - t
  return {
    x: u * u * 44 + 2 * u * t * 80 + t * t * 116,
    y: u * u * 113 + 2 * u * t * 131 + t * t * 113,
  }
})
/** 愛心項鍊鍊子上的小金珠 */
const CHAIN_BEADS = [0.15, 0.3, 0.7, 0.85].map(neckPoint)
/** 公主裙下擺的蕾絲（沿著下擺弧線） */
const LACE = Array.from({ length: 14 }, (_, i) => {
  const x = 16 + i * 10
  const d = (x - 80) / 66
  return { x, y: 161 - 3 * (1 - d * d) }
})
/** 聖誕斗篷的絨毛：下擺一圈、領口一圈 */
const FUR = Array.from({ length: 16 }, (_, i) => {
  const x = 8 + i * 9.6
  const d = (x - 80) / 72
  return { x, y: 160 - 5 * d * d }
})
const COLLAR = Array.from({ length: 10 }, (_, i) => {
  const t = i / 9
  const u = 1 - t
  return { x: 36 + 88 * t, y: u * u * 109 + 2 * u * t * 135 + t * t * 109 }
})
/** 彩虹紗裙：由外（最長）到裡（最短）一層一種顏色 */
const RAINBOW = ['#f48aa8', '#fbb27a', '#fbe07a', '#98dba0', '#8cc8f4', '#b8a0f0'].map((c, i) => {
  const w = 72 - i * 5.5
  const y = 158 - i * 5
  const l = 80 - w
  const r = 80 + w
  return {
    c,
    d: `M31 126Q80 140 129 126Q${r - 3} ${y - 14} ${r} ${y}Q80 ${y + 12} ${l} ${y}Q${l + 3} ${y - 14} 31 126Z`,
  }
})
/** 星星睡衣的星星 */
const PJ_STARS = [
  [36, 122, 4],
  [58, 129, 3],
  [104, 126, 4],
  [126, 132, 3],
  [44, 140, 4],
  [66, 145, 3],
  [96, 143, 3.4],
  [116, 145, 4],
] as const
/** 西瓜裙的籽 */
const MELON_SEEDS = [
  [42, 136],
  [60, 141],
  [80, 143],
  [100, 141],
  [118, 136],
  [34, 145],
  [51, 149],
  [70, 151],
  [90, 151],
  [109, 149],
  [126, 145],
] as const
/** 美人魚裙的鱗片（一排一排錯開） */
const SCALES = [138, 145, 152]
  .flatMap((y, r) =>
    Array.from({ length: 8 }, (_, i) => {
      const x = 34 + i * 12 + (r % 2) * 6
      return `M${x} ${y}q6 7 12 0`
    }),
  )
  .join('')
/** 冰淇淋裙的巧克力米：x、y、角度、顏色 */
const SPRINKLES = [
  [36, 143, 30, '#6bb7e8'],
  [52, 150, -40, '#f8e06a'],
  [66, 144, 20, '#7cc36a'],
  [80, 153, -20, '#6bb7e8'],
  [95, 145, 50, '#f8e06a'],
  [109, 151, -35, '#7cc36a'],
  [124, 143, 15, '#6bb7e8'],
] as const
/** 恐龍背刺：右半邊由上到下，另一邊鏡射 */
const SPIKES = [
  'M112 46L132 26L130 62Z',
  'M124 62L152 50L138 82Z',
  'M130 82L164 78L142 104Z',
  'M132 104L164 110L136 126Z',
  'M126 124L152 138L118 142Z',
] as const
/** 魔法斗篷的星星（身體兩邊露出來的地方） */
const CAPE_STARS = [
  [27, 128, 4],
  [22, 146, 3],
  [36, 153, 4],
  [133, 128, 4],
  [138, 146, 3],
  [124, 153, 4],
  [62, 155, 3],
  [98, 155, 3],
] as const
</script>

<script lang="ts">
export type OutfitLayer = 'back' | 'body' | 'front'

/** 每種版型畫在哪幾層 */
export const OUTFIT_LAYERS: Record<OutfitShape, readonly OutfitLayer[]> = {
  cape: ['back', 'front'],
  angel: ['back'],
  butterfly: ['back'],
  fairy: ['back'],
  backpack: ['back', 'front'],
  raincoat: ['back', 'body'],
  berry: ['body'],
  shorts: ['body'],
  princess: ['body'],
  bell: ['front'],
  heart: ['front'],
  shirt: ['body'],
  sweater: ['body'],
  sailor: ['body'],
  tutu: ['body'],
  tulle: ['body'],
  plaid: ['body'],
  bowtie: ['front'],
  scarf: ['front'],
  pearls: ['front'],
  wreath: ['front'],
  santa: ['back', 'front'],
  snow: ['body'],
  apron: ['body'],
  astronaut: ['back', 'body'],
  bearpack: ['back', 'front'],
  rainbow: ['body'],
  pajama: ['body'],
  jersey: ['body'],
  melon: ['body'],
  wizard: ['back', 'front'],
  bee: ['back', 'front'],
  medal: ['front'],
  pirate: ['body'],
  firesuit: ['body'],
  overalls: ['body'],
  mermaid: ['body'],
  icecream: ['body'],
  rocket: ['back', 'front'],
  dinospikes: ['back', 'front'],
  bandana: ['front'],
}

/** 商店小圖要框住的範圍（SVG viewBox） */
export const OUTFIT_THUMB: Record<OutfitShape, string> = {
  cape: '10 98 140 62',
  angel: '-12 44 184 110',
  butterfly: '-12 44 184 110',
  fairy: '-14 14 188 146',
  backpack: '4 88 152 66',
  raincoat: '4 20 152 136',
  berry: '10 100 140 56',
  shorts: '12 116 136 46',
  princess: '0 114 160 56',
  bell: '36 100 88 48',
  heart: '36 100 88 52',
  shirt: '10 100 140 56',
  sweater: '10 100 140 56',
  sailor: '10 100 140 56',
  tutu: '8 116 144 46',
  tulle: '8 116 144 46',
  plaid: '12 116 136 46',
  bowtie: '44 96 72 40',
  scarf: '22 102 116 62',
  pearls: '34 100 92 44',
  wreath: '30 98 100 48',
  santa: '0 96 160 74',
  snow: '10 100 140 56',
  apron: '18 106 124 58',
  astronaut: '0 0 160 156',
  bearpack: '2 50 168 102',
  rainbow: '2 116 156 54',
  pajama: '10 100 140 56',
  jersey: '10 100 140 56',
  melon: '4 116 152 52',
  wizard: '6 96 148 72',
  bee: '-14 40 188 112',
  medal: '34 104 92 56',
  pirate: '10 100 140 56',
  firesuit: '10 100 140 56',
  overalls: '12 104 136 58',
  mermaid: '0 114 160 58',
  icecream: '4 116 152 52',
  rocket: '-16 30 192 130',
  dinospikes: '-14 28 188 126',
  bandana: '32 100 96 54',
}
</script>

<template>
  <g v-if="layer === 'all' || OUTFIT_LAYERS[props.shape].includes(layer)">
    <defs>
      <linearGradient :id="gloss" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".45" />
        <stop offset=".5" stop-color="#fff" stop-opacity="0" />
        <stop offset="1" stop-color="#3a2a4a" stop-opacity=".18" />
      </linearGradient>
      <radialGradient :id="fade" cx="100%" cy="50%" r="100%">
        <stop offset="0" stop-color="#fff" stop-opacity=".7" />
        <stop offset=".6" stop-color="#fff" stop-opacity=".1" />
        <stop offset="1" stop-color="#fff" stop-opacity="0" />
      </radialGradient>
    </defs>

    <!-- 披風：本體在身體後面，有內裡和金色滾邊；領口的繩子和扣子在前面 -->
    <template v-if="shape === 'cape'">
      <g v-if="on('back')">
        <path
          d="M38 104Q18 136 14 156Q48 164 80 160Q112 164 146 156Q142 136 122 104Z"
          :fill="color"
        />
        <path
          d="M14 156Q48 164 80 160Q112 164 146 156L144 150Q112 157 80 153Q48 157 16 150Z"
          fill="#fff"
          opacity=".55"
        />
        <path
          d="M38 104Q18 136 14 156Q48 164 80 160Q112 164 146 156Q142 136 122 104"
          fill="none"
          stroke="#f8d048"
          stroke-width="3"
          stroke-linejoin="round"
        />
        <path
          d="M38 104Q18 136 14 156Q48 164 80 160Q112 164 146 156Q142 136 122 104Z"
          :fill="`url(#${gloss})`"
        />
      </g>
      <g v-if="on('front')">
        <path
          d="M42 106Q60 118 74 118"
          fill="none"
          :stroke="color"
          stroke-width="5"
          stroke-linecap="round"
        />
        <path
          d="M118 106Q100 118 86 118"
          fill="none"
          :stroke="color"
          stroke-width="5"
          stroke-linecap="round"
        />
        <circle cx="80" cy="119" r="7" fill="#f8d048" stroke="#fff" stroke-width="2" />
        <circle cx="78" cy="117" r="2.2" fill="#fff" opacity=".8" />
      </g>
    </template>

    <!-- 天使翅膀：一層一層的白色羽毛，左右對稱 -->
    <template v-else-if="shape === 'angel'">
      <g v-for="m in [1, -1]" :key="m" :transform="m === 1 ? undefined : 'matrix(-1 0 0 1 160 0)'">
        <path
          d="M50 102C34 58 -2 46 -6 70C-8 84 0 90 6 92C-2 100 0 112 10 112C4 120 12 128 22 124C22 132 34 134 42 124Z"
          :fill="color"
          stroke="#e4dcf4"
          stroke-width="1.5"
          stroke-linejoin="round"
        />
        <g fill="none" stroke="#d8ccef" stroke-width="2" stroke-linecap="round">
          <path d="M42 100C30 84 16 78 2 80" />
          <path d="M42 110C32 104 20 102 8 104" />
          <path d="M44 118C38 116 30 116 22 120" />
        </g>
        <path
          d="M50 102C34 58 -2 46 -6 70C-8 84 0 90 6 92"
          fill="none"
          stroke="#fff"
          stroke-width="3"
          opacity=".9"
        />
      </g>
    </template>

    <!-- 蝴蝶翅膀：上下兩片、漸層、白點點 -->
    <template v-else-if="shape === 'butterfly'">
      <g v-for="m in [1, -1]" :key="m" :transform="m === 1 ? undefined : 'matrix(-1 0 0 1 160 0)'">
        <path d="M50 100C36 52 -10 44 -6 76C-4 96 24 104 50 106Z" :fill="color" />
        <path d="M50 112C30 112 4 122 12 142C20 156 42 140 52 120Z" :fill="color" />
        <path d="M50 100C36 52 -10 44 -6 76C-4 96 24 104 50 106Z" :fill="`url(#${fade})`" />
        <path d="M50 112C30 112 4 122 12 142C20 156 42 140 52 120Z" :fill="`url(#${fade})`" />
        <g fill="none" stroke="#3a2a4a" stroke-opacity=".25" stroke-width="2.5">
          <path d="M50 100C36 52 -10 44 -6 76C-4 96 24 104 50 106" />
          <path d="M50 112C30 112 4 122 12 142C20 156 42 140 52 120" />
        </g>
        <circle cx="6" cy="72" r="6" fill="#fff" opacity=".9" />
        <circle cx="22" cy="64" r="3.5" fill="#fff" opacity=".9" />
        <circle cx="20" cy="136" r="4.2" fill="#fff" opacity=".9" />
        <circle cx="4" cy="88" r="2.6" fill="#fff" opacity=".9" />
      </g>
    </template>

    <!-- 仙女翅膀：半透明、尖尖長長，上大下小，有白色葉脈和亮晶晶 -->
    <template v-else-if="shape === 'fairy'">
      <g v-for="m in [1, -1]" :key="m" :transform="m === 1 ? undefined : 'matrix(-1 0 0 1 160 0)'">
        <path
          d="M52 100C40 62 10 18 -4 24C-12 42 10 84 50 106Z"
          :fill="color"
          opacity=".72"
          stroke="#fff"
          stroke-width="2"
          stroke-linejoin="round"
        />
        <path
          d="M52 112C36 118 8 138 14 152C24 160 44 138 54 120Z"
          :fill="color"
          opacity=".72"
          stroke="#fff"
          stroke-width="2"
          stroke-linejoin="round"
        />
        <path d="M52 100C40 62 10 18 -4 24C-12 42 10 84 50 106Z" :fill="`url(#${fade})`" />
        <g fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".85">
          <path d="M50 102C36 76 16 46 2 30" />
          <path d="M36 78C26 74 16 68 8 58" />
          <path d="M52 116C40 126 28 138 20 148" />
        </g>
        <polygon :points="star(12, 46, 3.4)" fill="#fff" />
        <circle cx="26" cy="68" r="1.6" fill="#fff" />
        <circle cx="4" cy="34" r="1.3" fill="#fff" />
        <circle cx="30" cy="136" r="1.5" fill="#fff" />
      </g>
    </template>

    <!-- 小書包：書包在背後兩邊露出來，前面是兩條背帶和金色扣環 -->
    <template v-else-if="shape === 'backpack'">
      <g v-if="on('back')">
        <rect x="14" y="92" width="132" height="56" rx="22" :fill="color" />
        <rect x="8" y="116" width="16" height="26" rx="7" :fill="color" />
        <rect x="136" y="116" width="16" height="26" rx="7" :fill="color" />
        <rect x="8" y="116" width="16" height="26" rx="7" fill="#3a2a4a" opacity=".12" />
        <rect x="136" y="116" width="16" height="26" rx="7" fill="#3a2a4a" opacity=".12" />
        <rect x="14" y="92" width="132" height="56" rx="22" :fill="`url(#${gloss})`" />
      </g>
      <g v-if="on('front')">
        <g
          v-for="m in [1, -1]"
          :key="m"
          :transform="m === 1 ? undefined : 'matrix(-1 0 0 1 160 0)'"
        >
          <path
            d="M40 112Q42 128 46 146"
            fill="none"
            :stroke="color"
            stroke-width="8"
            stroke-linecap="round"
          />
          <path
            d="M40 112Q42 128 46 146"
            fill="none"
            stroke="#fff"
            stroke-width="1.3"
            stroke-dasharray="2 2.5"
            opacity=".8"
          />
          <rect
            x="38"
            y="126"
            width="10"
            height="6"
            rx="2"
            fill="#f8d048"
            stroke="#fff"
            stroke-width="1.2"
          />
        </g>
      </g>
    </template>

    <!-- 雨衣：黃色雨衣，帽兜在頭後面露一圈，前襟有牛角扣和口袋 -->
    <template v-else-if="shape === 'raincoat'">
      <g v-if="on('back')">
        <path d="M22 106C8 70 28 22 80 20C132 22 152 70 138 106Z" :fill="color" />
        <path
          d="M22 106C8 70 28 22 80 20C132 22 152 70 138 106"
          fill="none"
          stroke="#fff"
          stroke-width="3"
          opacity=".6"
        />
        <path d="M22 106C8 70 28 22 80 20C132 22 152 70 138 106Z" :fill="`url(#${gloss})`" />
      </g>
      <g v-if="on('body')">
        <clipPath :id="clip">
          <path d="M24 100C26 136 52 150 80 150C108 150 134 136 136 100V110H24Z" />
        </clipPath>
        <ellipse cx="30" cy="108" rx="8" ry="7" :fill="color" transform="rotate(24 30 108)" />
        <ellipse cx="130" cy="108" rx="8" ry="7" :fill="color" transform="rotate(-24 130 108)" />
        <g :clip-path="layer === 'all' ? undefined : `url(#${clip})`">
          <path d="M22 108Q80 120 138 108V152H22Z" :fill="color" />
          <path d="M80 120V152" stroke="#3a2a4a" stroke-width="2" opacity=".18" />
          <rect x="32" y="136" width="16" height="5" rx="2.5" fill="#fff" opacity=".7" />
          <rect x="112" y="136" width="16" height="5" rx="2.5" fill="#fff" opacity=".7" />
          <path d="M22 108Q80 120 138 108V152H22Z" :fill="`url(#${gloss})`" />
        </g>
        <path
          d="M56 112L80 122L68 130Z M104 112L80 122L92 130Z"
          :fill="color"
          stroke="#fff"
          stroke-width="1.6"
          stroke-linejoin="round"
        />
        <rect
          v-for="y in [128, 136, 144]"
          :key="y"
          x="76"
          :y="y"
          width="8"
          height="3.6"
          rx="1.8"
          fill="#fff"
        />
      </g>
    </template>

    <!-- 草莓背心：紅色背心、一顆顆小籽，領口一圈綠葉子 -->
    <template v-else-if="shape === 'berry'">
      <clipPath :id="clip">
        <path d="M24 100C26 136 52 150 80 150C108 150 134 136 136 100V112H24Z" />
      </clipPath>
      <g :clip-path="layer === 'all' ? undefined : `url(#${clip})`">
        <path d="M22 112Q80 124 138 112V152H22Z" :fill="color" />
        <ellipse
          v-for="(d, i) in SEEDS"
          :key="i"
          :cx="d.x"
          :cy="d.y"
          rx="1.3"
          ry="2"
          fill="#fff3a0"
          opacity=".95"
        />
        <path d="M22 112Q80 124 138 112V152H22Z" :fill="`url(#${gloss})`" />
      </g>
      <path
        d="M44 113Q80 131 116 113"
        fill="none"
        stroke="#7cc46a"
        stroke-width="5"
        stroke-linecap="round"
      />
      <ellipse
        v-for="(l, i) in BERRY_LEAVES"
        :key="`b${i}`"
        :cx="l.x"
        :cy="l.y + 4"
        rx="3.6"
        ry="6.5"
        fill="#6cbf5c"
        stroke="#fff"
        stroke-width=".8"
      />
    </template>

    <!-- 牛仔短褲：兩條褲管、白色車線、反折褲腳、金色釦子 -->
    <template v-else-if="shape === 'shorts'">
      <path
        d="M30 124Q80 138 130 124L138 152Q112 157 86 153L80 143L74 153Q48 157 22 152Z"
        :fill="color"
      />
      <path d="M22 148Q48 153 74 149L74 153Q48 157 22 152Z" fill="#fff" opacity=".4" />
      <path d="M86 149Q112 153 138 148L138 152Q112 157 86 153Z" fill="#fff" opacity=".4" />
      <g
        fill="none"
        stroke="#fff"
        stroke-width="1.2"
        stroke-dasharray="2 2.5"
        stroke-linecap="round"
        opacity=".85"
      >
        <path d="M30 130Q80 144 130 130" />
        <path d="M80 136V142" />
        <path d="M100 136Q108 139 116 135" />
        <path d="M44 135Q52 139 60 136" />
      </g>
      <path
        d="M30 124Q80 138 130 124L138 152Q112 157 86 153L80 143L74 153Q48 157 22 152Z"
        :fill="`url(#${gloss})`"
      />
      <circle cx="80" cy="133" r="2.4" fill="#f8d048" stroke="#fff" stroke-width="1" />
    </template>

    <!-- 公主裙：兩層長蓬裙、白色蕾絲下擺、珍珠垂墜線、腰帶蝴蝶結 -->
    <template v-else-if="shape === 'princess'">
      <path
        d="M30 126Q80 140 130 126Q150 146 156 164Q118 170 80 167Q42 170 4 164Q10 146 30 126Z"
        :fill="color"
        opacity=".6"
      />
      <circle v-for="(c, i) in LACE" :key="i" :cx="c.x" :cy="c.y" r="5" fill="#fff" opacity=".7" />
      <path
        d="M31 126Q80 140 129 126Q144 144 147 160Q114 166 80 163Q46 166 13 160Q16 144 31 126Z"
        :fill="color"
      />
      <g fill="none" stroke="#fff" stroke-width="2.2" opacity=".75" stroke-linecap="round">
        <path d="M34 134Q57 152 80 142Q103 152 126 134" />
        <path d="M24 150Q52 162 80 156Q108 162 136 150" />
      </g>
      <g fill="#fbf6ee" stroke="#e6dccb" stroke-width=".7">
        <circle cx="34" cy="134" r="2.6" />
        <circle cx="80" cy="142" r="2.6" />
        <circle cx="126" cy="134" r="2.6" />
      </g>
      <path
        d="M31 126Q80 140 129 126Q144 144 147 160Q114 166 80 163Q46 166 13 160Q16 144 31 126Z"
        :fill="`url(#${gloss})`"
      />
      <path d="M30 122Q80 136 130 122L130 129Q80 143 30 129Z" fill="#fff" opacity=".95" />
      <path d="M80 133L68 126Q64 133 68 140Z" :fill="color" stroke="#fff" stroke-width="1.5" />
      <path d="M80 133L92 126Q96 133 92 140Z" :fill="color" stroke="#fff" stroke-width="1.5" />
      <circle cx="80" cy="133" r="3.8" :fill="color" stroke="#fff" stroke-width="1.5" />
    </template>

    <!-- 鈴鐺項圈：紅色項圈，中間掛一顆金色小鈴鐺 -->
    <template v-else-if="shape === 'bell'">
      <path
        d="M44 111Q80 136 116 111"
        fill="none"
        :stroke="color"
        stroke-width="7"
        stroke-linecap="round"
      />
      <path
        d="M44 111Q80 136 116 111"
        fill="none"
        stroke="#fff"
        stroke-width="1.4"
        stroke-dasharray="2 4"
        stroke-linecap="round"
        opacity=".7"
      />
      <circle cx="80" cy="126" r="2.4" fill="none" stroke="#d8a830" stroke-width="1.6" />
      <circle cx="80" cy="135" r="8.5" fill="#f8d048" />
      <path d="M71.5 134H88.5" stroke="#c89828" stroke-width="1.6" />
      <circle cx="80" cy="139" r="2.1" fill="#a87820" />
      <path d="M80 140V143.5" stroke="#a87820" stroke-width="1.8" stroke-linecap="round" />
      <circle cx="76.5" cy="131.5" r="2.4" fill="#fff" opacity=".8" />
    </template>

    <!-- 愛心項鍊：細細的金鍊子加小金珠，中間一顆大愛心 -->
    <template v-else-if="shape === 'heart'">
      <path d="M44 111Q80 136 116 111" fill="none" stroke="#f8d048" stroke-width="1.8" />
      <circle v-for="(b, i) in CHAIN_BEADS" :key="i" :cx="b.x" :cy="b.y" r="1.8" fill="#f8d048" />
      <circle cx="80" cy="126" r="2.4" fill="none" stroke="#f8d048" stroke-width="1.6" />
      <path
        d="M80 147l-9.5-9.5a5.3 5.3 0 0 1 9.5-5.8a5.3 5.3 0 0 1 9.5 5.8Z"
        :fill="color"
        stroke="#fff"
        stroke-width="1.8"
        stroke-linejoin="round"
      />
      <path
        d="M80 147l-9.5-9.5a5.3 5.3 0 0 1 9.5-5.8a5.3 5.3 0 0 1 9.5 5.8Z"
        :fill="`url(#${gloss})`"
      />
      <ellipse cx="75" cy="134" rx="2.2" ry="1.5" fill="#fff" opacity=".9" />
      <polygon :points="star(93, 128, 3)" fill="#fff" />
    </template>

    <!-- 條紋衣：圓領、口袋、短袖；身體部分照身體剪 -->
    <template v-else-if="shape === 'shirt'">
      <clipPath :id="clip">
        <path d="M24 100C26 136 52 150 80 150C108 150 134 136 136 100V112H24Z" />
      </clipPath>
      <ellipse cx="30" cy="108" rx="8" ry="7" :fill="color" transform="rotate(24 30 108)" />
      <ellipse cx="130" cy="108" rx="8" ry="7" :fill="color" transform="rotate(-24 130 108)" />
      <g :clip-path="layer === 'all' ? undefined : `url(#${clip})`">
        <path d="M22 112Q80 124 138 112V152H22Z" :fill="color" />
        <path d="M22 126Q80 136 138 126V132Q80 142 22 132Z" fill="#fff" opacity=".85" />
        <path d="M22 140Q80 150 138 140V146Q80 156 22 146Z" fill="#fff" opacity=".85" />
        <path d="M22 112Q80 124 138 112V152H22Z" :fill="`url(#${gloss})`" />
      </g>
      <path
        d="M48 116Q80 128 112 116"
        fill="none"
        stroke="#fff"
        stroke-width="4"
        stroke-linecap="round"
      />
      <rect x="94" y="128" width="16" height="13" rx="4" fill="#fff" opacity=".95" />
      <path d="M102 138l-4-4a2.4 2.4 0 0 1 4-2.6a2.4 2.4 0 0 1 4 2.6Z" fill="#f08aa8" />
    </template>

    <!-- 毛衣：麻花針織紋、羅紋領口和下擺、胸前愛心 -->
    <template v-else-if="shape === 'sweater'">
      <clipPath :id="clip">
        <path d="M24 100C26 136 52 150 80 150C108 150 134 136 136 100V110H24Z" />
      </clipPath>
      <ellipse cx="30" cy="108" rx="8" ry="7" :fill="color" transform="rotate(24 30 108)" />
      <ellipse cx="130" cy="108" rx="8" ry="7" :fill="color" transform="rotate(-24 130 108)" />
      <g :clip-path="layer === 'all' ? undefined : `url(#${clip})`">
        <path d="M22 110Q80 122 138 110V152H22Z" :fill="color" />
        <g fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".55">
          <path
            v-for="x in [40, 60, 100, 120]"
            :key="x"
            :d="`M${x - 3} 120q6 4 0 8q-6 4 0 8q6 4 0 8q-6 4 0 8`"
          />
        </g>
        <path d="M22 141Q80 156 138 141V152H22Z" fill="#3a2a4a" opacity=".1" />
        <g stroke="#fff" stroke-width="1.6" opacity=".45">
          <path
            v-for="x in [34, 44, 54, 64, 74, 84, 94, 104, 114, 124]"
            :key="x"
            :d="`M${x} 143v8`"
          />
        </g>
        <path d="M22 110Q80 122 138 110V152H22Z" :fill="`url(#${gloss})`" />
      </g>
      <path
        d="M46 113Q80 127 114 113"
        fill="none"
        :stroke="color"
        stroke-width="7"
        stroke-linecap="round"
      />
      <path
        d="M46 113Q80 127 114 113"
        fill="none"
        stroke="#fff"
        stroke-width="7"
        stroke-dasharray="1.6 3"
        opacity=".5"
      />
      <path
        d="M80 140l-7-7a4.2 4.2 0 0 1 7-4.6a4.2 4.2 0 0 1 7 4.6Z"
        fill="#f8a0b8"
        stroke="#fff"
        stroke-width="1.5"
      />
    </template>

    <!-- 水手服：白色上衣、方形水手領（兩條白線）、紅色領巾 -->
    <template v-else-if="shape === 'sailor'">
      <clipPath :id="clip">
        <path d="M24 100C26 136 52 150 80 150C108 150 134 136 136 100V110H24Z" />
      </clipPath>
      <ellipse cx="30" cy="108" rx="8" ry="7" fill="#fbfaff" transform="rotate(24 30 108)" />
      <ellipse cx="130" cy="108" rx="8" ry="7" fill="#fbfaff" transform="rotate(-24 130 108)" />
      <g :clip-path="layer === 'all' ? undefined : `url(#${clip})`">
        <path d="M22 110Q80 122 138 110V152H22Z" fill="#fbfaff" />
        <path d="M22 144Q80 156 138 144V152H22Z" :fill="color" />
        <path d="M22 110Q80 122 138 110V152H22Z" :fill="`url(#${gloss})`" />
      </g>
      <path d="M30 110Q80 126 130 110L116 128L80 144L44 128Z" :fill="color" />
      <path
        d="M36 114L48 127L80 139L112 127L124 114"
        fill="none"
        stroke="#fff"
        stroke-width="2"
        stroke-linejoin="round"
      />
      <path
        d="M80 140L72 152L78 150Z M80 140L88 152L82 150Z"
        fill="#e05a5a"
        stroke="#e05a5a"
        stroke-width="3"
        stroke-linejoin="round"
      />
      <path d="M80 141L69 134Q66 140 69 146Z" fill="#e05a5a" />
      <path d="M80 141L91 134Q94 140 91 146Z" fill="#e05a5a" />
      <circle cx="80" cy="141" r="4" fill="#e05a5a" stroke="#fff" stroke-width="1.5" />
    </template>

    <!-- 蓬蓬裙：套在腰上往外蓬開，兩層紗＋荷葉邊下擺＋腰帶小蝴蝶結 -->
    <template v-else-if="shape === 'tutu'">
      <!-- 後面那層紗（比較淡、比較長） -->
      <path
        d="M30 126Q80 140 130 126L150 148Q146 156 136 152Q128 160 118 154Q108 161 98 155Q89 161 80 156Q71 161 62 155Q52 161 42 154Q32 160 24 152Q14 156 10 148Z"
        :fill="color"
        opacity=".7"
      />
      <!-- 前面那層紗 -->
      <path
        d="M31 126Q80 140 129 126L144 145Q140 151 132 148Q125 155 116 150Q107 156 98 151Q89 157 80 152Q71 157 62 151Q53 156 44 150Q35 155 28 148Q20 151 16 145Z"
        :fill="color"
      />
      <!-- 打褶的亮線 -->
      <g stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".35" fill="none">
        <path d="M48 132L36 147" />
        <path d="M64 135L58 151" />
        <path d="M80 136V151" />
        <path d="M96 135L102 151" />
        <path d="M112 132L124 147" />
      </g>
      <path
        d="M31 126Q80 140 129 126L144 145Q140 151 132 148Q125 155 116 150Q107 156 98 151Q89 157 80 152Q71 157 62 151Q53 156 44 150Q35 155 28 148Q20 151 16 145Z"
        :fill="`url(#${gloss})`"
      />
      <!-- 腰帶＋蝴蝶結 -->
      <path d="M29 122Q80 136 131 122L131 129Q80 143 29 129Z" fill="#fff" opacity=".9" />
      <path d="M80 133L70 127Q67 133 70 139Z" :fill="color" stroke="#fff" stroke-width="1.5" />
      <path d="M80 133L90 127Q93 133 90 139Z" :fill="color" stroke="#fff" stroke-width="1.5" />
      <circle cx="80" cy="133" r="3.5" :fill="color" stroke="#fff" stroke-width="1.5" />
    </template>

    <!-- 星星紗裙：三層半透明紗，點綴金色小星星 -->
    <template v-else-if="shape === 'tulle'">
      <path
        d="M30 126Q80 140 130 126Q146 140 150 154Q115 164 80 160Q45 164 10 154Q14 140 30 126Z"
        :fill="color"
        opacity=".45"
      />
      <path
        d="M31 126Q80 140 129 126Q142 138 145 150Q112 158 80 155Q48 158 15 150Q18 138 31 126Z"
        :fill="color"
        opacity=".6"
      />
      <path
        d="M32 126Q80 140 128 126Q138 136 140 146Q110 152 80 150Q50 152 20 146Q22 136 32 126Z"
        :fill="color"
        opacity=".75"
      />
      <path
        d="M32 126Q80 140 128 126Q138 136 140 146Q110 152 80 150Q50 152 20 146Q22 136 32 126Z"
        :fill="`url(#${gloss})`"
      />
      <polygon
        v-for="(s, i) in SKIRT_STARS"
        :key="i"
        :points="star(s[0], s[1], s[2])"
        fill="#f8d048"
      />
      <circle v-for="x in [48, 80, 112]" :key="x" :cx="x" cy="152" r="1.2" fill="#fff" />
      <path d="M30 122Q80 136 130 122L130 129Q80 143 30 129Z" fill="#fff" opacity=".9" />
      <polygon
        :points="star(80, 133, 5.5)"
        fill="#f8d048"
        stroke="#fff"
        stroke-width="1.2"
        stroke-linejoin="round"
      />
    </template>

    <!-- 格子裙：百褶 A 字裙，格紋，腰帶加釦子 -->
    <template v-else-if="shape === 'plaid'">
      <clipPath :id="clip2">
        <path d="M32 124Q80 138 128 124L142 152Q80 162 18 152Z" />
      </clipPath>
      <g :clip-path="`url(#${clip2})`">
        <path d="M32 124Q80 138 128 124L142 152Q80 162 18 152Z" :fill="color" />
        <g stroke="#fff" opacity=".45">
          <path d="M10 140H150" stroke-width="3" />
          <path d="M10 150H150" stroke-width="1.5" />
        </g>
        <g stroke="#3a2a4a" opacity=".16" stroke-width="4">
          <path
            v-for="x in [-40, -20, 0, 20, 40]"
            :key="x"
            :d="`M${80 + x * 0.8} 128L${80 + x * 1.5} 160`"
          />
        </g>
        <g stroke="#fff" opacity=".4" stroke-width="1.5">
          <path
            v-for="x in [-50, -30, -10, 10, 30, 50]"
            :key="x"
            :d="`M${80 + x * 0.8} 128L${80 + x * 1.5} 160`"
          />
        </g>
        <path d="M32 124Q80 138 128 124L142 152Q80 162 18 152Z" :fill="`url(#${gloss})`" />
      </g>
      <path
        d="M31 121Q80 135 129 121L129 128Q80 142 31 128Z"
        :fill="color"
        stroke="#fff"
        stroke-width="1.5"
      />
      <circle cx="104" cy="131" r="3" fill="#f8d048" stroke="#fff" stroke-width="1.2" />
    </template>

    <!-- 領結：兩邊蓬起、有摺痕和白點點，中間打結 -->
    <template v-else-if="shape === 'bowtie'">
      <path
        d="M80 118C70 106 56 102 53 109C51 115 51 121 53 127C56 134 70 130 80 118Z"
        :fill="color"
      />
      <path
        d="M80 118C90 106 104 102 107 109C109 115 109 121 107 127C104 134 90 130 80 118Z"
        :fill="color"
      />
      <path
        d="M80 118C70 106 56 102 53 109C51 115 51 121 53 127C56 134 70 130 80 118Z"
        :fill="`url(#${gloss})`"
      />
      <path
        d="M80 118C90 106 104 102 107 109C109 115 109 121 107 127C104 134 90 130 80 118Z"
        :fill="`url(#${gloss})`"
      />
      <g fill="none" stroke="#3a2a4a" stroke-opacity=".22" stroke-width="2" stroke-linecap="round">
        <path d="M66 110Q71 118 66 126" />
        <path d="M94 110Q89 118 94 126" />
      </g>
      <g fill="#fff" opacity=".85">
        <circle cx="59" cy="113" r="2" />
        <circle cx="60" cy="123" r="2" />
        <circle cx="101" cy="113" r="2" />
        <circle cx="100" cy="123" r="2" />
      </g>
      <rect
        x="73"
        y="111"
        width="14"
        height="14"
        rx="5"
        :fill="color"
        stroke="#fff"
        stroke-width="1.8"
      />
      <rect x="73" y="111" width="14" height="14" rx="5" :fill="`url(#${gloss})`" />
    </template>

    <!-- 圍巾：毛線圍巾，兩條白條紋，打結後垂下一條，尾端有流蘇 -->
    <template v-else-if="shape === 'scarf'">
      <path d="M32 112Q80 130 128 112L130 126Q80 146 30 126Z" :fill="color" />
      <path d="M31 117Q80 135 129 117" fill="none" stroke="#fff" stroke-width="2.5" opacity=".75" />
      <path d="M30 122Q80 140 130 122" fill="none" stroke="#fff" stroke-width="2.5" opacity=".75" />
      <path d="M32 112Q80 130 128 112L130 126Q80 146 30 126Z" :fill="`url(#${gloss})`" />
      <g transform="rotate(-8 102 128)">
        <rect x="93" y="126" width="18" height="30" rx="5" :fill="color" />
        <path d="M93 136H111M93 142H111" stroke="#fff" stroke-width="2.5" opacity=".75" />
        <rect x="93" y="126" width="18" height="30" rx="5" :fill="`url(#${gloss})`" />
        <path
          d="M95 156v5M99 156v6M103 156v6M107 156v6M109.5 156v5"
          :stroke="color"
          stroke-width="2"
          stroke-linecap="round"
        />
      </g>
      <ellipse cx="100" cy="128" rx="10" ry="8" :fill="color" />
      <ellipse cx="100" cy="128" rx="10" ry="8" :fill="`url(#${gloss})`" />
    </template>

    <!-- 珍珠項鍊：一圈珍珠，中間掛愛心墜子 -->
    <template v-else-if="shape === 'pearls'">
      <g v-for="(p, i) in PEARLS" :key="i">
        <circle :cx="p.x" :cy="p.y" r="3.8" fill="#fbf6ee" stroke="#e6dccb" stroke-width=".8" />
        <circle :cx="p.x - 1.2" :cy="p.y - 1.3" r="1.3" fill="#fff" />
      </g>
      <path d="M80 127v4" stroke="#f8d048" stroke-width="2" stroke-linecap="round" />
      <path
        d="M80 143l-7.5-7.5a4.4 4.4 0 0 1 7.5-4.8a4.4 4.4 0 0 1 7.5 4.8Z"
        :fill="color"
        stroke="#fff"
        stroke-width="1.6"
        stroke-linejoin="round"
      />
      <circle cx="76.5" cy="134" r="1.5" fill="#fff" opacity=".9" />
    </template>

    <!-- 花環：小花和葉子圍一圈 -->
    <template v-else-if="shape === 'wreath'">
      <path d="M44 111Q80 161 116 111" fill="none" stroke="#7cbf6a" stroke-width="3" />
      <ellipse
        v-for="(l, i) in WREATH_LEAVES"
        :key="`l${i}`"
        :cx="l.x"
        :cy="l.y"
        rx="6"
        ry="3.2"
        fill="#8ccf78"
        :transform="`rotate(${l.a + 30} ${l.x} ${l.y})`"
      />
      <g v-for="(f, i) in WREATH_FLOWERS" :key="`f${i}`">
        <circle
          v-for="k in 5"
          :key="k"
          :cx="f.x + 4.2 * Math.cos((k * 2 * Math.PI) / 5)"
          :cy="f.y + 4.2 * Math.sin((k * 2 * Math.PI) / 5)"
          r="3.6"
          :fill="i % 2 ? '#fff' : color"
        />
        <circle :cx="f.x" :cy="f.y" r="2.6" fill="#f8d048" />
      </g>
    </template>

    <!-- 聖誕斗篷：紅斗篷、白色絨毛滾邊，前面是絨毛領和兩顆毛球 -->
    <template v-else-if="shape === 'santa'">
      <g v-if="on('back')">
        <path
          d="M36 100Q14 134 8 154Q44 164 80 160Q116 164 152 154Q146 134 124 100Z"
          :fill="color"
        />
        <path
          d="M36 100Q14 134 8 154Q44 164 80 160Q116 164 152 154Q146 134 124 100Z"
          :fill="`url(#${gloss})`"
        />
        <g fill="#fff">
          <circle v-for="(c, i) in FUR" :key="i" :cx="c.x" :cy="c.y" r="6.5" />
        </g>
      </g>
      <g v-if="on('front')">
        <path
          d="M36 110Q80 138 124 110"
          fill="none"
          stroke="#e6dff2"
          stroke-width="15"
          stroke-linecap="round"
        />
        <circle v-for="(c, i) in COLLAR" :key="i" :cx="c.x" :cy="c.y" r="7" fill="#fff" />
        <path
          d="M80 124Q74 132 70 138M80 124Q86 132 91 140"
          fill="none"
          :stroke="color"
          stroke-width="3"
          stroke-linecap="round"
        />
        <circle cx="69" cy="141" r="5.5" fill="#fff" stroke="#e6dff2" stroke-width="1.2" />
        <circle cx="92" cy="143" r="5.5" fill="#fff" stroke="#e6dff2" stroke-width="1.2" />
        <circle cx="80" cy="125" r="4.5" fill="#f8d048" stroke="#fff" stroke-width="1.5" />
      </g>
    </template>

    <!-- 雪花毛衣：高領、中間一朵大雪花，上下兩排小點和鋸齒花紋 -->
    <template v-else-if="shape === 'snow'">
      <clipPath :id="clip">
        <path d="M24 100C26 136 52 150 80 150C108 150 134 136 136 100V110H24Z" />
      </clipPath>
      <ellipse cx="30" cy="108" rx="8" ry="7" :fill="color" transform="rotate(24 30 108)" />
      <ellipse cx="130" cy="108" rx="8" ry="7" :fill="color" transform="rotate(-24 130 108)" />
      <g :clip-path="layer === 'all' ? undefined : `url(#${clip})`">
        <path d="M22 110Q80 122 138 110V152H22Z" :fill="color" />
        <path
          d="M22 141L30 146L38 141L46 147L54 142L62 148L70 143L80 149L90 143L98 148L106 142L114 147L122 141L130 146L138 141V153H22Z"
          fill="#fff"
          opacity=".9"
        />
        <g fill="#fff" opacity=".85">
          <circle v-for="x in [34, 44, 54, 106, 116, 126]" :key="x" :cx="x" cy="123" r="1.8" />
          <circle
            v-for="x in [39, 49, 59, 101, 111, 121]"
            :key="`l${x}`"
            :cx="x"
            cy="133"
            r="1.8"
          />
        </g>
        <path d="M22 110Q80 122 138 110V152H22Z" :fill="`url(#${gloss})`" />
      </g>
      <g stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none">
        <g v-for="a in [0, 60, 120, 180, 240, 300]" :key="a" :transform="`rotate(${a} 80 134)`">
          <path d="M80 134V123M76.5 125L80 128.5L83.5 125" />
        </g>
      </g>
      <path
        d="M46 112Q80 126 114 112"
        fill="none"
        stroke="#fff"
        stroke-width="8"
        stroke-linecap="round"
      />
      <path
        d="M46 112Q80 126 114 112"
        fill="none"
        :stroke="color"
        stroke-width="8"
        stroke-dasharray="1.6 3.4"
        opacity=".45"
      />
    </template>

    <!-- 廚師圍裙：白圍裙、彩色滾邊，口袋插著湯匙和打蛋器 -->
    <template v-else-if="shape === 'apron'">
      <path
        d="M56 110Q54 118 52 124M104 110Q106 118 108 124"
        fill="none"
        :stroke="color"
        stroke-width="4"
        stroke-linecap="round"
      />
      <path
        d="M26 126Q40 133 54 134M134 126Q120 133 106 134"
        fill="none"
        :stroke="color"
        stroke-width="5"
      />
      <path
        d="M52 119Q80 127 108 119L111 132Q124 134 128 138Q128 152 118 157Q80 165 42 157Q32 152 32 138Q36 134 49 132Z"
        fill="#fffdf8"
        :stroke="color"
        stroke-width="3"
        stroke-linejoin="round"
      />
      <path
        d="M52 119Q80 127 108 119L111 132Q124 134 128 138Q128 152 118 157Q80 165 42 157Q32 152 32 138Q36 134 49 132Z"
        :fill="`url(#${gloss})`"
        opacity=".6"
      />
      <g stroke-linecap="round" fill="none">
        <path d="M72 144V133" stroke="#c89060" stroke-width="3" />
        <path d="M88 144V135" stroke="#a8a4c0" stroke-width="2.5" />
        <path
          d="M88 136Q82 130 88 124Q94 130 88 136M88 136V125"
          stroke="#a8a4c0"
          stroke-width="1.5"
        />
      </g>
      <ellipse cx="72" cy="130" rx="4" ry="5" fill="#d8a070" />
      <path d="M60 141H100V149Q100 156 92 156H68Q60 156 60 149Z" :fill="color" />
      <path
        d="M63 144H97"
        stroke="#fff"
        stroke-width="1.4"
        stroke-dasharray="2.4 2.6"
        stroke-linecap="round"
      />
      <path d="M80 154l-3.6-3.6a2.2 2.2 0 0 1 3.6-2.4a2.2 2.2 0 0 1 3.6 2.4Z" fill="#fff" />
    </template>

    <!-- 太空裝：白色太空衣，背後氧氣瓶和透明頭盔，胸前控制面板 -->
    <template v-else-if="shape === 'astronaut'">
      <g v-if="on('back')">
        <rect x="6" y="88" width="26" height="54" rx="12" fill="#c8cee0" />
        <rect x="128" y="88" width="26" height="54" rx="12" fill="#c8cee0" />
        <rect x="6" y="104" width="26" height="7" fill="#ff9a5a" />
        <rect x="128" y="104" width="26" height="7" fill="#ff9a5a" />
        <circle cx="80" cy="74" r="70" fill="#cfe8ff" opacity=".5" />
        <circle cx="80" cy="74" r="70" fill="none" stroke="#fff" stroke-width="4" />
      </g>
      <g v-if="on('body')">
        <clipPath :id="clip">
          <path d="M24 100C26 136 52 150 80 150C108 150 134 136 136 100V110H24Z" />
        </clipPath>
        <ellipse cx="28" cy="111" rx="10" ry="10" :fill="color" transform="rotate(24 28 111)" />
        <ellipse cx="132" cy="111" rx="10" ry="10" :fill="color" transform="rotate(-24 132 111)" />
        <g :clip-path="layer === 'all' ? undefined : `url(#${clip})`">
          <path d="M22 110Q80 122 138 110V152H22Z" :fill="color" />
          <path d="M42 112V152M118 112V152" stroke="#ff9a5a" stroke-width="5" />
          <path d="M22 110Q80 122 138 110V152H22Z" :fill="`url(#${gloss})`" />
        </g>
        <path
          d="M36 110Q80 130 124 110"
          fill="none"
          stroke="#aab4d0"
          stroke-width="9"
          stroke-linecap="round"
        />
        <path
          d="M38 108Q80 127 122 108"
          fill="none"
          stroke="#fff"
          stroke-width="2.5"
          stroke-linecap="round"
        />
        <rect x="58" y="127" width="44" height="19" rx="6" fill="#5a6a9a" />
        <circle cx="67" cy="136.5" r="4" fill="#ff6a78" />
        <circle cx="79" cy="136.5" r="4" fill="#ffe066" />
        <rect x="87" y="131" width="11" height="4" rx="2" fill="#8ff0c0" />
        <rect x="87" y="138" width="11" height="4" rx="2" fill="#8fd8ff" />
      </g>
    </template>

    <!-- 小熊背包：熊熊從肩膀後面探出頭，前面是兩條背帶 -->
    <template v-else-if="shape === 'bearpack'">
      <g v-if="on('back')">
        <rect x="12" y="94" width="136" height="54" rx="24" :fill="color" />
        <rect x="12" y="94" width="136" height="54" rx="24" :fill="`url(#${gloss})`" />
        <g transform="rotate(16 142 88)">
          <circle cx="126" cy="70" r="8.5" :fill="color" />
          <circle cx="158" cy="70" r="8.5" :fill="color" />
          <circle cx="126" cy="70" r="4.4" fill="#f4d0a8" />
          <circle cx="158" cy="70" r="4.4" fill="#f4d0a8" />
          <circle cx="142" cy="86" r="21" :fill="color" />
          <circle cx="142" cy="86" r="21" :fill="`url(#${gloss})`" />
          <ellipse cx="145" cy="93" rx="9.5" ry="7" fill="#f8e0c0" />
          <circle cx="137" cy="83" r="2.8" fill="#3a2a4a" />
          <circle cx="152" cy="83" r="2.8" fill="#3a2a4a" />
          <ellipse cx="145" cy="90" rx="3.2" ry="2.3" fill="#3a2a4a" />
          <path
            d="M141 95Q145 98.5 149 95"
            fill="none"
            stroke="#3a2a4a"
            stroke-width="1.6"
            stroke-linecap="round"
          />
        </g>
      </g>
      <g v-if="on('front')">
        <g
          v-for="m in [1, -1]"
          :key="m"
          :transform="m === 1 ? undefined : 'matrix(-1 0 0 1 160 0)'"
        >
          <path
            d="M40 112Q42 128 46 146"
            fill="none"
            :stroke="color"
            stroke-width="9"
            stroke-linecap="round"
          />
          <path
            d="M40 112Q42 128 46 146"
            fill="none"
            stroke="#fff"
            stroke-width="1.3"
            stroke-dasharray="2 2.5"
            opacity=".8"
          />
          <circle cx="43" cy="129" r="4.6" fill="#f8d048" stroke="#fff" stroke-width="1.4" />
        </g>
      </g>
    </template>

    <!-- 彩虹紗裙：一層一層的彩虹色蓬裙，腰帶上有白雲 -->
    <template v-else-if="shape === 'rainbow'">
      <path v-for="(r, i) in RAINBOW" :key="i" :d="r.d" :fill="r.c" />
      <path :d="RAINBOW[0]!.d" :fill="`url(#${gloss})`" />
      <g stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".4" fill="none">
        <path d="M46 133L32 154" />
        <path d="M63 136L56 158" />
        <path d="M80 137V159" />
        <path d="M97 136L104 158" />
        <path d="M114 133L128 154" />
      </g>
      <path d="M30 122Q80 136 130 122L130 129Q80 143 30 129Z" fill="#fff" opacity=".95" />
      <g fill="#fff" stroke="#e4dcf4" stroke-width="1">
        <path d="M70 140a5.5 5.5 0 0 1 1-10.8a7.5 7.5 0 0 1 14-1.5a6 6 0 0 1 5.5 12.3Z" />
      </g>
      <circle cx="77" cy="134.5" r="1.2" fill="#3a2a4a" />
      <circle cx="84" cy="134.5" r="1.2" fill="#3a2a4a" />
    </template>

    <!-- 星星睡衣：淡藍色，滿滿的黃星星，白領子和鈕扣 -->
    <template v-else-if="shape === 'pajama'">
      <clipPath :id="clip">
        <path d="M24 100C26 136 52 150 80 150C108 150 134 136 136 100V112H24Z" />
      </clipPath>
      <ellipse cx="30" cy="108" rx="8" ry="7" :fill="color" transform="rotate(24 30 108)" />
      <ellipse cx="130" cy="108" rx="8" ry="7" :fill="color" transform="rotate(-24 130 108)" />
      <g :clip-path="layer === 'all' ? undefined : `url(#${clip})`">
        <path d="M22 112Q80 124 138 112V152H22Z" :fill="color" />
        <polygon
          v-for="(s, i) in PJ_STARS"
          :key="i"
          :points="star(s[0], s[1], s[2])"
          fill="#f8e06a"
          stroke="#f8e06a"
          stroke-width="1"
          stroke-linejoin="round"
        />
        <path d="M80 120V152" stroke="#fff" stroke-width="2.4" />
        <path d="M22 112Q80 124 138 112V152H22Z" :fill="`url(#${gloss})`" />
      </g>
      <g fill="#fff">
        <path d="M80 122Q62 120 48 114Q50 126 66 131Z" />
        <path d="M80 122Q98 120 112 114Q110 126 94 131Z" />
        <circle cx="80" cy="133" r="2.6" stroke="#88a8d8" stroke-width="1" />
        <circle cx="80" cy="143" r="2.6" stroke="#88a8d8" stroke-width="1" />
      </g>
    </template>

    <!-- 足球衣：綠色 7 號，白領口和白邊 -->
    <template v-else-if="shape === 'jersey'">
      <clipPath :id="clip">
        <path d="M24 100C26 136 52 150 80 150C108 150 134 136 136 100V112H24Z" />
      </clipPath>
      <ellipse cx="30" cy="108" rx="8" ry="7" :fill="color" transform="rotate(24 30 108)" />
      <ellipse cx="130" cy="108" rx="8" ry="7" :fill="color" transform="rotate(-24 130 108)" />
      <g :clip-path="layer === 'all' ? undefined : `url(#${clip})`">
        <path d="M22 112Q80 124 138 112V152H22Z" :fill="color" />
        <path d="M42 114V152M118 114V152" stroke="#fff" stroke-width="5" />
        <path d="M22 112Q80 124 138 112V152H22Z" :fill="`url(#${gloss})`" />
      </g>
      <path
        d="M50 115Q80 127 110 115"
        fill="none"
        stroke="#fff"
        stroke-width="4.5"
        stroke-linecap="round"
      />
      <path
        d="M71 129H89L79 147"
        fill="none"
        stroke="#fff"
        stroke-width="5.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </template>

    <!-- 西瓜裙：紅色果肉、黑籽、白邊綠皮 -->
    <template v-else-if="shape === 'melon'">
      <path d="M30 123Q80 137 130 123L149 148Q80 174 11 148Z" fill="#4e9e50" />
      <path d="M30 123Q80 137 130 123L145 144Q80 169 15 144Z" fill="#e8f8d0" />
      <path d="M30 123Q80 137 130 123L142 140Q80 164 18 140Z" :fill="color" />
      <ellipse
        v-for="(s, i) in MELON_SEEDS"
        :key="i"
        :cx="s[0]"
        :cy="s[1]"
        rx="1.6"
        ry="2.8"
        fill="#4a2a3a"
      />
      <path d="M30 123Q80 137 130 123L149 148Q80 174 11 148Z" :fill="`url(#${gloss})`" />
      <path d="M30 120Q80 134 130 120L130 127Q80 141 30 127Z" fill="#6cbc5c" />
      <path d="M80 133C70 124 62 127 66 134C70 138 76 136 80 133Z" fill="#8cd47a" />
      <path d="M80 133C90 124 98 127 94 134C90 138 84 136 80 133Z" fill="#8cd47a" />
    </template>

    <!-- 魔法斗篷：紫色，兩邊有金星星，金色領口和星星扣 -->
    <template v-else-if="shape === 'wizard'">
      <g v-if="on('back')">
        <path
          d="M38 102Q16 134 10 154Q24 164 38 157Q52 167 66 159Q80 168 94 159Q108 167 122 157Q136 164 150 154Q144 134 122 102Z"
          :fill="color"
        />
        <path
          d="M38 102Q16 134 10 154Q24 164 38 157Q52 167 66 159Q80 168 94 159Q108 167 122 157Q136 164 150 154Q144 134 122 102Z"
          :fill="`url(#${gloss})`"
        />
        <polygon
          v-for="(s, i) in CAPE_STARS"
          :key="i"
          :points="star(s[0], s[1], s[2])"
          fill="#f8e06a"
        />
      </g>
      <g v-if="on('front')">
        <path
          d="M40 107Q80 134 120 107"
          fill="none"
          stroke="#f8c830"
          stroke-width="7"
          stroke-linecap="round"
        />
        <path
          d="M42 105Q80 131 118 105"
          fill="none"
          stroke="#fff3b8"
          stroke-width="1.8"
          stroke-linecap="round"
        />
        <circle cx="80" cy="122" r="8.5" :fill="color" stroke="#f8e06a" stroke-width="2" />
        <polygon :points="star(80, 122, 5.6)" fill="#f8e06a" />
      </g>
    </template>

    <!-- 蜜蜂翅膀：兩對圓圓的透明翅膀，背後一個條紋蜜蜂肚子，前面條紋背帶 -->
    <template v-else-if="shape === 'bee'">
      <g v-if="on('back')">
        <g
          v-for="m in [1, -1]"
          :key="m"
          :transform="m === 1 ? undefined : 'matrix(-1 0 0 1 160 0)'"
        >
          <g :fill="color" fill-opacity=".8" stroke="#fff" stroke-width="2.4">
            <ellipse cx="22" cy="76" rx="35" ry="22" transform="rotate(32 22 76)" />
            <ellipse cx="24" cy="116" rx="26" ry="16" transform="rotate(-18 24 116)" />
          </g>
          <g fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".9">
            <path d="M46 92Q28 76 4 62" />
            <path d="M34 82Q24 82 10 78" />
            <path d="M44 110Q28 114 8 122" />
          </g>
        </g>
        <path d="M80 150L74 138H86Z" fill="#4a3a4a" />
        <ellipse cx="80" cy="108" rx="24" ry="34" fill="#f8d048" />
        <path
          d="M59 92Q80 99 101 92M56 108Q80 116 104 108M60 124Q80 131 100 124"
          fill="none"
          stroke="#4a3a4a"
          stroke-width="7"
        />
        <ellipse cx="80" cy="108" rx="24" ry="34" :fill="`url(#${gloss})`" />
      </g>
      <g v-if="layer === 'front'">
        <g
          v-for="m in [1, -1]"
          :key="m"
          :transform="m === 1 ? undefined : 'matrix(-1 0 0 1 160 0)'"
        >
          <path
            d="M40 112Q42 128 46 144"
            fill="none"
            stroke="#f8d048"
            stroke-width="8"
            stroke-linecap="round"
          />
          <path
            d="M40 112Q42 128 46 144"
            fill="none"
            stroke="#4a3a4a"
            stroke-width="8"
            stroke-dasharray="4.5 5.5"
            stroke-dashoffset="-4"
          />
        </g>
      </g>
    </template>

    <!-- 金牌：藍白緞帶掛著一面星星金牌 -->
    <template v-else-if="shape === 'medal'">
      <path
        d="M46 110L80 134L114 110"
        fill="none"
        :stroke="color"
        stroke-width="9"
        stroke-linejoin="round"
        stroke-linecap="round"
      />
      <path
        d="M46 110L80 134L114 110"
        fill="none"
        stroke="#fff"
        stroke-width="2.4"
        stroke-linejoin="round"
        stroke-linecap="round"
      />
      <circle cx="80" cy="142" r="13" fill="#e8a820" />
      <circle cx="80" cy="142" r="11" fill="#f8d048" />
      <circle cx="80" cy="142" r="13" :fill="`url(#${gloss})`" />
      <polygon
        :points="star(80, 142.5, 7)"
        fill="#fff6c8"
        stroke="#fff6c8"
        stroke-width="1"
        stroke-linejoin="round"
      />
    </template>

    <!-- 海盜背心：條紋衣、深色背心、金釦子 -->
    <template v-else-if="shape === 'pirate'">
      <ellipse cx="30" cy="108" rx="8" ry="7" fill="#fbfaff" transform="rotate(24 30 108)" />
      <ellipse cx="130" cy="108" rx="8" ry="7" fill="#fbfaff" transform="rotate(-24 130 108)" />
      <clipPath :id="clip">
        <path d="M24 100C26 136 52 150 80 150C108 150 134 136 136 100V112H24Z" />
      </clipPath>
      <clipPath :id="clip2"><path d="M22 112Q80 124 138 112V152H22Z" /></clipPath>
      <g :clip-path="layer === 'all' ? undefined : `url(#${clip})`">
        <g :clip-path="`url(#${clip2})`">
          <rect x="22" y="108" width="116" height="46" fill="#fbfaff" />
          <path
            v-for="y in [122, 131, 140, 149]"
            :key="y"
            :d="`M22 ${y - 6}Q80 ${y + 6} 138 ${y - 6}`"
            fill="none"
            :stroke="color"
            stroke-width="4.5"
          />
          <path
            d="M20 106L58 116Q66 136 60 154H20ZM140 106L102 116Q94 136 100 154H140Z"
            fill="#4a4458"
          />
          <path
            d="M58 116Q66 136 60 154M102 116Q94 136 100 154"
            fill="none"
            stroke="#f8d048"
            stroke-width="2.6"
          />
          <path d="M22 112Q80 124 138 112V152H22Z" :fill="`url(#${gloss})`" />
        </g>
      </g>
      <circle
        v-for="p in [
          [54, 128],
          [54, 140],
          [106, 128],
          [106, 140],
        ]"
        :key="p.join()"
        :cx="p[0]"
        :cy="p[1]"
        r="2.4"
        fill="#f8d048"
      />
    </template>

    <!-- 消防衣：黃色反光條、拉鍊 -->
    <template v-else-if="shape === 'firesuit'">
      <ellipse cx="30" cy="108" rx="8" ry="7" :fill="color" transform="rotate(24 30 108)" />
      <ellipse cx="130" cy="108" rx="8" ry="7" :fill="color" transform="rotate(-24 130 108)" />
      <clipPath :id="clip">
        <path d="M24 100C26 136 52 150 80 150C108 150 134 136 136 100V112H24Z" />
      </clipPath>
      <clipPath :id="clip2"><path d="M22 112Q80 124 138 112V152H22Z" /></clipPath>
      <g :clip-path="layer === 'all' ? undefined : `url(#${clip})`">
        <g :clip-path="`url(#${clip2})`">
          <rect x="22" y="108" width="116" height="46" :fill="color" />
          <path d="M22 128Q80 142 138 128" fill="none" stroke="#f8e27a" stroke-width="9" />
          <path d="M22 128Q80 142 138 128" fill="none" stroke="#f4f6fb" stroke-width="3" />
          <path d="M44 112V130M116 112V130" stroke="#f8e27a" stroke-width="6" />
          <path d="M80 118V152" stroke="#8c2219" stroke-width="2.4" />
          <path d="M22 112Q80 124 138 112V152H22Z" :fill="`url(#${gloss})`" />
        </g>
      </g>
      <path
        d="M48 114Q80 128 112 114"
        fill="none"
        stroke="#a82c22"
        stroke-width="6"
        stroke-linecap="round"
      />
      <rect x="77" y="122" width="6" height="8" rx="2" fill="#f8d048" />
    </template>

    <!-- 吊帶褲：胸前口袋、兩條吊帶 -->
    <template v-else-if="shape === 'overalls'">
      <g v-for="m in [1, -1]" :key="m" :transform="m === 1 ? undefined : 'matrix(-1 0 0 1 160 0)'">
        <path
          d="M44 109Q50 117 58 123"
          fill="none"
          :stroke="color"
          stroke-width="8"
          stroke-linecap="round"
        />
      </g>
      <path d="M54 116Q80 122 106 116L110 136H50Z" :fill="color" stroke-linejoin="round" />
      <path
        d="M30 124Q80 138 130 124L138 152Q112 157 86 153L80 143L74 153Q48 157 22 152Z"
        :fill="color"
      />
      <path d="M54 118L51 135H109L106 118Q80 124 54 118Z" fill="#fff" opacity=".12" />
      <path d="M68 126H92V133Q92 139 86 139H74Q68 139 68 133Z" fill="#fff" opacity=".28" />
      <g
        fill="none"
        stroke="#fff"
        stroke-width="1.2"
        stroke-dasharray="2 2.5"
        stroke-linecap="round"
        opacity=".85"
      >
        <path d="M56 120Q80 126 104 120" />
        <path d="M68 128.500H92" />
        <path d="M24 148Q48 153 73 149M87 149Q112 153 136 148" />
      </g>
      <path
        d="M30 124Q80 138 130 124L138 152Q112 157 86 153L80 143L74 153Q48 157 22 152Z"
        :fill="`url(#${gloss})`"
      />
      <circle
        v-for="x in [59, 101]"
        :key="x"
        :cx="x"
        cy="122"
        r="3.4"
        fill="#f8d048"
        stroke="#fff"
        stroke-width="1.2"
      />
    </template>

    <!-- 美人魚裙：鱗片、貝殼腰帶、尾鰭 -->
    <template v-else-if="shape === 'mermaid'">
      <g v-for="m in [1, -1]" :key="m" :transform="m === 1 ? undefined : 'matrix(-1 0 0 1 160 0)'">
        <path d="M70 154Q40 148 14 158Q8 162 16 165Q44 172 78 162Z" :fill="color" />
        <path
          d="M66 157Q42 154 22 160M66 160Q44 161 30 164"
          fill="none"
          stroke="#fff"
          stroke-width="1.6"
          stroke-linecap="round"
          opacity=".6"
        />
      </g>
      <path d="M30 123Q80 137 130 123Q134 142 112 153Q80 163 48 153Q26 142 30 123Z" :fill="color" />
      <clipPath :id="clip"
        ><path d="M30 123Q80 137 130 123Q134 142 112 153Q80 163 48 153Q26 142 30 123Z"
      /></clipPath>
      <path
        :d="SCALES"
        fill="none"
        stroke="#c4f4ec"
        stroke-width="2"
        stroke-linecap="round"
        :clip-path="`url(#${clip})`"
      />
      <path
        d="M30 123Q80 137 130 123Q134 142 112 153Q80 163 48 153Q26 142 30 123Z"
        :fill="`url(#${gloss})`"
      />
      <path d="M30 120Q80 134 130 120L130 127Q80 141 30 127Z" fill="#b79ae8" />
      <path
        d="M80 138L68 130Q68 119 80 119Q92 119 92 130Z"
        fill="#ffd0e0"
        stroke="#fff"
        stroke-width="1.6"
        stroke-linejoin="round"
      />
      <path
        d="M80 136V122M78 135L73 124M82 135L87 124"
        stroke="#f08ab0"
        stroke-width="1.4"
        stroke-linecap="round"
      />
    </template>

    <!-- 冰淇淋裙：甜筒腰身、融化的草莓冰淇淋 -->
    <template v-else-if="shape === 'icecream'">
      <path
        d="M30 124Q80 138 130 124L148 146Q149 158 137 156Q129 155 126 151Q123 163 111 162Q100 161 97 155Q93 166 80 166Q67 166 63 155Q60 161 49 162Q37 163 34 151Q31 155 23 156Q11 158 12 146Z"
        :fill="color"
      />
      <path
        d="M30 124Q80 138 130 124L148 146Q149 158 137 156Q129 155 126 151Q123 163 111 162Q100 161 97 155Q93 166 80 166Q67 166 63 155Q60 161 49 162Q37 163 34 151Q31 155 23 156Q11 158 12 146Z"
        :fill="`url(#${gloss})`"
      />
      <rect
        v-for="(p, i) in SPRINKLES"
        :key="i"
        :x="p[0] - 4.5"
        :y="p[1] - 1.7"
        width="9"
        height="3.4"
        rx="1.700"
        :fill="p[3]"
        :transform="`rotate(${p[2]} ${p[0]} ${p[1]})`"
      />
      <clipPath :id="clip"><path d="M31 119Q80 133 129 119L133 130Q80 145 27 130Z" /></clipPath>
      <g :clip-path="`url(#${clip})`">
        <rect x="24" y="116" width="112" height="30" fill="#e0ac64" />
        <path
          v-for="x in 13"
          :key="x"
          :d="`M${x * 11 - 4} 114l16 32M${x * 11 + 8} 114l-16 32`"
          stroke="#b5803c"
          stroke-width="1.8"
        />
      </g>
      <circle cx="80" cy="132" r="6.5" fill="#e0455e" stroke="#fff" stroke-width="1.4" />
      <circle cx="78" cy="130" r="1.8" fill="#fff" opacity=".8" />
    </template>

    <!-- 火箭背包：左右兩支火箭噴火，前面有背帶 -->
    <template v-else-if="shape === 'rocket'">
      <g v-for="m in [1, -1]" :key="m" :transform="m === 1 ? undefined : 'matrix(-1 0 0 1 160 0)'">
        <g v-if="on('back')">
          <path d="M0 122Q-3 138 10 154Q23 138 20 122Z" fill="#f8a83c" />
          <path d="M5 122Q4 132 10 143Q16 132 15 122Z" fill="#fff0a0" />
          <path d="M-4 104L-13 126L0 120ZM24 104L33 126L20 120Z" fill="#de4a3c" />
          <rect x="-5" y="60" width="30" height="64" rx="7" :fill="color" />
          <path d="M-5 66Q-4 44 10 34Q24 44 25 66Z" fill="#de4a3c" />
          <rect x="-5" y="60" width="30" height="64" rx="7" :fill="`url(#${gloss})`" />
          <rect x="-5" y="108" width="30" height="6" fill="#f8d048" />
          <circle cx="7" cy="82" r="6.5" fill="#cfeaff" stroke="#fff" stroke-width="2.4" />
        </g>
        <path
          v-if="on('front')"
          d="M40 112Q42 128 46 146"
          fill="none"
          stroke="#5a6a9a"
          stroke-width="7"
          stroke-linecap="round"
        />
        <rect
          v-if="on('front')"
          x="37"
          y="126"
          width="11"
          height="7"
          rx="2"
          fill="#f8d048"
          stroke="#fff"
          stroke-width="1.2"
        />
      </g>
    </template>

    <!-- 恐龍背刺：身體兩邊露出一排刺，前面有背帶 -->
    <template v-else-if="shape === 'dinospikes'">
      <g v-for="m in [1, -1]" :key="m" :transform="m === 1 ? undefined : 'matrix(-1 0 0 1 160 0)'">
        <g v-if="on('back')" stroke-linejoin="round" stroke-width="7">
          <path
            v-for="(d, i) in SPIKES"
            :key="i"
            :d="d"
            :fill="i % 2 ? '#f8d048' : color"
            :stroke="i % 2 ? '#f8d048' : color"
          />
        </g>
        <path
          v-if="on('front')"
          d="M40 112Q42 128 46 146"
          fill="none"
          :stroke="color"
          stroke-width="7"
          stroke-linecap="round"
        />
        <circle
          v-if="on('front')"
          cx="42.500"
          cy="129"
          r="4"
          fill="#f8d048"
          stroke="#fff"
          stroke-width="1.2"
        />
      </g>
    </template>

    <!-- 點點領巾：三角巾 -->
    <template v-else-if="shape === 'bandana'">
      <path
        d="M44 112Q80 128 116 112L84 146Q80 150 76 146Z"
        :fill="color"
        stroke-linejoin="round"
      />
      <path d="M44 112Q80 128 116 112L84 146Q80 150 76 146Z" :fill="`url(#${gloss})`" />
      <path
        d="M43 110Q80 127 117 110"
        fill="none"
        :stroke="color"
        stroke-width="8"
        stroke-linecap="round"
      />
      <circle
        v-for="p in [
          [60, 122],
          [73, 126],
          [87, 126],
          [100, 122],
          [68, 134],
          [80, 136],
          [92, 134],
          [80, 144],
        ]"
        :key="p.join()"
        :cx="p[0]"
        :cy="p[1]"
        r="2.3"
        fill="#fff"
      />
    </template>
  </g>
</template>
