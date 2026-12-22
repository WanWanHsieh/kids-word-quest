<script setup lang="ts">
import { useId } from 'vue'
import type { OutfitShape } from '@/types/pet'

// 寵物的衣服（手寫 SVG，座標對齊 PetAvatar 的 160×170 畫布）。
// layer：披風畫在身體後面（back）、衣服裙子畫在身體上（body）、
// 領結圍巾畫在臉下面最前面（front）。商店小圖用 all，整件畫出來
const props = defineProps<{ shape: OutfitShape; color: string; layer: OutfitLayer | 'all' }>()
const uid = useId()
const clip = `outfit-clip-${uid}`
const gloss = `outfit-gloss-${uid}`
const LAYER: Record<OutfitShape, OutfitLayer> = {
  cape: 'back',
  shirt: 'body',
  tutu: 'body',
  bowtie: 'front',
  scarf: 'front',
}
</script>

<script lang="ts">
export type OutfitLayer = 'back' | 'body' | 'front'
</script>

<template>
  <g v-if="layer === 'all' || LAYER[props.shape] === layer">
    <defs>
      <linearGradient :id="gloss" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".45" />
        <stop offset=".5" stop-color="#fff" stop-opacity="0" />
        <stop offset="1" stop-color="#3a2a4a" stop-opacity=".18" />
      </linearGradient>
    </defs>

    <!-- 披風：從脖子兩邊往下張開 -->
    <template v-if="shape === 'cape'">
      <path d="M40 106Q22 140 20 154L140 154Q138 140 120 106Z" :fill="color" />
      <path d="M40 106Q22 140 20 154L140 154Q138 140 120 106Z" :fill="`url(#${gloss})`" />
    </template>

    <template v-else-if="shape === 'bowtie'">
      <path
        d="M80 118L60 106Q54 118 60 130Z"
        :fill="color"
        stroke="#fff"
        stroke-width="1.5"
        stroke-linejoin="round"
      />
      <path
        d="M80 118L100 106Q106 118 100 130Z"
        :fill="color"
        stroke="#fff"
        stroke-width="1.5"
        stroke-linejoin="round"
      />
      <path d="M80 118L60 106Q54 118 60 130Z" :fill="`url(#${gloss})`" />
      <path d="M80 118L100 106Q106 118 100 130Z" :fill="`url(#${gloss})`" />
      <circle cx="80" cy="118" r="7" :fill="color" stroke="#fff" stroke-width="2" />
    </template>

    <template v-else-if="shape === 'scarf'">
      <path d="M34 112Q80 128 126 112L128 124Q80 142 32 124Z" :fill="color" />
      <rect
        x="92"
        y="122"
        width="16"
        height="30"
        rx="8"
        :fill="color"
        transform="rotate(-10 100 122)"
      />
      <path d="M34 112Q80 128 126 112L128 124Q80 142 32 124Z" :fill="`url(#${gloss})`" />
      <path
        d="M40 120Q80 134 120 120"
        fill="none"
        stroke="#fff"
        stroke-width="2.5"
        stroke-dasharray="3 6"
        stroke-linecap="round"
        opacity=".8"
      />
    </template>

    <!-- 條紋衣：照身體下半部剪 -->
    <template v-else-if="shape === 'shirt'">
      <clipPath :id="clip">
        <path
          d="M24 100C26 136 52 150 80 150C108 150 134 136 136 100C136 104 136 108 136 112H24Z"
        />
      </clipPath>
      <g :clip-path="layer === 'all' ? undefined : `url(#${clip})`">
        <path d="M22 112Q80 124 138 112V152H22Z" :fill="color" />
        <path d="M22 126Q80 136 138 126V132Q80 142 22 132Z" fill="#fff" opacity=".85" />
        <path d="M22 140Q80 150 138 140V146Q80 156 22 146Z" fill="#fff" opacity=".85" />
        <path d="M22 112Q80 124 138 112V152H22Z" :fill="`url(#${gloss})`" />
      </g>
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
  </g>
</template>
