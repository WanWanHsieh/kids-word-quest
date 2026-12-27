<script setup lang="ts">
import { computed, useId } from 'vue'
import type { FurnitureArtId } from '@/types/pet'
import type { MapThemeId } from '@/types/content'
import { DOLL_RANK } from '@/data/bosses'
import BossBody from '@/components/boss/BossBody.vue'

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
const clip = `f-clip-${uid}`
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
  wardrobe: '0 0 110 190',
  mirror: '0 0 65 150',
  toybox: '0 0 114 78',
  fridge: '0 0 90 180',
  sink: '0 0 110 120',
  dining: '0 0 150 80',
  tv: '0 0 120 120',
  piano: '0 0 130 130',
  fishtank: '0 0 100 110',
  tent: '0 0 170 170',
  horse: '0 0 150 130',
  oven: '0 0 95 120',
  bathtub: '0 0 190 120',
  toilet: '0 0 90 130',
  washstand: '0 0 110 140',
  shower: '0 0 130 260',
  towels: '0 0 120 100',
  cabinet: '0 0 110 120',
  washer: '0 0 100 130',
  stereo: '0 0 130 110',
  slide: '0 0 230 220',
  swing: '0 0 200 230',
  trampoline: '0 0 180 80',
  fireplace: '0 0 160 160',
  bunk: '0 0 230 210',
  moonlamp: '0 0 80 110',
  easel: '0 0 100 160',
  globe: '0 0 75 110',
  hoop: '0 0 120 230',
  popcorn: '0 0 110 190',
  icecream: '0 0 160 210',
  capsule: '0 0 90 150',
  // 花園固定的東西畫在 garden/GardenArt.vue
  soil: '0 0 110 130',
  plot: '0 0 110 130',
  pond: '0 0 310 150',
  'boss-meadow': '0 0 160 170',
  'boss-ocean': '0 0 160 170',
  'boss-snow': '0 0 160 170',
  'boss-candy': '0 0 160 170',
  'boss-space': '0 0 160 170',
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
/** 音響飄出來的音符：位置、顏色 */
const NOTES = [
  [20, 0, '#ff7fb0'],
  [48, 18, '#ffb82e'],
  [78, 6, '#4fc4bb'],
  [108, 0, '#8f6fe0'],
] as const
const view = computed(() => VIEW[props.art])
/** 魔王娃娃：boss- 後面是地圖主題 */
const boss = computed(() =>
  props.art.startsWith('boss-') ? (props.art.slice(5) as MapThemeId) : null,
)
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
    <BossBody v-else-if="boss" :theme="boss" :rank="DOLL_RANK" :mood="active ? 'happy' : 'idle'" />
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

    <!-- 衣櫃：點了或寵物在挑衣服時，兩扇門打開 -->
    <g v-else-if="art === 'wardrobe'">
      <ellipse cx="55" cy="186" rx="52" ry="4" fill="#2b1b5e" opacity=".14" />
      <rect x="14" y="172" width="14" height="14" rx="4" fill="#a07cc8" />
      <rect x="82" y="172" width="14" height="14" rx="4" fill="#a07cc8" />
      <rect x="4" y="8" width="102" height="170" rx="13" fill="#c8a0e8" />
      <rect x="0" y="2" width="110" height="14" rx="7" fill="#b98fdc" />
      <rect x="12" y="22" width="86" height="146" rx="7" fill="#6f558f" />
      <rect x="14" y="36" width="82" height="4" rx="2" fill="#f8c890" />
      <path d="M20 46L32 40L44 46L41 58V100H23V58Z" fill="#ff8fb8" />
      <path d="M43 46L55 40L67 46L64 58L70 112H40L46 58Z" fill="#f8e028" />
      <path d="M66 46L78 40L90 46L87 58V96H69V58Z" fill="#88e0f8" />
      <rect x="18" y="142" width="32" height="22" rx="5" fill="#f8c890" />
      <rect x="58" y="148" width="32" height="16" rx="5" fill="#8fd47a" />
      <rect x="4" y="8" width="102" height="170" rx="13" :fill="D" />
      <g class="door left">
        <rect x="11" y="21" width="43" height="148" rx="7" fill="#dcc0f4" />
        <rect x="17" y="29" width="31" height="58" rx="6" fill="#ecdafb" />
        <rect x="17" y="96" width="31" height="64" rx="6" fill="#ecdafb" />
        <circle cx="48" cy="92" r="3.6" fill="#f8c860" />
        <rect x="11" y="21" width="43" height="148" rx="7" :fill="S" />
      </g>
      <g class="door right">
        <rect x="56" y="21" width="43" height="148" rx="7" fill="#dcc0f4" />
        <rect x="62" y="29" width="31" height="58" rx="6" fill="#ecdafb" />
        <rect x="62" y="96" width="31" height="64" rx="6" fill="#ecdafb" />
        <circle cx="62" cy="92" r="3.6" fill="#f8c860" />
        <rect x="56" y="21" width="43" height="148" rx="7" :fill="S" />
      </g>
    </g>

    <!-- 鏡子 -->
    <g v-else-if="art === 'mirror'">
      <ellipse cx="32" cy="146" rx="28" ry="4" fill="#2b1b5e" opacity=".14" />
      <path
        d="M22 116L12 144M43 116L53 144"
        stroke="#e58fb0"
        stroke-width="7"
        stroke-linecap="round"
      />
      <ellipse cx="32.5" cy="70" rx="31" ry="62" fill="#f8b0cc" />
      <ellipse cx="32.5" cy="70" rx="24" ry="54" fill="#d8f0fc" />
      <g class="gleam" stroke="#fff" stroke-linecap="round">
        <path d="M20 62L40 38" stroke-width="6" />
        <path d="M22 80L46 51" stroke-width="4" />
      </g>
      <ellipse cx="32.5" cy="70" rx="31" ry="62" :fill="S" />
      <circle cx="32.5" cy="8" r="7" fill="#f8c860" />
      <circle cx="30.5" cy="6" r="2" fill="#fff" opacity=".7" />
    </g>

    <!-- 玩具箱：蓋子打開，球跳出來 -->
    <g v-else-if="art === 'toybox'">
      <ellipse cx="57" cy="74" rx="54" ry="4" fill="#2b1b5e" opacity=".14" />
      <g class="toys">
        <circle cx="36" cy="32" r="13" fill="#f0776c" />
        <path d="M24 28Q36 36 48 28" fill="none" stroke="#fff" stroke-width="4" />
        <circle cx="62" cy="30" r="12" fill="#88b8f0" />
        <rect x="76" y="20" width="18" height="24" rx="4" fill="#f8c860" />
      </g>
      <rect x="6" y="24" width="102" height="50" rx="11" fill="#8fd0a6" />
      <path
        d="M57 34L61.4 43L71 44.2L64 51L65.8 60.6L57 56L48.2 60.6L50 51L43 44.2L52.6 43Z"
        fill="#fff4c8"
        stroke="#fff4c8"
        stroke-width="3"
        stroke-linejoin="round"
      />
      <rect x="6" y="24" width="102" height="50" rx="11" :fill="D" />
      <rect x="6" y="24" width="102" height="50" rx="11" :fill="S" />
      <g class="lid">
        <rect x="1" y="10" width="112" height="18" rx="9" fill="#6fba8b" />
        <rect x="1" y="10" width="112" height="18" rx="9" :fill="S" />
      </g>
    </g>

    <!-- 冰箱：門打開看得到吃的 -->
    <g v-else-if="art === 'fridge'">
      <ellipse cx="45" cy="176" rx="42" ry="4" fill="#2b1b5e" opacity=".14" />
      <rect x="12" y="166" width="14" height="10" rx="3" fill="#6fa6c8" />
      <rect x="64" y="166" width="14" height="10" rx="3" fill="#6fa6c8" />
      <rect x="2" y="4" width="86" height="166" rx="16" fill="#8fcbee" />
      <rect x="10" y="64" width="70" height="98" rx="9" fill="#fdfaf0" />
      <rect x="10" y="94" width="70" height="4" fill="#c4dcec" />
      <rect x="10" y="126" width="70" height="4" fill="#c4dcec" />
      <rect
        x="18"
        y="72"
        width="14"
        height="22"
        rx="4"
        fill="#ffffff"
        stroke="#88b8f0"
        stroke-width="3"
      />
      <circle cx="48" cy="86" r="8" fill="#f0605c" />
      <circle cx="66" cy="86" r="8" fill="#f8a840" />
      <path d="M18 126L42 126L42 112Z" fill="#f8d048" />
      <rect x="50" y="106" width="22" height="20" rx="5" fill="#f8a8c8" />
      <ellipse cx="30" cy="150" rx="13" ry="9" fill="#8fd47a" />
      <path d="M50 156L74 146" stroke="#f89848" stroke-width="8" stroke-linecap="round" />
      <rect x="2" y="4" width="86" height="166" rx="16" :fill="D" />
      <rect x="8" y="10" width="74" height="44" rx="11" fill="#bfe3f8" />
      <rect x="14" y="22" width="6" height="20" rx="3" fill="#fff" />
      <g class="door right">
        <rect x="8" y="60" width="74" height="105" rx="11" fill="#bfe3f8" />
        <rect x="14" y="74" width="6" height="34" rx="3" fill="#fff" />
        <circle cx="54" cy="92" r="6" fill="#f0776c" />
        <rect x="62" y="104" width="11" height="11" rx="3" fill="#f8c860" />
        <rect x="8" y="60" width="74" height="105" rx="11" :fill="S" />
      </g>
      <rect x="8" y="10" width="74" height="44" rx="11" :fill="S" />
    </g>

    <!-- 水槽：洗手時冒泡泡 -->
    <g v-else-if="art === 'sink'">
      <ellipse cx="55" cy="116" rx="52" ry="4" fill="#2b1b5e" opacity=".14" />
      <path
        d="M55 38V18Q55 7 67 7Q79 7 79 18V24"
        fill="none"
        stroke="#a9b6c6"
        stroke-width="8"
        stroke-linecap="round"
      />
      <circle cx="40" cy="32" r="5" fill="#88b8f0" />
      <rect x="5" y="40" width="100" height="76" rx="11" fill="#f6c79a" />
      <rect x="13" y="58" width="39" height="50" rx="7" fill="#fce2c6" />
      <rect x="58" y="58" width="39" height="50" rx="7" fill="#fce2c6" />
      <circle cx="46" cy="80" r="3.4" fill="#d89058" />
      <circle cx="64" cy="80" r="3.4" fill="#d89058" />
      <rect x="0" y="34" width="110" height="15" rx="7.5" fill="#fffaf4" />
      <path d="M30 40H96Q94 52 63 52T30 40Z" fill="#a8dcf4" />
      <rect x="5" y="40" width="100" height="76" rx="11" :fill="S" />
      <rect x="5" y="40" width="100" height="76" rx="11" :fill="D" />
      <g class="steam" fill="#fff" stroke="#a8dcf4" stroke-width="1.5">
        <circle cx="48" cy="33" r="8" />
        <circle cx="64" cy="29" r="10" />
        <circle cx="80" cy="34" r="8" />
        <circle cx="70" cy="14" r="5" />
        <circle cx="52" cy="8" r="4" />
      </g>
    </g>

    <!-- 餐桌 -->
    <g v-else-if="art === 'dining'">
      <ellipse cx="75" cy="76" rx="66" ry="4" fill="#2b1b5e" opacity=".14" />
      <rect x="20" y="34" width="11" height="42" rx="5" fill="#c08a5c" />
      <rect x="119" y="34" width="11" height="42" rx="5" fill="#c08a5c" />
      <ellipse cx="75" cy="38" rx="74" ry="12" fill="#d99a66" />
      <ellipse cx="75" cy="33" rx="74" ry="12" fill="#f3c794" />
      <ellipse cx="75" cy="33" rx="74" ry="12" :fill="S" />
      <ellipse cx="75" cy="31" rx="27" ry="6" fill="#fff" />
      <rect x="56" y="12" width="38" height="19" rx="6" fill="#f8c0d4" />
      <path
        d="M56 18Q56 9 64 9H86Q94 9 94 18Q90 24 84 18Q79 25 75 18Q70 25 66 18Q60 24 56 18Z"
        fill="#fff8f0"
      />
      <circle cx="75" cy="6" r="5" fill="#e8505b" />
      <ellipse cx="27" cy="31" rx="14" ry="4" fill="#fff" />
      <ellipse cx="123" cy="31" rx="14" ry="4" fill="#fff" />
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

    <!-- 電視：畫面是山坡和太陽，看電視時太陽會動；下面是電視櫃 -->
    <g v-else-if="art === 'tv'">
      <ellipse cx="60" cy="116" rx="54" ry="4" fill="#2b1b5e" opacity=".14" />
      <path
        d="M44 10L58 22L76 4"
        fill="none"
        stroke="#8a84a8"
        stroke-width="4"
        stroke-linecap="round"
      />
      <rect x="6" y="16" width="108" height="66" rx="11" fill="#5a5478" />
      <rect x="13" y="23" width="94" height="52" rx="6" fill="#a8e4f8" />
      <circle class="gleam" cx="36" cy="40" r="9" fill="#f8e06a" />
      <path d="M13 66Q34 48 58 60T107 52V69Q107 75 101 75H19Q13 75 13 69Z" fill="#8fd47a" />
      <path d="M13 70Q50 60 107 68V69Q107 75 101 75H19Q13 75 13 69Z" fill="#6cbf5c" />
      <ellipse cx="80" cy="37" rx="13" ry="5" fill="#fff" />
      <rect x="6" y="16" width="108" height="66" rx="11" :fill="S" />
      <rect x="38" y="80" width="44" height="7" rx="3" fill="#4a4468" />
      <rect x="4" y="86" width="112" height="28" rx="8" fill="#e0b088" />
      <rect x="11" y="92" width="46" height="16" rx="5" fill="#f3d0ac" />
      <rect x="63" y="92" width="46" height="16" rx="5" fill="#f3d0ac" />
      <circle cx="34" cy="100" r="3" fill="#b07850" />
      <circle cx="86" cy="100" r="3" fill="#b07850" />
      <rect x="4" y="86" width="112" height="28" rx="8" :fill="D" />
    </g>

    <!-- 鋼琴：彈的時候音符會飄起來 -->
    <g v-else-if="art === 'piano'">
      <ellipse cx="65" cy="126" rx="58" ry="4" fill="#2b1b5e" opacity=".14" />
      <rect x="10" y="18" width="110" height="106" rx="10" fill="#c07a5a" />
      <rect x="4" y="12" width="122" height="13" rx="6.5" fill="#d8946e" />
      <rect x="18" y="31" width="94" height="30" rx="6" fill="#d8946e" />
      <rect x="44" y="28" width="42" height="28" rx="3" fill="#fffaf0" />
      <path d="M50 36H80M50 42H80M50 48H72" stroke="#c8b8d8" stroke-width="2" />
      <circle cx="58" cy="42" r="2.6" fill="#5a4a6a" />
      <circle cx="70" cy="37" r="2.6" fill="#5a4a6a" />
      <rect x="2" y="64" width="126" height="22" rx="6" fill="#a8644a" />
      <rect x="8" y="66" width="114" height="15" rx="3" fill="#fffdf8" />
      <path
        d="M22 66V81M36 66V81M50 66V81M65 66V81M79 66V81M93 66V81M107 66V81"
        stroke="#d8d0e4"
        stroke-width="1.6"
      />
      <path d="M22 66V74M36 66V74M65 66V74M79 66V74M93 66V74" stroke="#4a3a4a" stroke-width="7" />
      <rect x="12" y="86" width="12" height="38" rx="5" fill="#a8644a" />
      <rect x="106" y="86" width="12" height="38" rx="5" fill="#a8644a" />
      <ellipse cx="58" cy="118" rx="5" ry="3" fill="#f8c860" />
      <ellipse cx="72" cy="118" rx="5" ry="3" fill="#f8c860" />
      <rect x="10" y="18" width="110" height="106" rx="10" :fill="S" />
      <rect x="10" y="18" width="110" height="106" rx="10" :fill="D" />
      <g class="steam">
        <g fill="#a87bff">
          <ellipse cx="28" cy="4" rx="6" ry="4.6" />
          <path d="M32 4V-16L43 -12V-7L34 -10V4Z" />
        </g>
        <g fill="#f070a0">
          <ellipse cx="92" cy="-2" rx="6" ry="4.6" />
          <path d="M96 -2V-22L107 -18V-13L98 -16V-2Z" />
        </g>
      </g>
    </g>

    <!-- 魚缸：兩隻魚、水草；看魚時冒泡泡 -->
    <g v-else-if="art === 'fishtank'">
      <ellipse cx="50" cy="106" rx="44" ry="4" fill="#2b1b5e" opacity=".14" />
      <rect x="8" y="70" width="84" height="35" rx="8" fill="#e0b088" />
      <rect x="15" y="77" width="33" height="21" rx="5" fill="#f3d0ac" />
      <rect x="52" y="77" width="33" height="21" rx="5" fill="#f3d0ac" />
      <circle cx="43" cy="88" r="2.8" fill="#b07850" />
      <circle cx="57" cy="88" r="2.8" fill="#b07850" />
      <rect x="8" y="70" width="84" height="35" rx="8" :fill="D" />
      <rect x="4" y="8" width="92" height="64" rx="10" fill="#d4f0fc" />
      <path d="M4 20Q27 14 50 20T96 20V62Q96 72 86 72H14Q4 72 4 62Z" fill="#8fd4f4" />
      <path d="M4 60Q30 53 54 59T96 58V62Q96 72 86 72H14Q4 72 4 62Z" fill="#f4dca8" />
      <g fill="none" stroke="#5cb86a" stroke-width="5" stroke-linecap="round">
        <path d="M18 62C10 52 24 46 17 34" />
        <path d="M27 62C32 54 22 50 28 42" />
      </g>
      <path d="M80 62Q80 48 88 48Q92 54 88 62Z" fill="#f08aa8" />
      <g>
        <ellipse cx="50" cy="35" rx="12" ry="8" fill="#f88848" />
        <path d="M60 35L71 27V43Z" fill="#f88848" />
        <path d="M50 27.5Q54 35 50 42.5" stroke="#fff" stroke-width="3.4" fill="none" />
        <circle cx="43" cy="33" r="1.9" fill="#3a2a4a" />
      </g>
      <g>
        <ellipse cx="66" cy="52" rx="8.5" ry="6" fill="#f8d048" />
        <path d="M59 52L51 46V58Z" fill="#f8d048" />
        <circle cx="70.5" cy="50.5" r="1.5" fill="#3a2a4a" />
      </g>
      <rect x="4" y="8" width="92" height="64" rx="10" :fill="S" />
      <rect x="2" y="4" width="96" height="9" rx="4.5" fill="#7a9ae0" />
      <g class="steam" fill="#fff" opacity=".9">
        <circle cx="38" cy="26" r="3" />
        <circle cx="34" cy="18" r="2.2" />
        <circle cx="76" cy="42" r="2.6" />
        <circle cx="80" cy="33" r="3.2" />
        <circle cx="78" cy="23" r="2" />
      </g>
    </g>

    <!-- 小帳篷：粉紅色三角帳篷，門簾往兩邊開，裡面有抱枕 -->
    <g v-else-if="art === 'tent'">
      <ellipse cx="85" cy="164" rx="80" ry="5" fill="#2b1b5e" opacity=".14" />
      <path d="M78 22L70 4M92 22L100 4" stroke="#c08a5c" stroke-width="6" stroke-linecap="round" />
      <path
        d="M85 18L160 160H10Z"
        fill="#f8b8d8"
        stroke="#f8b8d8"
        stroke-width="10"
        stroke-linejoin="round"
      />
      <path d="M85 14L104 50Q85 58 66 50Z" fill="#a080f8" />
      <g fill="#fff" opacity=".9">
        <circle cx="50" cy="102" r="4" />
        <circle cx="34" cy="136" r="4" />
        <circle cx="120" cy="102" r="4" />
        <circle cx="136" cy="136" r="4" />
        <circle cx="62" cy="72" r="3.4" />
        <circle cx="108" cy="72" r="3.4" />
      </g>
      <path d="M85 62Q112 112 124 163H46Q58 112 85 62Z" fill="#6a4a8a" />
      <ellipse cx="85" cy="155" rx="34" ry="8" fill="#f8d8a0" />
      <rect
        x="66"
        y="132"
        width="24"
        height="20"
        rx="7"
        fill="#88c8f0"
        transform="rotate(-10 78 142)"
      />
      <rect
        x="84"
        y="134"
        width="22"
        height="18"
        rx="7"
        fill="#f8e06a"
        transform="rotate(8 95 143)"
      />
      <path d="M85 62Q80 118 38 163H52Q62 162 66 150Q84 110 85 62Z" fill="#ffe3f0" />
      <path d="M85 62Q90 118 132 163H118Q108 162 104 150Q86 110 85 62Z" fill="#ffe3f0" />
      <circle cx="65" cy="138" r="4" fill="#f8c830" />
      <circle cx="105" cy="138" r="4" fill="#f8c830" />
      <path d="M85 18L160 160H10Z" :fill="S" />
      <path d="M85 18L160 160H10Z" :fill="D" opacity=".6" />
      <g class="steam" fill="#f8e06a">
        <path d="M30 40l3 7 7 .6-5.4 4.6 1.7 7-6.3-3.8-6.3 3.8 1.7-7-5.4-4.6 7-.6Z" />
        <path d="M140 34l3 7 7 .6-5.4 4.6 1.7 7-6.3-3.8-6.3 3.8 1.7-7-5.4-4.6 7-.6Z" />
      </g>
    </g>

    <!-- 搖搖馬：寵物騎上去會前後搖 -->
    <g v-else-if="art === 'horse'">
      <ellipse cx="75" cy="126" rx="60" ry="4" fill="#2b1b5e" opacity=".14" />
      <g class="rock">
        <path
          d="M8 104Q75 140 142 104"
          fill="none"
          stroke="#c08a5c"
          stroke-width="9"
          stroke-linecap="round"
        />
        <path
          d="M48 76L38 112M98 76L108 112"
          stroke="#e0b078"
          stroke-width="13"
          stroke-linecap="round"
        />
        <path
          d="M28 66C8 62 6 84 14 94"
          fill="none"
          stroke="#f08ab0"
          stroke-width="10"
          stroke-linecap="round"
        />
        <ellipse cx="70" cy="68" rx="46" ry="22" fill="#f4cc98" />
        <path
          d="M88 66C94 50 96 34 104 24C112 14 130 14 134 26L144 40C148 50 138 56 128 50L122 48C120 62 114 74 104 80Z"
          fill="#f4cc98"
        />
        <path
          d="M108 22L110 8L120 16Z"
          fill="#f4cc98"
          stroke="#f4cc98"
          stroke-width="4"
          stroke-linejoin="round"
        />
        <path
          d="M108 18C96 24 90 38 86 54C94 58 102 50 104 42C110 38 114 28 112 20Z"
          fill="#f08ab0"
        />
        <circle cx="124" cy="31" r="3.4" fill="#3a2a4a" />
        <circle cx="125.2" cy="29.8" r="1.2" fill="#fff" />
        <ellipse cx="130" cy="43" rx="4" ry="2.6" fill="#f8a090" opacity=".8" />
        <path d="M42 50Q66 38 90 50L86 66Q66 74 46 66Z" fill="#9a78f0" />
        <path
          d="M42 50Q66 38 90 50"
          fill="none"
          stroke="#f8d048"
          stroke-width="4"
          stroke-linecap="round"
        />
        <path d="M96 50L108 44" stroke="#c08a5c" stroke-width="6" stroke-linecap="round" />
        <ellipse cx="70" cy="68" rx="46" ry="22" :fill="D" />
      </g>
    </g>

    <!-- 烤箱：窗戶裡有麵包，烤的時候冒熱氣 -->
    <g v-else-if="art === 'oven'">
      <ellipse cx="47.5" cy="116" rx="43" ry="4" fill="#2b1b5e" opacity=".14" />
      <rect x="12" y="104" width="12" height="12" rx="4" fill="#c86a5c" />
      <rect x="71" y="104" width="12" height="12" rx="4" fill="#c86a5c" />
      <rect x="4" y="14" width="87" height="96" rx="11" fill="#f2907c" />
      <rect x="1" y="10" width="93" height="11" rx="5.5" fill="#fffaf4" />
      <rect x="10" y="25" width="75" height="15" rx="7" fill="#fff0e4" />
      <circle cx="21" cy="32.5" r="4.6" fill="#88b8f0" />
      <circle cx="35" cy="32.5" r="4.6" fill="#f8c860" />
      <circle cx="74" cy="32.5" r="4.6" fill="#8fd47a" />
      <rect x="45" y="28.5" width="19" height="8" rx="3" fill="#5a4a6a" />
      <path d="M50 32.500H59" stroke="#8ff0c0" stroke-width="2" stroke-linecap="round" />
      <rect x="10" y="46" width="75" height="57" rx="9" fill="#f8b0a0" />
      <rect x="18" y="58" width="59" height="38" rx="7" fill="#5a3a50" />
      <rect x="18" y="58" width="59" height="38" rx="7" fill="#f8a040" opacity=".3" />
      <path d="M22 88H73" stroke="#c8b8c8" stroke-width="2.6" />
      <path d="M28 87V80Q28 70 38 70Q42 66 47.5 70Q53 66 57 70Q67 70 67 80V87Z" fill="#f0b868" />
      <path
        d="M39 74L36 81M49 73L46 81M59 74L56 81"
        stroke="#d08a40"
        stroke-width="2.6"
        stroke-linecap="round"
      />
      <rect x="20" y="50" width="55" height="5" rx="2.5" fill="#fffaf4" />
      <rect x="4" y="14" width="87" height="96" rx="11" :fill="S" />
      <rect x="4" y="14" width="87" height="96" rx="11" :fill="D" />
      <g class="steam" fill="#fff">
        <circle cx="34" cy="2" r="7" />
        <circle cx="48" cy="-6" r="9" />
        <circle cx="62" cy="1" r="7" />
      </g>
    </g>

    <!-- 浴缸：上緣在 y=50，寵物泡進來時從這裡以下藏起來（PetRoomScene 的 bathing） -->
    <g v-else-if="art === 'bathtub'">
      <ellipse cx="95" cy="115" rx="84" ry="4" fill="#2b1b5e" opacity=".14" />
      <circle cx="42" cy="108" r="9" fill="#f8c860" />
      <circle cx="148" cy="108" r="9" fill="#f8c860" />
      <path
        d="M168 50V28Q168 18 158 18H150Q142 18 142 27"
        fill="none"
        stroke="#a9b6c6"
        stroke-width="8"
        stroke-linecap="round"
      />
      <circle cx="168" cy="16" r="6" fill="#f08aa8" />
      <g fill="#fff">
        <circle cx="28" cy="46" r="12" />
        <circle cx="48" cy="40" r="14" />
        <circle cx="70" cy="44" r="12" />
        <circle cx="92" cy="40" r="13" />
        <circle cx="114" cy="44" r="13" />
        <circle cx="136" cy="42" r="12" />
        <circle cx="156" cy="46" r="10" />
      </g>
      <g>
        <ellipse cx="40" cy="30" rx="13" ry="9" fill="#ffd93d" />
        <circle cx="47" cy="19" r="8" fill="#ffd93d" />
        <path d="M54 17L62 20L54 23Z" fill="#ff9a3d" />
        <circle cx="49" cy="17" r="1.6" fill="#3a2a4a" />
      </g>
      <path d="M10 54H180Q178 108 142 108H48Q12 108 10 54Z" fill="#ffc2d9" />
      <path d="M10 54H180Q178 108 142 108H48Q12 108 10 54Z" :fill="S" />
      <path d="M10 54H180Q178 108 142 108H48Q12 108 10 54Z" :fill="D" />
      <rect x="2" y="48" width="186" height="14" rx="7" fill="#fff5f9" />
      <g class="steam" fill="#fff" stroke="#a8dcf4" stroke-width="1.5">
        <circle cx="24" cy="32" r="7" />
        <circle cx="72" cy="22" r="6" />
        <circle cx="124" cy="24" r="8" />
        <circle cx="146" cy="8" r="5" />
      </g>
    </g>

    <!-- 馬桶 -->
    <g v-else-if="art === 'toilet'">
      <ellipse cx="45" cy="126" rx="34" ry="4" fill="#2b1b5e" opacity=".14" />
      <rect x="10" y="12" width="70" height="56" rx="10" fill="#fbfdff" />
      <rect x="10" y="12" width="70" height="56" rx="10" :fill="D" />
      <rect x="6" y="6" width="78" height="12" rx="6" fill="#a5e0dc" />
      <rect x="37" y="1" width="16" height="7" rx="3.5" fill="#a9b6c6" />
      <ellipse cx="45" cy="48" rx="30" ry="28" fill="#c4efec" />
      <path d="M45 56Q32 47 37 41Q42 37 45 43Q48 37 53 41Q58 47 45 56Z" fill="#ff8fb8" />
      <path d="M28 88H62L68 122Q68 126 62 126H28Q22 126 22 122Z" fill="#e8f0f8" />
      <path d="M8 74H82Q80 106 45 106T8 74Z" fill="#fbfdff" />
      <path d="M8 74H82Q80 106 45 106T8 74Z" :fill="D" />
      <ellipse cx="45" cy="74" rx="38" ry="9" fill="#a5e0dc" />
      <ellipse cx="45" cy="74" rx="25" ry="5" fill="#8fcbe4" />
    </g>

    <!-- 洗手台 -->
    <g v-else-if="art === 'washstand'">
      <ellipse cx="55" cy="136" rx="34" ry="4" fill="#2b1b5e" opacity=".14" />
      <path d="M42 80H68L74 130Q74 136 68 136H42Q36 136 36 130Z" fill="#eef4fa" />
      <path d="M42 80H68L74 130Q74 136 68 136H42Q36 136 36 130Z" :fill="D" />
      <path
        d="M42 50V26Q42 14 55 14Q68 14 68 26V32"
        fill="none"
        stroke="#a9b6c6"
        stroke-width="8"
        stroke-linecap="round"
      />
      <circle cx="30" cy="44" r="5.5" fill="#f08aa8" />
      <rect x="82" y="28" width="15" height="24" rx="5" fill="#ffb3d1" />
      <path
        d="M89 28V20H82"
        fill="none"
        stroke="#fff"
        stroke-width="4"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <path d="M4 56H106Q102 92 55 92T4 56Z" fill="#fbfdff" />
      <path d="M4 56H106Q102 92 55 92T4 56Z" :fill="S" />
      <path d="M4 56H106Q102 92 55 92T4 56Z" :fill="D" />
      <ellipse cx="55" cy="54" rx="54" ry="10" fill="#fff" />
      <ellipse cx="55" cy="55" rx="42" ry="6" fill="#a8dcf4" />
      <g class="steam" fill="#fff" stroke="#a8dcf4" stroke-width="1.5">
        <circle cx="40" cy="48" r="8" />
        <circle cx="56" cy="44" r="10" />
        <circle cx="72" cy="49" r="8" />
        <circle cx="62" cy="28" r="5" />
      </g>
    </g>

    <!-- 淋浴 -->
    <g v-else-if="art === 'shower'">
      <ellipse cx="65" cy="256" rx="62" ry="4" fill="#2b1b5e" opacity=".14" />
      <rect x="4" y="6" width="122" height="242" rx="8" fill="#fbfdff" />
      <g v-for="r in 6" :key="r">
        <rect
          v-for="c in 3"
          :key="c"
          :x="c * 38 - 28"
          :y="r * 38 - 26"
          width="35"
          height="35"
          rx="4"
          :fill="(r + c) % 2 ? '#a5dfe4' : '#c9eef0'"
        />
      </g>
      <path
        d="M104 190V40Q104 26 90 26H78Q66 26 66 36"
        fill="none"
        stroke="#a9b6c6"
        stroke-width="7"
        stroke-linecap="round"
      />
      <path d="M52 36H80L90 52H42Z" fill="#c4d0de" />
      <circle cx="104" cy="150" r="8" fill="#f08aa8" />
      <circle cx="104" cy="172" r="8" fill="#88b8f0" />
      <g class="rain" stroke="#8fd4f4" stroke-width="3.5" stroke-linecap="round">
        <path d="M48 62V74M58 70V82M68 60V72M78 72V84" />
        <path d="M46 98V110M57 106V118M69 96V108M81 108V120" />
        <path d="M44 134V146M56 142V154M70 132V144M84 144V156" />
      </g>
      <rect x="0" y="4" width="34" height="7" rx="3.5" fill="#f8c860" />
      <path d="M2 10H32Q26 60 30 120T30 226Q24 232 18 226T4 226Q0 120 2 10Z" fill="#ffb3d1" />
      <path
        d="M11 14Q9 120 12 222M22 14Q19 120 22 222"
        fill="none"
        stroke="#ffd3e2"
        stroke-width="4"
        stroke-linecap="round"
      />
      <rect x="0" y="238" width="130" height="16" rx="8" fill="#eef5fb" />
      <rect x="0" y="238" width="130" height="16" rx="8" :fill="D" />
    </g>

    <!-- 毛巾架 -->
    <g v-else-if="art === 'towels'">
      <rect x="2" y="4" width="12" height="20" rx="5" fill="#d9a878" />
      <rect x="106" y="4" width="12" height="20" rx="5" fill="#d9a878" />
      <rect x="4" y="9" width="112" height="9" rx="4.5" fill="#f0c89a" />
      <rect x="18" y="6" width="42" height="88" rx="7" fill="#ff9fc4" />
      <rect x="18" y="74" width="42" height="7" fill="#ffd3e2" />
      <rect x="18" y="6" width="42" height="88" rx="7" :fill="D" />
      <rect x="66" y="6" width="36" height="66" rx="7" fill="#8fd8d2" />
      <rect x="66" y="53" width="36" height="7" fill="#d2f2ef" />
      <rect x="66" y="6" width="36" height="66" rx="7" :fill="D" />
    </g>

    <!-- 鏡櫃 -->
    <g v-else-if="art === 'cabinet'">
      <rect x="2" y="2" width="106" height="116" rx="8" fill="#fffaf4" />
      <rect x="9" y="9" width="92" height="102" rx="4" fill="#e2f3f6" />
      <rect x="9" y="58" width="92" height="5" fill="#c9dfe6" />
      <path d="M26 40L22 18M31 40L36 18" stroke="#ff8fb8" stroke-width="4" stroke-linecap="round" />
      <rect x="20" y="36" width="18" height="22" rx="4" fill="#88c8f0" />
      <rect x="54" y="28" width="13" height="30" rx="4" fill="#c8a8f8" />
      <rect x="78" y="36" width="15" height="22" rx="4" fill="#ffe07a" />
      <rect x="18" y="98" width="28" height="13" rx="6" fill="#ffc2d9" />
      <rect x="68" y="86" width="18" height="25" rx="5" fill="#8fd8d2" />
      <g class="door left">
        <rect x="5" y="5" width="49" height="110" rx="6" fill="#f8c8a0" />
        <rect x="11" y="11" width="37" height="98" rx="4" fill="#d8f0fc" />
        <path d="M18 48L38 22M20 62L42 34" stroke="#fff" stroke-width="4" stroke-linecap="round" />
        <circle cx="50" cy="62" r="3" fill="#fff4d8" />
      </g>
      <g class="door right">
        <rect x="56" y="5" width="49" height="110" rx="6" fill="#f8c8a0" />
        <rect x="62" y="11" width="37" height="98" rx="4" fill="#d8f0fc" />
        <path d="M69 48L89 22M71 62L93 34" stroke="#fff" stroke-width="4" stroke-linecap="round" />
        <circle cx="60" cy="62" r="3" fill="#fff4d8" />
      </g>
    </g>

    <!-- 洗衣機 -->
    <g v-else-if="art === 'washer'">
      <ellipse cx="50" cy="126" rx="44" ry="4" fill="#2b1b5e" opacity=".14" />
      <ellipse cx="32" cy="10" rx="14" ry="8" fill="#ff9fc4" />
      <ellipse cx="48" cy="10" rx="14" ry="7" fill="#fff3c0" />
      <path d="M14 11H66L60 28H20Z" fill="#f0c89a" />
      <rect x="4" y="24" width="92" height="100" rx="10" fill="#fbfdff" />
      <rect x="4" y="24" width="92" height="100" rx="10" :fill="D" />
      <rect x="10" y="30" width="80" height="17" rx="6" fill="#c9e8f8" />
      <rect x="15" y="34" width="24" height="9" rx="4" fill="#fff" />
      <circle cx="54" cy="38.5" r="3" fill="#8fd47a" />
      <circle cx="64" cy="38.5" r="3" fill="#f8c860" />
      <circle cx="80" cy="38.5" r="6" fill="#ff8fb8" />
      <circle cx="50" cy="84" r="32" fill="#88b8f0" />
      <circle cx="50" cy="84" r="25" fill="#5a78b0" />
      <g class="spin">
        <circle cx="50" cy="84" r="25" fill="none" />
        <ellipse cx="61" cy="77" rx="11" ry="8" fill="#ff9fc4" />
        <ellipse cx="42" cy="73" rx="10" ry="7" fill="#ffe07a" />
        <ellipse cx="40" cy="92" rx="11" ry="8" fill="#8fd8d2" />
        <ellipse cx="59" cy="95" rx="10" ry="7" fill="#c8a8f8" />
      </g>
      <path
        d="M34 74Q38 66 46 63"
        fill="none"
        stroke="#fff"
        stroke-width="4"
        stroke-linecap="round"
        opacity=".7"
      />
      <g class="steam" fill="#fff" stroke="#a8dcf4" stroke-width="1.5">
        <circle cx="20" cy="56" r="6" />
        <circle cx="82" cy="60" r="7" />
        <circle cx="74" cy="46" r="5" />
      </g>
    </g>

    <!-- 溜滑梯 -->
    <g v-else-if="art === 'slide'">
      <ellipse cx="115" cy="215" rx="108" ry="4" fill="#2b1b5e" opacity=".14" />
      <path d="M18 40V214M82 40V214" stroke="#6898e0" stroke-width="9" stroke-linecap="round" />
      <path
        d="M18 128H82M18 152H82M18 176H82M18 200H82"
        stroke="#ffd45c"
        stroke-width="8"
        stroke-linecap="round"
      />
      <path d="M50 2L98 46Q50 56 2 46Z" fill="#7ccc7a" />
      <path d="M50 2L98 46Q50 56 2 46Z" :fill="D" />
      <circle cx="50" cy="5" r="5" fill="#ffd45c" />
      <rect x="10" y="102" width="80" height="13" rx="6" fill="#88b8f0" />
      <path d="M150 150V212" stroke="#6898e0" stroke-width="9" stroke-linecap="round" />
      <path
        d="M84 100C120 106 146 178 178 186H218Q226 186 226 194T218 203H172C136 200 112 128 84 122Z"
        fill="#ff9fc4"
      />
      <path
        d="M84 100C120 106 146 178 178 186H222"
        fill="none"
        stroke="#ff7fb0"
        stroke-width="7"
        stroke-linecap="round"
      />
    </g>

    <!-- 鞦韆：盪的時候跟寵物一起搖（PetRoomScene 的 sway） -->
    <g v-else-if="art === 'swing'">
      <ellipse cx="100" cy="225" rx="92" ry="4" fill="#2b1b5e" opacity=".14" />
      <path
        d="M32 14L8 224M32 14L52 224M168 14L148 224M168 14L192 224"
        stroke="#6ab45a"
        stroke-width="9"
        stroke-linecap="round"
      />
      <path d="M22 130H42M158 130H178" stroke="#8fd47a" stroke-width="7" stroke-linecap="round" />
      <path d="M22 14H178" stroke="#7ccc7a" stroke-width="13" stroke-linecap="round" />
      <g class="sway">
        <path d="M48 16V180M152 16V180" stroke="#f0c89a" stroke-width="5" stroke-linecap="round" />
        <rect x="38" y="176" width="124" height="14" rx="7" fill="#f0a848" />
        <rect x="38" y="176" width="124" height="6" rx="3" fill="#f8c860" />
      </g>
    </g>

    <!-- 彈跳床 -->
    <g v-else-if="art === 'trampoline'">
      <ellipse cx="90" cy="76" rx="82" ry="4" fill="#2b1b5e" opacity=".14" />
      <path
        d="M20 40V72M160 40V72M62 52V76M118 52V76"
        stroke="#8a94b0"
        stroke-width="7"
        stroke-linecap="round"
      />
      <path d="M4 32V42C4 70 176 70 176 42V32Z" fill="#6898e0" />
      <ellipse cx="90" cy="32" rx="86" ry="28" fill="#88b8f0" />
      <ellipse cx="90" cy="32" rx="86" ry="28" :fill="S" />
      <ellipse class="mat" cx="90" cy="32" rx="68" ry="20" fill="#5a5488" />
      <path d="M84 26L90 18L96 26L105 27L98 33L100 41L90 37L80 41L82 33L75 27Z" fill="#ffe07a" />
    </g>

    <!-- 壁爐：火一直輕輕跳，寵物來取暖時更旺 -->
    <g v-else-if="art === 'fireplace'">
      <ellipse cx="80" cy="156" rx="76" ry="4" fill="#2b1b5e" opacity=".14" />
      <rect x="8" y="24" width="144" height="126" rx="8" fill="#d97f6c" />
      <rect x="16" y="40" width="24" height="10" rx="3" fill="#ea9a88" />
      <rect x="50" y="40" width="24" height="10" rx="3" fill="#ea9a88" />
      <rect x="86" y="40" width="24" height="10" rx="3" fill="#ea9a88" />
      <rect x="120" y="40" width="24" height="10" rx="3" fill="#ea9a88" />
      <rect x="14" y="62" width="24" height="10" rx="3" fill="#ea9a88" />
      <rect x="122" y="62" width="24" height="10" rx="3" fill="#ea9a88" />
      <rect x="14" y="88" width="24" height="10" rx="3" fill="#ea9a88" />
      <rect x="122" y="88" width="24" height="10" rx="3" fill="#ea9a88" />
      <rect x="14" y="114" width="24" height="10" rx="3" fill="#ea9a88" />
      <rect x="122" y="114" width="24" height="10" rx="3" fill="#ea9a88" />
      <rect x="8" y="24" width="144" height="126" rx="8" :fill="D" />
      <path d="M42 146V94C42 50 118 50 118 94V146Z" fill="#f4dcc0" />
      <path d="M50 146V96C50 60 110 60 110 96V146Z" fill="#4a3040" />
      <g class="flame">
        <path
          d="M80 78C88 96 106 106 102 126C99 142 61 142 58 126C55 110 74 102 80 78Z"
          fill="#ff9038"
        />
        <path
          d="M81 100C86 110 95 116 92 128C89 138 71 138 68 128C66 118 78 112 81 100Z"
          fill="#ffd84c"
        />
      </g>
      <path
        d="M58 141L102 133M58 133L102 141"
        stroke="#a8705a"
        stroke-width="8"
        stroke-linecap="round"
      />
      <rect x="2" y="146" width="156" height="10" rx="5" fill="#c9a690" />
      <rect x="0" y="16" width="160" height="14" rx="6" fill="#a8705a" />
      <rect x="0" y="16" width="160" height="6" rx="3" fill="#c08a6c" />
      <rect x="24" y="4" width="8" height="13" rx="3" fill="#fff8ec" />
      <rect x="128" y="4" width="8" height="13" rx="3" fill="#fff8ec" />
      <circle cx="28" cy="2" r="3" fill="#ffb82e" />
      <circle cx="132" cy="2" r="3" fill="#ffb82e" />
    </g>

    <!-- 雙層床：寵物睡下鋪 -->
    <g v-else-if="art === 'bunk'">
      <ellipse cx="115" cy="205" rx="110" ry="4" fill="#2b1b5e" opacity=".14" />
      <path d="M12 12V202M218 12V202" stroke="#c08a5c" stroke-width="14" stroke-linecap="round" />
      <rect x="16" y="28" width="42" height="26" rx="11" fill="#fff" />
      <path d="M12 48H218V66H12Z" fill="#fff8f0" />
      <path d="M66 40H206Q216 40 216 50V72H66Z" fill="#f8b8d8" />
      <rect x="66" y="40" width="14" height="32" rx="6" fill="#ffe3f0" />
      <rect x="8" y="66" width="214" height="16" rx="7" fill="#e0b078" />
      <rect x="16" y="144" width="42" height="26" rx="11" fill="#fff" />
      <path d="M12 162H218V180H12Z" fill="#fff8f0" />
      <path d="M66 154H206Q216 154 216 164V186H66Z" fill="#88b8f0" />
      <rect x="66" y="154" width="14" height="32" rx="6" fill="#d3e6fc" />
      <rect x="8" y="180" width="214" height="16" rx="7" fill="#e0b078" />
      <path
        d="M80 26H150M80 26V44M115 26V44M150 26V44"
        stroke="#e0b078"
        stroke-width="7"
        stroke-linecap="round"
      />
      <path d="M168 26V202M204 26V202" stroke="#ffd45c" stroke-width="8" stroke-linecap="round" />
      <path
        d="M168 56H204M168 86H204M168 116H204M168 146H204M168 176H204"
        stroke="#f8c23c"
        stroke-width="7"
        stroke-linecap="round"
      />
    </g>

    <!-- 月亮燈 -->
    <g v-else-if="art === 'moonlamp'">
      <ellipse cx="40" cy="106" rx="28" ry="4" fill="#2b1b5e" opacity=".14" />
      <circle cx="38" cy="46" r="42" fill="#fff0a0" opacity=".16" />
      <path d="M40 82V98" stroke="#a8705a" stroke-width="7" />
      <rect x="16" y="94" width="48" height="12" rx="6" fill="#c08a6c" />
      <path d="M56 14A38 38 0 1 0 62 78A34 34 0 0 1 56 14Z" fill="#ffdf6b" />
      <path d="M56 14A38 38 0 1 0 62 78A34 34 0 0 1 56 14Z" :fill="S" />
      <path
        d="M12 46Q17 51 22 46M25 48Q29 52 33 47"
        fill="none"
        stroke="#8a5a48"
        stroke-width="2.6"
        stroke-linecap="round"
      />
      <path
        d="M19 60Q23 64 27 60"
        fill="none"
        stroke="#8a5a48"
        stroke-width="2.4"
        stroke-linecap="round"
      />
      <circle cx="12" cy="55" r="3.6" fill="#ffab8f" />
      <circle cx="34" cy="56" r="3.6" fill="#ffab8f" />
      <path
        class="bulb"
        d="M64 30L66.5 36L73 36.5L68 41L69.5 47L64 43.5L58.5 47L60 41L55 36.5L61.5 36Z"
        fill="#fff3b0"
      />
      <path
        class="bulb b1"
        d="M70 58L71.6 62L76 62.3L72.6 65.2L73.7 69.5L70 67.2L66.3 69.5L67.4 65.2L64 62.3L68.4 62Z"
        fill="#fff3b0"
      />
    </g>

    <!-- 畫架 -->
    <g v-else-if="art === 'easel'">
      <ellipse cx="50" cy="155" rx="40" ry="4" fill="#2b1b5e" opacity=".14" />
      <path
        d="M50 6V30M30 100L16 152M70 100L84 152M50 100V146"
        stroke="#c08a5c"
        stroke-width="7"
        stroke-linecap="round"
      />
      <rect x="4" y="22" width="92" height="78" rx="5" fill="#fffdf6" />
      <rect
        x="4"
        y="22"
        width="92"
        height="78"
        rx="5"
        fill="none"
        stroke="#f0dcc0"
        stroke-width="4"
      />
      <rect x="9" y="27" width="82" height="68" rx="2" fill="#d8f2fc" />
      <circle cx="72" cy="43" r="9" fill="#ffd84c" />
      <path d="M9 78Q28 52 48 74Q66 58 91 76V95H9Z" fill="#8fd47a" />
      <path d="M9 88Q40 74 91 88V95H9Z" fill="#6ab45a" />
      <rect x="2" y="99" width="96" height="9" rx="4" fill="#e0b078" />
      <circle cx="18" cy="98" r="4" fill="#ff8fb8" />
      <circle cx="29" cy="98" r="4" fill="#ffd84c" />
      <circle cx="40" cy="98" r="4" fill="#88b8f0" />
      <g class="pen">
        <path d="M60 66L82 46" stroke="#a8705a" stroke-width="4" stroke-linecap="round" />
        <path
          d="M54 71L62 62L65 66Z"
          fill="#ff7fb0"
          stroke="#ff7fb0"
          stroke-width="3"
          stroke-linejoin="round"
        />
      </g>
    </g>

    <!-- 地球儀：地圖往旁邊轉 -->
    <g v-else-if="art === 'globe'">
      <ellipse cx="37" cy="106" rx="26" ry="4" fill="#2b1b5e" opacity=".14" />
      <clipPath :id="clip"><circle cx="37" cy="44" r="29" /></clipPath>
      <path d="M37 84V98" stroke="#e8b84c" stroke-width="7" />
      <rect x="14" y="95" width="46" height="11" rx="5.5" fill="#a8705a" />
      <path
        d="M20 6A41 41 0 1 0 72 65"
        fill="none"
        stroke="#f0c04c"
        stroke-width="6"
        stroke-linecap="round"
      />
      <circle cx="37" cy="44" r="29" fill="#68b8f0" />
      <g :clip-path="`url(#${clip})`">
        <g class="lands" fill="#7ccc6a">
          <path
            v-for="x in [0, 70]"
            :key="x"
            :transform="`translate(${x} 0)`"
            d="M12 28Q22 16 34 24Q38 34 28 38Q24 48 16 42Q8 36 12 28ZM42 40Q52 32 60 40Q64 52 54 60Q46 62 46 52ZM22 56Q32 52 34 62Q28 70 22 64Z"
          />
        </g>
      </g>
      <circle cx="37" cy="44" r="29" :fill="S" />
      <circle cx="37" cy="44" r="29" :fill="D" />
    </g>

    <!-- 籃球架：寵物投籃時球會進框 -->
    <g v-else-if="art === 'hoop'">
      <ellipse cx="60" cy="225" rx="50" ry="4" fill="#2b1b5e" opacity=".14" />
      <rect x="28" y="210" width="64" height="15" rx="7" fill="#7a86a4" />
      <path d="M60 90V214" stroke="#a9b6c6" stroke-width="11" />
      <rect x="8" y="6" width="104" height="76" rx="9" fill="#6898e0" />
      <rect x="15" y="13" width="90" height="62" rx="5" fill="#fff" />
      <rect
        x="40"
        y="32"
        width="40"
        height="30"
        rx="3"
        fill="none"
        stroke="#ff8f5a"
        stroke-width="4"
      />
      <path
        d="M38 74L48 104M50 74L54 104M62 74L60 104M72 74L66 104M82 74L72 104M42 86H78M46 96H74"
        stroke="#dfe6f2"
        stroke-width="2.5"
      />
      <ellipse cx="60" cy="74" rx="25" ry="6" fill="none" stroke="#ff7a3c" stroke-width="5" />
      <g class="ball">
        <circle cx="22" cy="209" r="15" fill="#ff9a48" />
        <path
          d="M7 209H37M22 194V224M11 199Q20 209 11 219M33 199Q24 209 33 219"
          fill="none"
          stroke="#a8583a"
          stroke-width="2"
        />
        <circle cx="22" cy="209" r="15" :fill="S" />
      </g>
    </g>

    <!-- 爆米花機 -->
    <g v-else-if="art === 'popcorn'">
      <ellipse cx="55" cy="186" rx="46" ry="4" fill="#2b1b5e" opacity=".14" />
      <path d="M10 30Q55 -14 100 30Z" fill="#f06a6a" />
      <circle cx="55" cy="6" r="5" fill="#ffd45c" />
      <rect x="6" y="26" width="98" height="14" rx="6" fill="#e05252" />
      <rect x="14" y="38" width="82" height="70" fill="#fff6dc" />
      <path d="M55 40V54" stroke="#8a94b0" stroke-width="4" />
      <path d="M40 52H70L66 68H44Z" fill="#a9b6c6" />
      <g fill="#fffdf2" stroke="#ffe3a0" stroke-width="2">
        <circle cx="26" cy="100" r="7" />
        <circle cx="38" cy="96" r="7" />
        <circle cx="50" cy="101" r="7" />
        <circle cx="62" cy="96" r="7" />
        <circle cx="74" cy="101" r="7" />
        <circle cx="85" cy="97" r="7" />
        <circle cx="32" cy="90" r="7" />
        <circle cx="46" cy="88" r="7" />
        <circle cx="58" cy="89" r="7" />
        <circle cx="70" cy="88" r="7" />
        <circle cx="80" cy="90" r="7" />
        <circle cx="52" cy="80" r="7" />
        <circle cx="64" cy="81" r="7" />
      </g>
      <g class="steam" fill="#fff" stroke="#ffd98a" stroke-width="2">
        <circle cx="32" cy="62" r="6" />
        <circle cx="80" cy="58" r="6" />
        <circle cx="55" cy="74" r="6" />
      </g>
      <path d="M14 38V108M96 38V108" stroke="#e05252" stroke-width="6" />
      <rect x="8" y="104" width="94" height="66" rx="8" fill="#f06a6a" />
      <path d="M28 112V164M55 112V164M82 112V164" stroke="#fff4e4" stroke-width="11" />
      <rect x="8" y="104" width="94" height="66" rx="8" :fill="D" />
      <g fill="none" stroke="#ffd45c" stroke-width="6">
        <circle cx="26" cy="170" r="14" />
        <circle cx="84" cy="170" r="14" />
      </g>
      <circle cx="26" cy="170" r="4" fill="#f0a848" />
      <circle cx="84" cy="170" r="4" fill="#f0a848" />
    </g>

    <!-- 冰淇淋攤 -->
    <g v-else-if="art === 'icecream'">
      <ellipse cx="80" cy="206" rx="74" ry="4" fill="#2b1b5e" opacity=".14" />
      <path d="M66 32L80 62L94 32Z" fill="#e0a860" />
      <circle cx="70" cy="28" r="12" fill="#ff9fc4" />
      <circle cx="90" cy="28" r="12" fill="#a8e4c0" />
      <circle cx="80" cy="14" r="12" fill="#fff0c0" />
      <circle cx="80" cy="3" r="4" fill="#f06a6a" />
      <path d="M16 76V126M144 76V126" stroke="#fffaf4" stroke-width="8" />
      <path d="M16 76V126M144 76V126" stroke="#e8d4e0" stroke-width="3" />
      <path
        v-for="i in 6"
        :key="i"
        :d="`M${22 + (i - 1) * 19.4} 52H${41.4 + (i - 1) * 19.4}L${30 + (i - 1) * 25} 84Q${17.5 + (i - 1) * 25} 98 ${5 + (i - 1) * 25} 84Z`"
        :fill="i % 2 ? '#8fd8b0' : '#fff'"
      />
      <rect x="22" y="48" width="116" height="8" rx="4" fill="#6cc498" />
      <circle cx="42" cy="120" r="12" fill="#ff9fc4" />
      <circle cx="68" cy="120" r="12" fill="#fff0c0" />
      <circle cx="94" cy="120" r="12" fill="#a8785c" />
      <circle cx="120" cy="120" r="12" fill="#a8e4c0" />
      <rect x="8" y="126" width="144" height="76" rx="9" fill="#ffb3d1" />
      <rect x="8" y="126" width="144" height="76" rx="9" :fill="D" />
      <rect x="2" y="120" width="156" height="14" rx="7" fill="#fffaf4" />
      <path
        d="M70 162H90L80 192Z"
        fill="#e0a860"
        stroke="#e0a860"
        stroke-width="3"
        stroke-linejoin="round"
      />
      <circle cx="80" cy="156" r="12" fill="#fffaf4" />
      <circle cx="36" cy="166" r="6" fill="#ffd9e8" />
      <circle cx="124" cy="166" r="6" fill="#ffd9e8" />
    </g>

    <!-- 扭蛋機：旋鈕會轉 -->
    <g v-else-if="art === 'capsule'">
      <ellipse cx="45" cy="146" rx="36" ry="4" fill="#2b1b5e" opacity=".14" />
      <circle cx="45" cy="46" r="36" fill="#e4f4fc" />
      <circle cx="24" cy="66" r="9" fill="#ff8fb8" />
      <path d="M15 66A9 9 0 0 0 33 66Z" fill="#fff" opacity=".75" />
      <circle cx="43" cy="68" r="9" fill="#ffd45c" />
      <path d="M34 68A9 9 0 0 0 52 68Z" fill="#fff" opacity=".75" />
      <circle cx="62" cy="66" r="9" fill="#7ccc7a" />
      <path d="M53 66A9 9 0 0 0 71 66Z" fill="#fff" opacity=".75" />
      <circle cx="33" cy="52" r="9" fill="#88b8f0" />
      <path d="M24 52A9 9 0 0 0 42 52Z" fill="#fff" opacity=".75" />
      <circle cx="53" cy="53" r="9" fill="#c8a8f8" />
      <path d="M44 53A9 9 0 0 0 62 53Z" fill="#fff" opacity=".75" />
      <circle cx="70" cy="54" r="9" fill="#ff9a48" />
      <path d="M61 54A9 9 0 0 0 79 54Z" fill="#fff" opacity=".75" />
      <circle cx="22" cy="48" r="9" fill="#ffd45c" />
      <path d="M13 48A9 9 0 0 0 31 48Z" fill="#fff" opacity=".75" />
      <circle cx="43" cy="39" r="9" fill="#ff8fb8" />
      <path d="M34 39A9 9 0 0 0 52 39Z" fill="#fff" opacity=".75" />
      <circle cx="62" cy="40" r="9" fill="#8fd8d2" />
      <path d="M53 40A9 9 0 0 0 71 40Z" fill="#fff" opacity=".75" />
      <circle cx="45" cy="46" r="36" fill="#bfe6fa" opacity=".25" />
      <path
        d="M20 36Q25 22 38 18"
        fill="none"
        stroke="#fff"
        stroke-width="5"
        stroke-linecap="round"
      />
      <path d="M20 18Q45 -12 70 18Z" fill="#f06a6a" />
      <rect x="14" y="13" width="62" height="9" rx="4.5" fill="#e05252" />
      <path d="M12 78H78L84 138Q84 145 76 145H14Q6 145 6 138Z" fill="#6898e0" />
      <path d="M12 78H78L84 138Q84 145 76 145H14Q6 145 6 138Z" :fill="D" />
      <rect x="7" y="73" width="76" height="11" rx="5" fill="#88b8f0" />
      <circle cx="45" cy="102" r="14" fill="#fff" />
      <g class="spin">
        <circle cx="45" cy="102" r="12" fill="none" />
        <rect x="33" y="98.5" width="24" height="7" rx="3.5" fill="#ffd45c" />
      </g>
      <rect x="28" y="122" width="34" height="17" rx="6" fill="#3f4a78" />
      <circle cx="45" cy="132" r="6.5" fill="#ff8fb8" />
    </g>

    <!-- 音響：放歌時喇叭一大一小、音符飄起來 -->
    <g v-else-if="art === 'stereo'">
      <ellipse cx="65" cy="106" rx="62" ry="4" fill="#2b1b5e" opacity=".14" />
      <rect x="44" y="40" width="42" height="7" rx="3" fill="#fffaf4" />
      <ellipse cx="65" cy="39" rx="17" ry="3.5" fill="#4a4468" />
      <ellipse cx="65" cy="38" rx="6" ry="1.6" fill="#ff9fc4" />
      <rect x="38" y="46" width="54" height="56" rx="7" fill="#8fd8d2" />
      <rect x="44" y="54" width="42" height="19" rx="4" fill="#3f3a5c" />
      <path d="M49 69V64M65 69V62M81 69V65" stroke="#ffe07a" stroke-width="4" />
      <path d="M57 69V58M73 69V58" stroke="#ff9fc4" stroke-width="4" />
      <circle cx="51" cy="86" r="6" fill="#ff8fb8" />
      <circle cx="66" cy="86" r="4" fill="#ffe07a" />
      <circle cx="79" cy="86" r="4" fill="#fff" />
      <g v-for="x in [23, 107]" :key="x">
        <rect :x="x - 20" y="6" width="40" height="98" rx="10" fill="#b99af0" />
        <rect :x="x - 16" y="11" width="32" height="88" rx="8" fill="#d9c6fa" />
        <g class="cone">
          <circle :cx="x" cy="30" r="10" fill="#fffaf4" />
          <circle :cx="x" cy="30" r="7.5" fill="#4a4468" />
          <circle :cx="x" cy="30" r="3" fill="#ff9fc4" />
        </g>
        <g class="cone">
          <circle :cx="x" cy="70" r="15" fill="#fffaf4" />
          <circle :cx="x" cy="70" r="12" fill="#4a4468" />
          <circle :cx="x" cy="70" r="5" fill="#ff9fc4" />
        </g>
        <rect :x="x - 20" y="6" width="40" height="98" rx="10" :fill="D" />
      </g>
      <g class="steam">
        <g v-for="[x, y, c] in NOTES" :key="c" :transform="`translate(${x} ${y})`" :fill="c">
          <ellipse rx="5" ry="3.8" />
          <path d="M3 0V-15L10 -11V-7L5.5 -10V0Z" />
        </g>
      </g>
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
  .door,
  .lid,
  .toys {
    transition: none !important;
  }
}
.steam {
  opacity: 0;
}
.active .steam {
  opacity: 0.9;
  animation: steam 1.4s ease-in-out infinite;
}
/* 衣櫃、冰箱的門：往門軸那一邊收 */
.door {
  transform-box: fill-box;
  transition: transform 0.4s ease-out;
}
.door.left {
  transform-origin: 0 50%;
}
.door.right {
  transform-origin: 100% 50%;
}
.active .door {
  transform: scaleX(0.16);
}
.lid,
.toys {
  transform-box: fill-box;
  transition: transform 0.35s var(--ease-pop);
}
.lid {
  transform-origin: 100% 100%;
}
.active .lid {
  transform: rotate(24deg);
}
.active .toys {
  transform: translateY(-14px);
}
.active .gleam {
  animation: write 0.5s ease-in-out infinite alternate;
}
/* 搖搖馬前後搖；寵物跟著一起搖（PetRoomScene） */
.rock {
  transform-origin: 50% 100%;
}
.active .rock {
  animation: rock 1.2s ease-in-out infinite alternate;
}
@keyframes rock {
  from {
    transform: rotate(-5deg);
  }
  to {
    transform: rotate(5deg);
  }
}
/* 鞦韆、彈跳床：跟寵物一起動（PetRoomScene 的 sway、bounce） */
.sway {
  transform-origin: 100px 14px;
}
.active .sway {
  animation: sway 1.2s ease-in-out infinite alternate;
}
@keyframes sway {
  from {
    transform: rotate(-9deg);
  }
  to {
    transform: rotate(9deg);
  }
}
.active .mat {
  animation: mat 0.45s ease-out infinite alternate;
}
@keyframes mat {
  from {
    transform: translateY(5px);
  }
  to {
    transform: translateY(0);
  }
}
.flame {
  transform-origin: 80px 140px;
  animation: flame 0.9s ease-in-out infinite alternate;
}
.active .flame {
  animation-duration: 0.35s;
}
@keyframes flame {
  from {
    transform: scale(1, 0.92);
  }
  to {
    transform: scale(0.94, 1.1);
  }
}
.active .lands {
  animation: lands 2.6s linear infinite;
}
@keyframes lands {
  to {
    transform: translateX(-70px);
  }
}
/* 投籃：丟上去、掉進籃框、彈回來 */
.active .ball {
  animation: shoot 1.9s linear infinite;
}
@keyframes shoot {
  0% {
    transform: translate(-6px, -80px);
    animation-timing-function: ease-out;
  }
  30% {
    transform: translate(20px, -190px);
    animation-timing-function: ease-in;
  }
  45% {
    transform: translate(38px, -135px);
    animation-timing-function: ease-in;
  }
  65% {
    transform: translate(38px, 0);
    animation-timing-function: ease-out;
  }
  80% {
    transform: translate(16px, -40px);
    animation-timing-function: ease-in;
  }
  92%,
  100% {
    transform: translate(-6px, -80px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .active .sway,
  .active .mat,
  .flame,
  .active .lands,
  .active .ball {
    animation: none;
  }
}
/* 音響的喇叭 */
.cone {
  transform-box: fill-box;
  transform-origin: 50% 50%;
}
.active .cone {
  animation: cone 0.24s ease-in-out infinite alternate;
}
@keyframes cone {
  to {
    transform: scale(1.12);
  }
}
/* 洗衣機裡的衣服轉圈、水龍頭的水往下掉 */
.spin {
  transform-box: fill-box;
  transform-origin: 50% 50%;
}
.active .spin {
  animation: spin 1.4s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
.rain {
  opacity: 0;
}
.active .rain {
  opacity: 1;
  animation: rain 0.5s linear infinite;
}
@keyframes rain {
  to {
    transform: translateY(36px);
  }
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
