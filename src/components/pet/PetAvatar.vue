<script setup lang="ts">
import { computed, useId } from 'vue'
import type { HatItem, OutfitItem, OutfitSlot, PetKind } from '@/types/pet'
import PetOutfit from './PetOutfit.vue'
import HatArt from './HatArt.vue'

// 寵物（原創手寫 SVG）：跟啵啵同一系列的圓麻糬身形，耳朵依種類不同；
// 用亮面＋暗面兩層漸層做出立體感。可以戴帽子、穿衣服
const props = withDefaults(
  defineProps<{
    pet: PetKind
    hat?: HatItem
    /** 穿著的衣服，可以好幾件（每個位置一件） */
    outfits?: readonly OutfitItem[]
    /** hop：跳一下；idle：慢慢呼吸；sleep：閉眼睡覺；happy：瞇眼開心；roll：打滾 */
    mood?: 'idle' | 'hop' | 'sleep' | 'happy' | 'roll'
  }>(),
  { hat: undefined, outfits: () => [], mood: 'idle' },
)

/** 由裡到外：條紋衣在蓬蓬裙下面 */
const SLOT_ORDER: Record<OutfitSlot, number> = { back: 0, top: 1, skirt: 2, neck: 3 }
const worn = computed(() =>
  [...props.outfits].sort((a, b) => SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot]),
)

const uid = useId()
const shine = `pet-shine-${uid}`
const shade = `pet-shade-${uid}`
/** 身體輪廓（頭身一體） */
const BODY =
  'M80 36C38 36 22 68 24 100C26 136 52 150 80 150C108 150 134 136 136 100C138 68 122 36 80 36Z'
</script>

<template>
  <svg class="pet" :class="mood" viewBox="0 0 160 170" aria-hidden="true">
    <defs>
      <radialGradient :id="shine" cx="38%" cy="28%" r="62%">
        <stop offset="0" stop-color="#fff" stop-opacity=".6" />
        <stop offset=".45" stop-color="#fff" stop-opacity=".12" />
        <stop offset="1" stop-color="#fff" stop-opacity="0" />
      </radialGradient>
      <linearGradient :id="shade" x1="0" y1="0" x2="0" y2="1">
        <stop offset=".55" stop-color="#5a3a6a" stop-opacity="0" />
        <stop offset="1" stop-color="#5a3a6a" stop-opacity=".22" />
      </linearGradient>
    </defs>

    <!-- 地上的影子 -->
    <ellipse cx="80" cy="160" rx="46" ry="7" fill="#2b1b5e" opacity=".14" />

    <!-- 尾巴 -->
    <g v-if="pet.ears === 'cat'">
      <path
        d="M122 132Q152 128 144 96"
        fill="none"
        :stroke="pet.body"
        stroke-width="12"
        stroke-linecap="round"
      />
      <path
        d="M122 132Q152 128 144 96"
        fill="none"
        :stroke="`url(#${shade})`"
        stroke-width="12"
        stroke-linecap="round"
      />
    </g>
    <g v-else-if="pet.ears === 'bunny'">
      <circle cx="128" cy="134" r="13" :fill="pet.belly" />
      <circle cx="128" cy="134" r="13" :fill="`url(#${shine})`" />
    </g>
    <g v-else>
      <path d="M118 140Q156 146 152 110Q144 132 116 124Z" :fill="pet.body" />
      <path d="M118 140Q156 146 152 110Q144 132 116 124Z" :fill="`url(#${shade})`" />
    </g>

    <PetOutfit v-for="o in worn" :key="o.id" :shape="o.shape" :color="o.color" layer="back" />

    <!-- 耳朵／頭頂 -->
    <g v-if="pet.ears === 'cat'" stroke-linejoin="round">
      <path d="M34 66L40 20L76 42Z" :fill="pet.body" :stroke="pet.body" stroke-width="10" />
      <path d="M126 66L120 20L84 42Z" :fill="pet.body" :stroke="pet.body" stroke-width="10" />
      <path d="M44 52L47 32L64 42Z" :fill="pet.cheek" stroke-width="0" />
      <path d="M116 52L113 32L96 42Z" :fill="pet.cheek" stroke-width="0" />
    </g>
    <g v-else-if="pet.ears === 'bunny'">
      <g transform="rotate(-12 58 46)">
        <ellipse cx="58" cy="10" rx="14" ry="36" :fill="pet.body" />
        <ellipse cx="58" cy="12" rx="7" ry="26" :fill="pet.cheek" />
        <ellipse cx="58" cy="10" rx="14" ry="36" :fill="`url(#${shine})`" />
      </g>
      <g transform="rotate(12 102 46)">
        <ellipse cx="102" cy="10" rx="14" ry="36" :fill="pet.body" />
        <ellipse cx="102" cy="12" rx="7" ry="26" :fill="pet.cheek" />
        <ellipse cx="102" cy="10" rx="14" ry="36" :fill="`url(#${shine})`" />
      </g>
    </g>
    <g v-else fill="#ffb02e" stroke="#ffb02e" stroke-width="7" stroke-linejoin="round">
      <path d="M58 42L66 22L76 38Z" />
      <path d="M78 36L88 14L98 36Z" />
      <path d="M100 40L112 24L116 46Z" />
    </g>

    <!-- 小手、腳 -->
    <ellipse cx="26" cy="114" rx="9" ry="14" :fill="pet.body" transform="rotate(24 26 114)" />
    <ellipse cx="134" cy="114" rx="9" ry="14" :fill="pet.body" transform="rotate(-24 134 114)" />
    <ellipse cx="58" cy="150" rx="15" ry="8" :fill="pet.body" />
    <ellipse cx="102" cy="150" rx="15" ry="8" :fill="pet.body" />
    <ellipse cx="58" cy="150" rx="15" ry="8" :fill="`url(#${shade})`" />
    <ellipse cx="102" cy="150" rx="15" ry="8" :fill="`url(#${shade})`" />

    <!-- 身體（頭身一體）＋肚子＋光影 -->
    <path :d="BODY" :fill="pet.body" />
    <ellipse cx="80" cy="124" rx="32" ry="22" :fill="pet.belly" />
    <PetOutfit v-for="o in worn" :key="o.id" :shape="o.shape" :color="o.color" layer="body" />
    <path :d="BODY" :fill="`url(#${shade})`" />
    <path :d="BODY" :fill="`url(#${shine})`" />

    <!-- 臉 -->
    <g v-if="mood === 'sleep'" class="eyes-shut">
      <path d="M48 86Q58 94 68 86" />
      <path d="M92 86Q102 94 112 86" />
    </g>
    <g v-else-if="mood === 'happy' || mood === 'roll'" class="eyes-shut">
      <path d="M48 90Q58 77 68 90" />
      <path d="M92 90Q102 77 112 90" />
    </g>
    <g v-else class="eyes">
      <ellipse cx="58" cy="84" rx="11" ry="13" fill="#fff" />
      <ellipse cx="102" cy="84" rx="11" ry="13" fill="#fff" />
      <circle cx="60" cy="87" r="7.5" fill="#3a2a4a" />
      <circle cx="100" cy="87" r="7.5" fill="#3a2a4a" />
      <circle cx="63" cy="83" r="2.8" fill="#fff" />
      <circle cx="103" cy="83" r="2.8" fill="#fff" />
      <circle cx="58" cy="91" r="1.3" fill="#fff" opacity=".8" />
      <circle cx="98" cy="91" r="1.3" fill="#fff" opacity=".8" />
    </g>
    <ellipse cx="40" cy="104" rx="10" ry="6" :fill="pet.cheek" opacity=".8" />
    <ellipse cx="120" cy="104" rx="10" ry="6" :fill="pet.cheek" opacity=".8" />
    <path
      v-if="pet.ears === 'cat'"
      d="M72 100Q76 106 80 100Q84 106 88 100"
      fill="none"
      stroke="#3a2a4a"
      stroke-width="3.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path
      v-else
      d="M72 100Q80 109 88 100"
      fill="none"
      stroke="#3a2a4a"
      stroke-width="3.5"
      stroke-linecap="round"
    />
    <ellipse v-if="pet.ears === 'bunny'" cx="80" cy="97" rx="3.5" ry="2.5" fill="#f08aa8" />

    <PetOutfit v-for="o in worn" :key="o.id" :shape="o.shape" :color="o.color" layer="front" />

    <HatArt v-if="hat?.art" :art="hat.art" />
    <text v-else-if="hat" x="80" y="48" text-anchor="middle" font-size="44" class="hat">
      {{ hat.icon }}
    </text>
  </svg>
