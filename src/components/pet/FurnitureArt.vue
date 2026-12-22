<script setup lang="ts">
import { computed, useId } from 'vue'
import type { FurnitureArtId } from '@/types/pet'

// 家具（原創手寫 SVG）：跟寵物同一套畫法——圓角、沒有輪廓線，
// 用亮面（shine）＋暗面（shade）兩層漸層做立體感。viewBox 的寬高比要跟清單檔的 w:h 一樣
const props = defineProps<{ art: FurnitureArtId }>()

const uid = useId()
const shine = `f-shine-${uid}`
const shade = `f-shade-${uid}`
const S = `url(#${shine})`
const D = `url(#${shade})`

const VIEW: Record<FurnitureArtId, string> = {
  plant: '0 0 70 110',
  bear: '0 0 90 96',
  clock: '0 0 80 100',
  picture: '0 0 130 100',
  window: '0 0 110 120',
  sofa: '0 0 200 100',
  bed: '0 0 210 100',
  rug: '0 0 220 60',
  table: '0 0 120 90',
  bookshelf: '0 0 100 170',
  bunting: '0 0 200 56',
  lamp: '0 0 60 180',
}
const view = computed(() => VIEW[props.art])
</script>

<template>
  <svg class="furn-art" :viewBox="view" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <defs>
      <radialGradient :id="shine" cx="32%" cy="22%" r="75%">
        <stop offset="0" stop-color="#fff" stop-opacity=".55" />
        <stop offset=".5" stop-color="#fff" stop-opacity=".08" />
        <stop offset="1" stop-color="#fff" stop-opacity="0" />
      </radialGradient>
      <linearGradient :id="shade" x1="0" y1="0" x2="0" y2="1">
        <stop offset=".45" stop-color="#4a3060" stop-opacity="0" />
        <stop offset="1" stop-color="#4a3060" stop-opacity=".22" />
      </linearGradient>
    </defs>

    <!-- 盆栽 -->
    <g v-if="art === 'plant'">
      <ellipse cx="35" cy="106" rx="24" ry="4" fill="#2b1b5e" opacity=".14" />
      <path d="M35 64C18 40 14 22 24 14C32 26 34 44 35 64Z" fill="#7cc46a" />
      <path d="M35 64C52 40 58 24 48 12C38 26 36 44 35 64Z" fill="#8fd47a" />
      <path d="M35 66C14 58 4 44 8 34C22 38 30 50 35 66Z" fill="#6ab45a" />
      <path d="M35 66C56 58 66 46 62 36C48 40 40 52 35 66Z" fill="#7cc46a" />
      <path
        d="M35 64C35 50 36 34 37 20"
        stroke="#5a9a4a"
        stroke-width="3"
        fill="none"
        stroke-linecap="round"
      />
      <path d="M14 64H56L50 104Q35 108 20 104Z" fill="#f0a070" />
      <rect x="10" y="60" width="50" height="12" rx="6" fill="#f8b888" />
      <path d="M14 64H56L50 104Q35 108 20 104Z" :fill="D" />
      <rect x="10" y="60" width="50" height="12" rx="6" :fill="S" />
    </g>

    <!-- 熊熊 -->
    <g v-else-if="art === 'bear'">
      <ellipse cx="45" cy="92" rx="34" ry="4" fill="#2b1b5e" opacity=".14" />
      <circle cx="22" cy="18" r="12" fill="#d09060" />
      <circle cx="68" cy="18" r="12" fill="#d09060" />
      <circle cx="22" cy="18" r="6" fill="#f0c8a0" />
      <circle cx="68" cy="18" r="6" fill="#f0c8a0" />
      <ellipse cx="45" cy="72" rx="28" ry="22" fill="#d09060" />
      <ellipse cx="45" cy="76" rx="16" ry="13" fill="#f0c8a0" />
      <ellipse cx="22" cy="86" rx="11" ry="8" fill="#c08050" />
      <ellipse cx="68" cy="86" rx="11" ry="8" fill="#c08050" />
      <circle cx="45" cy="36" r="26" fill="#d89868" />
      <ellipse cx="45" cy="45" rx="11" ry="8" fill="#f0c8a0" />
      <circle cx="36" cy="33" r="3.5" fill="#3a2a4a" />
      <circle cx="54" cy="33" r="3.5" fill="#3a2a4a" />
      <ellipse cx="45" cy="42" rx="4" ry="3" fill="#3a2a4a" />
      <path d="M38 64Q45 70 52 64L45 60Z" fill="#d06050" />
      <circle cx="45" cy="36" r="26" :fill="S" />
      <ellipse cx="45" cy="72" rx="28" ry="22" :fill="D" />
    </g>

    <!-- 時鐘 -->
    <g v-else-if="art === 'clock'">
      <path d="M12 96V44Q12 6 40 6Q68 6 68 44V96Z" fill="#a8705a" />
      <rect x="6" y="88" width="68" height="10" rx="5" fill="#8a5a48" />
      <circle cx="40" cy="42" r="23" fill="#fff8ec" />
      <circle cx="40" cy="42" r="23" fill="none" stroke="#f8c890" stroke-width="4" />
      <g fill="#c8a8f8">
        <circle cx="40" cy="24" r="2.5" />
        <circle cx="58" cy="42" r="2.5" />
        <circle cx="40" cy="60" r="2.5" />
        <circle cx="22" cy="42" r="2.5" />
      </g>
      <path d="M40 42V29M40 42L50 47" stroke="#585858" stroke-width="3.5" stroke-linecap="round" />
      <circle cx="40" cy="42" r="3" fill="#d06050" />
      <rect x="32" y="70" width="16" height="14" rx="7" fill="#f8e028" />
      <path d="M12 96V44Q12 6 40 6Q68 6 68 44V96Z" :fill="S" />
    </g>

    <!-- 圖畫 -->
    <g v-else-if="art === 'picture'">
      <rect x="4" y="4" width="122" height="92" rx="14" fill="#f8c890" />
      <rect x="14" y="14" width="102" height="72" rx="8" fill="#b8eefc" />
      <circle cx="94" cy="34" r="10" fill="#f8e028" />
      <path d="M14 70Q40 40 66 64Q86 48 116 66V78Q116 86 108 86H22Q14 86 14 78Z" fill="#9ccc58" />
      <path d="M14 78Q50 60 116 76V78Q116 86 108 86H22Q14 86 14 78Z" fill="#b8d858" />
      <rect x="4" y="4" width="122" height="92" rx="14" :fill="S" />
    </g>

    <!-- 窗戶 -->
    <g v-else-if="art === 'window'">
      <rect x="6" y="4" width="98" height="104" rx="20" fill="#f0f0f0" />
      <rect x="16" y="14" width="78" height="84" rx="12" fill="#a8e4f8" />
      <ellipse cx="40" cy="40" rx="14" ry="6" fill="#fff" />
      <ellipse cx="70" cy="66" rx="12" ry="5" fill="#fff" opacity=".9" />
      <rect x="52" y="14" width="6" height="84" fill="#f0f0f0" />
      <rect x="16" y="52" width="78" height="6" fill="#f0f0f0" />
      <path d="M22 20L40 20L22 44Z" fill="#fff" opacity=".45" />
      <rect x="0" y="104" width="110" height="12" rx="6" fill="#e2e2e2" />
      <rect x="6" y="4" width="98" height="104" rx="20" :fill="S" />
    </g>

    <!-- 沙發 -->
    <g v-else-if="art === 'sofa'">
      <ellipse cx="100" cy="96" rx="90" ry="5" fill="#2b1b5e" opacity=".14" />
      <rect x="22" y="6" width="156" height="56" rx="24" fill="#88b8f0" />
      <rect x="10" y="44" width="180" height="44" rx="20" fill="#78a8e8" />
      <rect x="30" y="40" width="68" height="26" rx="13" fill="#98c4f4" />
      <rect x="102" y="40" width="68" height="26" rx="13" fill="#98c4f4" />
      <rect x="2" y="30" width="34" height="58" rx="17" fill="#6898e0" />
      <rect x="164" y="30" width="34" height="58" rx="17" fill="#6898e0" />
      <rect x="22" y="86" width="12" height="10" rx="4" fill="#a8705a" />
      <rect x="166" y="86" width="12" height="10" rx="4" fill="#a8705a" />
      <rect x="22" y="6" width="156" height="56" rx="24" :fill="S" />
      <rect x="10" y="44" width="180" height="44" rx="20" :fill="D" />
    </g>

    <!-- 床 -->
    <g v-else-if="art === 'bed'">
      <ellipse cx="105" cy="96" rx="96" ry="5" fill="#2b1b5e" opacity=".14" />
      <rect x="4" y="4" width="40" height="88" rx="18" fill="#c8a0e8" />
      <rect x="14" y="48" width="188" height="36" rx="16" fill="#fff8f0" />
      <rect x="22" y="34" width="44" height="22" rx="11" fill="#fff" />
      <path d="M70 44H196Q206 44 206 54V78Q206 88 196 88H70Z" fill="#f8b8d8" />
      <path
        d="M70 58H206"
        stroke="#fff"
        stroke-width="3"
        stroke-dasharray="2 8"
        stroke-linecap="round"
        opacity=".8"
      />
      <rect x="180" y="40" width="26" height="54" rx="12" fill="#c8a0e8" />
      <rect x="4" y="4" width="40" height="88" rx="18" :fill="S" />
      <path d="M70 44H196Q206 44 206 54V78Q206 88 196 88H70Z" :fill="D" />
    </g>

    <!-- 地毯 -->
    <g v-else-if="art === 'rug'">
      <ellipse cx="110" cy="30" rx="106" ry="26" fill="#f8c890" />
      <ellipse cx="110" cy="30" rx="86" ry="19" fill="#fbe0b8" />
      <ellipse cx="110" cy="30" rx="62" ry="12" fill="#f8c890" />
      <ellipse cx="110" cy="30" rx="36" ry="6" fill="#fff4e0" />
      <ellipse cx="110" cy="30" rx="106" ry="26" :fill="S" />
    </g>

    <!-- 小桌子 -->
    <g v-else-if="art === 'table'">
      <ellipse cx="60" cy="86" rx="50" ry="4" fill="#2b1b5e" opacity=".14" />
      <rect x="20" y="30" width="10" height="56" rx="5" fill="#b07860" />
      <rect x="90" y="30" width="10" height="56" rx="5" fill="#b07860" />
      <rect x="4" y="22" width="112" height="16" rx="8" fill="#d0987a" />
      <path d="M44 22Q44 6 60 6Q76 6 76 22Z" fill="#fff8ec" />
      <path
        d="M54 10Q60 2 66 10"
        stroke="#88e0f8"
        stroke-width="4"
        fill="none"
        stroke-linecap="round"
      />
      <rect x="4" y="22" width="112" height="16" rx="8" :fill="S" />
    </g>

    <!-- 書櫃 -->
    <g v-else-if="art === 'bookshelf'">
      <ellipse cx="50" cy="166" rx="46" ry="4" fill="#2b1b5e" opacity=".14" />
      <rect x="4" y="4" width="92" height="160" rx="16" fill="#c08a6c" />
      <rect x="14" y="16" width="72" height="40" rx="8" fill="#9a6a52" />
      <rect x="14" y="66" width="72" height="40" rx="8" fill="#9a6a52" />
      <rect x="14" y="116" width="72" height="38" rx="8" fill="#9a6a52" />
      <g>
        <rect x="18" y="24" width="10" height="32" rx="3" fill="#d06050" />
        <rect x="30" y="20" width="10" height="36" rx="3" fill="#88e0f8" />
        <rect x="42" y="26" width="9" height="30" rx="3" fill="#f8e028" />
        <rect x="56" y="30" width="26" height="26" rx="13" fill="#b8d858" />
        <rect x="18" y="72" width="11" height="34" rx="3" fill="#c8a8f8" />
        <rect x="31" y="76" width="10" height="30" rx="3" fill="#f8c890" />
        <rect
          x="46"
          y="70"
          width="10"
          height="36"
          rx="3"
          transform="rotate(12 51 106)"
          fill="#88b8f0"
        />
        <rect x="18" y="124" width="64" height="30" rx="8" fill="#f8b8d8" />
      </g>
      <rect x="4" y="4" width="92" height="160" rx="16" :fill="S" />
    </g>

    <!-- 彩旗 -->
    <g v-else-if="art === 'bunting'">
      <path
        d="M4 8Q100 34 196 8"
        stroke="#a8705a"
        stroke-width="3"
        fill="none"
        stroke-linecap="round"
      />
      <path
        d="M16 12L36 18L24 42Z"
        fill="#d06050"
        stroke="#d06050"
        stroke-width="4"
        stroke-linejoin="round"
      />
      <path
        d="M48 20L70 24L56 50Z"
        fill="#f8e028"
        stroke="#f8e028"
        stroke-width="4"
        stroke-linejoin="round"
      />
      <path
        d="M86 24L110 24L98 52Z"
        fill="#88e0f8"
        stroke="#88e0f8"
        stroke-width="4"
        stroke-linejoin="round"
      />
      <path
        d="M126 24L148 20L140 50Z"
        fill="#b8d858"
        stroke="#b8d858"
        stroke-width="4"
        stroke-linejoin="round"
      />
      <path
        d="M160 18L182 12L176 42Z"
        fill="#c8a8f8"
        stroke="#c8a8f8"
        stroke-width="4"
        stroke-linejoin="round"
      />
    </g>

    <!-- 落地燈 -->
    <g v-else-if="art === 'lamp'">
      <ellipse cx="30" cy="176" rx="22" ry="4" fill="#2b1b5e" opacity=".14" />
      <ellipse cx="30" cy="40" rx="30" ry="22" fill="#fff4b0" opacity=".45" />
      <rect x="27" y="40" width="6" height="128" rx="3" fill="#a0a0a0" />
      <ellipse cx="30" cy="170" rx="18" ry="6" fill="#909090" />
      <path d="M12 44L18 8Q30 2 42 8L48 44Q30 50 12 44Z" fill="#f8e028" />
      <path d="M12 44L18 8Q30 2 42 8L48 44Q30 50 12 44Z" :fill="S" />
      <path d="M12 44L18 8Q30 2 42 8L48 44Q30 50 12 44Z" :fill="D" />
    </g>
  </svg>
</template>

<style scoped>
.furn-art {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
</style>
