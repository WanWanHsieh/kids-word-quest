<script setup lang="ts">
import { computed, useId } from 'vue'
import type { FurnitureArtId } from '@/types/pet'

// 家具（原創手寫 SVG）：跟寵物同一套畫法——圓角、沒有輪廓線，
// 用亮面（shine）＋暗面（shade）兩層漸層做立體感。viewBox 的寬高比要跟清單檔的 w:h 一樣
const props = defineProps<{
  art: FurnitureArtId
  /** 寵物正在用、或剛被點：書桌的筆會動、小廚房冒煙 */
  active?: boolean
}>()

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
  chair: '0 0 80 120',
  desk: '0 0 120 100',
  kitchen: '0 0 110 130',
  vacuum: '0 0 50 110',
  'xmas-tree': '0 0 130 208',
}
/** 聖誕樹的彩色燈泡：位置、顏色；三組輪流亮 */
const BULBS = [
  [54, 52, '#ffe066'],
  [74, 60, '#ff8fa8'],
  [46, 84, '#8fd8ff'],
  [66, 92, '#ffe066'],
  [86, 86, '#c8a8f8'],
  [34, 122, '#ff8fa8'],
  [54, 132, '#ffe066'],
  [77, 131, '#8fd8ff'],
  [97, 121, '#ffe066'],
  [26, 160, '#8fd8ff'],
  [47, 170, '#c8a8f8'],
  [84, 170, '#ff8fa8'],
  [104, 160, '#ffe066'],
] as const
const view = computed(() => VIEW[props.art])
</script>