</template>

<style scoped>
.pet {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
  transform-origin: 50% 100%;
}
.pet.idle {
  animation: breathe 2.6s ease-in-out infinite;
}
.pet.hop {
  animation: hop 0.6s var(--ease-pop);
}
.eyes-shut {
  fill: none;
  stroke: #3a2a4a;
  stroke-width: 4.5;
  stroke-linecap: round;
}
.pet.sleep {
  animation: breathe 3.8s ease-in-out infinite;
}
.pet.happy {
  animation: bob 0.8s ease-in-out infinite alternate;
}
.pet.roll {
  animation: roll 1.6s ease-in-out infinite;
}
@keyframes bob {
  from {
    transform: translateY(0) scale(1.03, 0.97);
  }
  to {
    transform: translateY(-5px) scale(0.98, 1.02);
  }
}
@keyframes roll {
  0%,
  100% {
    transform: rotate(0deg);
  }
  25% {
    transform: rotate(-28deg) translateX(-6px);
  }
  75% {
    transform: rotate(28deg) translateX(6px);
  }
}
.eyes {
  animation: blink 4.4s infinite;
  transform-box: fill-box;
  transform-origin: center;
}
@keyframes blink {
  0%,
  94%,
  100% {
    transform: scaleY(1);
  }
  97% {
    transform: scaleY(0.1);
  }
}
@keyframes breathe {
  0%,
  100% {
    transform: scale(1, 1);
  }
  50% {
    transform: scale(1.02, 0.98);
  }
}
@keyframes hop {
  0% {
    transform: translateY(0) scale(1.06, 0.92);
  }
  40% {
    transform: translateY(-26px) scale(0.96, 1.05);
  }
  100% {
    transform: translateY(0) scale(1);
  }
}
</style>