<template>
  <svg
    class="furn-art"
    :class="{ active }"
    :viewBox="view"
    preserveAspectRatio="xMidYMax meet"
    aria-hidden="true"
  >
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

    <!-- 椅子 -->
    <g v-else-if="art === 'chair'">
      <ellipse cx="40" cy="116" rx="34" ry="4" fill="#2b1b5e" opacity=".14" />
      <rect x="14" y="66" width="8" height="50" rx="4" fill="#b07860" />
      <rect x="58" y="66" width="8" height="50" rx="4" fill="#b07860" />
      <rect x="12" y="6" width="56" height="56" rx="20" fill="#f8c860" />
      <rect x="21" y="16" width="38" height="34" rx="14" fill="#fbe0a0" />
      <rect x="4" y="56" width="72" height="18" rx="9" fill="#f0a848" />
      <rect x="12" y="6" width="56" height="56" rx="20" :fill="S" />
      <rect x="4" y="56" width="72" height="18" rx="9" :fill="D" />
    </g>

    <!-- 書桌：筆記本、筆筒，寫功課時鉛筆會動 -->
    <g v-else-if="art === 'desk'">
      <ellipse cx="60" cy="96" rx="56" ry="4" fill="#2b1b5e" opacity=".14" />
      <rect x="8" y="38" width="10" height="58" rx="5" fill="#9a6a50" />
      <rect x="62" y="40" width="48" height="56" rx="8" fill="#c88a6a" />
      <rect x="68" y="48" width="36" height="18" rx="5" fill="#d89c7c" />
      <rect x="68" y="70" width="36" height="18" rx="5" fill="#d89c7c" />
      <circle cx="86" cy="57" r="3" fill="#fff4e0" />
      <circle cx="86" cy="79" r="3" fill="#fff4e0" />
      <rect x="2" y="30" width="116" height="14" rx="7" fill="#e0a888" />
      <rect x="16" y="20" width="38" height="12" rx="3" fill="#fff" />
      <rect x="20" y="23" width="30" height="2" rx="1" fill="#a8d0f0" />
      <rect x="20" y="27" width="22" height="2" rx="1" fill="#a8d0f0" />
      <rect x="86" y="12" width="16" height="20" rx="5" fill="#88b8f0" />
      <rect x="88" y="2" width="4" height="14" rx="2" fill="#f8c860" />
      <rect x="95" y="5" width="4" height="11" rx="2" fill="#f08aa8" />
      <g class="pen">
        <rect
          x="46"
          y="2"
          width="5"
          height="22"
          rx="2.5"
          fill="#f8c860"
          transform="rotate(28 48 24)"
        />
      </g>
      <rect x="2" y="30" width="116" height="14" rx="7" :fill="S" />
      <rect x="62" y="40" width="48" height="56" rx="8" :fill="D" />
    </g>

    <!-- 小廚房：爐子＋鍋子，煮飯時冒煙 -->
    <g v-else-if="art === 'kitchen'">
      <ellipse cx="55" cy="126" rx="52" ry="4" fill="#2b1b5e" opacity=".14" />
      <rect x="4" y="40" width="102" height="86" rx="14" fill="#f4f2fa" />
      <rect x="16" y="70" width="78" height="44" rx="10" fill="#d8d4e8" />
      <rect x="26" y="78" width="58" height="22" rx="8" fill="#6a6488" />
      <rect x="40" y="104" width="30" height="5" rx="2.5" fill="#a8a4c0" />
      <circle cx="24" cy="55" r="5" fill="#f08aa8" />
      <circle cx="40" cy="55" r="5" fill="#f8c860" />
      <rect x="0" y="32" width="110" height="12" rx="6" fill="#c8c4dc" />
      <ellipse cx="30" cy="33" rx="14" ry="3.5" fill="#505068" />
      <ellipse cx="80" cy="33" rx="16" ry="3.5" fill="#505068" />
      <path d="M58 33V17Q58 13 62 13H98Q102 13 102 17V33Z" fill="#f87878" />
      <ellipse cx="80" cy="13" rx="23" ry="4" fill="#f8a0a0" />
      <circle cx="80" cy="8" r="3.5" fill="#d85858" />
      <g class="steam" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round">
        <path d="M70 2Q66 -6 70 -14Q74 -22 70 -30" />
        <path d="M88 2Q84 -6 88 -14Q92 -22 88 -30" />
      </g>
      <rect x="4" y="40" width="102" height="86" rx="14" :fill="S" />
      <path d="M58 33V17Q58 13 62 13H98Q102 13 102 17V33Z" :fill="S" />
      <rect x="4" y="40" width="102" height="86" rx="14" :fill="D" />
    </g>

    <!-- 吸塵器 -->
    <g v-else-if="art === 'vacuum'">
      <ellipse cx="25" cy="106" rx="23" ry="4" fill="#2b1b5e" opacity=".14" />
      <rect x="22" y="8" width="6" height="60" rx="3" fill="#a8a4c0" />
      <rect x="12" y="2" width="26" height="9" rx="4.5" fill="#505068" />
      <rect x="7" y="46" width="36" height="46" rx="15" fill="#a87bff" />
      <circle cx="25" cy="64" r="8" fill="#e9dcff" />
      <rect x="1" y="90" width="48" height="14" rx="7" fill="#6a4ad0" />
      <rect x="7" y="46" width="36" height="46" rx="15" :fill="S" />
      <rect x="1" y="90" width="48" height="14" rx="7" :fill="D" />
    </g>

    <!-- 聖誕樹：三層樹葉、白雪邊、彩帶、會輪流亮的燈泡、樹頂大星星，樹下兩個禮物 -->
    <g v-else-if="art === 'xmas-tree'">
      <ellipse cx="65" cy="203" rx="58" ry="4.5" fill="#2b1b5e" opacity=".14" />
      <rect x="55" y="172" width="20" height="28" rx="5" fill="#a8705a" />
      <g stroke-linejoin="round" stroke-width="10">
        <path d="M65 96L112 170Q65 186 18 170Z" fill="#459a5c" stroke="#459a5c" />
        <path d="M65 62L102 130Q65 144 28 130Z" fill="#52ab68" stroke="#52ab68" />
        <path d="M65 28L90 88Q65 100 40 88Z" fill="#62bd78" stroke="#62bd78" />
      </g>
      <g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85">
        <path d="M37 91Q44 98 51 93Q58 101 65 95Q72 101 79 93Q86 98 93 91" />
        <path d="M25 133Q33 141 41 136Q49 145 57 139Q65 146 73 139Q81 145 89 136Q97 141 105 133" />
      </g>
      <g fill="none" stroke="#f8d048" stroke-width="3" stroke-linecap="round">
        <path d="M50 66Q68 76 82 70" />
        <path d="M38 112Q66 126 95 108" />
        <path d="M27 150Q66 168 104 146" />
      </g>
      <path d="M65 28L112 170Q65 186 18 170Z" :fill="D" />
      <path d="M65 28L112 170Q65 186 18 170Z" :fill="S" />
      <g v-for="(b, i) in BULBS" :key="i" class="bulb" :class="`b${i % 3}`">
        <circle :cx="b[0]" :cy="b[1]" r="8" :fill="b[2]" class="glow" />
        <circle :cx="b[0]" :cy="b[1]" r="4.6" :fill="b[2]" />
        <circle :cx="b[0] - 1.4" :cy="b[1] - 1.6" r="1.4" fill="#fff" />
      </g>
      <path
        d="M65 6L70.6 18.3L84 19.8L74 28.9L76.8 42.2L65 35.5L53.2 42.2L56 28.9L46 19.8L59.4 18.3Z"
        fill="#ffd84a"
        stroke="#ffd84a"
        stroke-width="4"
        stroke-linejoin="round"
      />
      <path d="M65 9L69 20L58 24Z" fill="#fff" opacity=".5" />
      <!-- 樹下的禮物 -->
      <rect x="12" y="180" width="30" height="22" rx="4" fill="#8fb8f8" />
      <rect x="24" y="180" width="6" height="22" fill="#fff" />
      <path d="M27 180Q16 170 18 177Q20 182 27 180Q38 170 36 177Q34 182 27 180Z" fill="#fff" />
      <rect x="86" y="176" width="28" height="26" rx="4" fill="#f27684" />
      <rect x="86" y="186" width="28" height="6" fill="#ffe078" />
      <rect x="97" y="176" width="6" height="26" fill="#ffe078" />
      <path
        d="M100 176Q88 165 91 173Q93 178 100 176Q112 165 109 173Q107 178 100 176Z"
        fill="#ffe078"
      />
    </g>
  </svg>
</template>

<style scoped>
.bulb {
  animation: twinkle 2.4s ease-in-out infinite;
}
.bulb.b1 {
  animation-delay: -0.8s;
}
.bulb.b2 {
  animation-delay: -1.6s;
}
.glow {
  opacity: 0.45;
}
/* 點一下或寵物在旁邊玩：燈閃得比較快 */
.active .bulb {
  animation-duration: 0.6s;
}
@keyframes twinkle {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.45;
  }
}
@media (prefers-reduced-motion: reduce) {
  .bulb {
    animation: none;
  }
}
.steam {
  opacity: 0;
}
.active .steam {
  opacity: 0.9;
  animation: steam 1.4s ease-in-out infinite;
}
.active .pen {
  animation: write 0.35s ease-in-out infinite alternate;
}
@keyframes steam {
  from {
    transform: translateY(4px);
    opacity: 0.3;
  }
  to {
    transform: translateY(-6px);
    opacity: 0.9;
  }
}
@keyframes write {
  from {
    transform: translate(-3px, 0);
  }
  to {
    transform: translate(4px, 1px);
  }
}
.furn-art {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
</style>
