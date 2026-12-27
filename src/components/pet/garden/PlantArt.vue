<script setup lang="ts">
import { computed } from 'vue'

// 花圃裡的植物（原創手寫 SVG）：畫在 110 × 130 的格子裡，泥土表面在 y = 106。
// 0 剛種下、1 發芽、2 長高有花苞、3 長好了
const props = defineProps<{ seed: string; stage: number }>()

/** 花苞的顏色 */
const BUD: Record<string, string> = {
  tulip: '#ff8fb8',
  sunflower: '#ffcf3a',
  rose: '#f0587a',
  strawberry: '#ffffff',
  tomato: '#ffe070',
  pumpkin: '#ffb04a',
}
const bud = computed(() => BUD[props.seed] ?? '#ff8fb8')
const PETALS = Array.from({ length: 12 }, (_, i) => i * 30)
const around = (n: number) => Array.from({ length: n }, (_, i) => (i * 360) / n)
</script>

<template>
  <g>
    <g v-if="stage <= 0">
      <ellipse cx="42" cy="105" rx="6" ry="4" fill="#f4dca8" />
      <ellipse cx="57" cy="109" rx="6" ry="4" fill="#fbe8c0" />
      <ellipse cx="70" cy="104" rx="6" ry="4" fill="#f4dca8" />
    </g>
    <g v-else-if="stage === 1">
      <path d="M55 108V88" stroke="#6ab45a" stroke-width="5" stroke-linecap="round" />
      <path d="M55 90C40 92 32 84 32 74C46 72 55 78 55 90Z" fill="#8fd47a" />
      <path d="M55 90C70 92 78 84 78 74C64 72 55 78 55 90Z" fill="#7cc46a" />
    </g>
    <g v-else-if="stage === 2">
      <path d="M55 108V62" stroke="#6ab45a" stroke-width="6" stroke-linecap="round" />
      <path d="M55 102C36 104 24 94 24 80C42 80 55 88 55 102Z" fill="#7cc46a" />
      <path d="M55 102C74 104 86 94 86 80C68 80 55 88 55 102Z" fill="#8fd47a" />
      <path d="M55 82C42 82 34 74 34 64C47 64 55 71 55 82Z" fill="#9ade84" />
      <path d="M55 82C68 82 76 74 76 64C63 64 55 71 55 82Z" fill="#7cc46a" />
      <ellipse cx="55" cy="52" rx="11" ry="14" :fill="bud" />
      <path d="M43 56C44 68 66 68 67 56C62 62 60 54 55 60C50 54 48 62 43 56Z" fill="#6ab45a" />
    </g>

    <g v-else-if="seed === 'tulip'">
      <g
        v-for="[x, y, c, d] in [
          [26, 58, '#ffb7d2', '#ff9cc0'],
          [84, 54, '#ffd95a', '#ffc53a'],
          [55, 34, '#ff7fae', '#f0609a'],
        ] as const"
        :key="x"
      >
        <path :d="`M${x} ${y}Q${x} 88 55 108`" fill="none" stroke="#6ab45a" stroke-width="5" />
        <path
          :d="`M${x - 15} ${y - 18}Q${x - 8} ${y - 12} ${x} ${y - 24}Q${x + 8} ${y - 12} ${x + 15} ${y - 18}Q${x + 19} ${y + 10} ${x} ${y + 11}Q${x - 19} ${y + 10} ${x - 15} ${y - 18}Z`"
          :fill="d"
        />
        <path
          :d="`M${x} ${y - 24}Q${x + 11} ${y - 6} ${x} ${y + 11}Q${x - 11} ${y - 6} ${x} ${y - 24}Z`"
          :fill="c"
        />
      </g>
      <path d="M50 108C30 100 22 84 24 74C42 80 52 92 50 108Z" fill="#7cc46a" />
      <path d="M60 108C80 100 88 86 86 74C68 80 58 92 60 108Z" fill="#8fd47a" />
    </g>

    <g v-else-if="seed === 'sunflower'">
      <path d="M55 108V50" stroke="#6ab45a" stroke-width="7" stroke-linecap="round" />
      <path d="M55 100C34 102 22 90 22 76C42 76 55 86 55 100Z" fill="#7cc46a" />
      <path d="M55 94C76 96 88 84 88 70C68 70 55 80 55 94Z" fill="#8fd47a" />
      <ellipse
        v-for="a in PETALS"
        :key="a"
        cx="55"
        cy="14"
        rx="8.5"
        ry="15"
        :fill="a % 60 ? '#ffc42e' : '#ffd95a'"
        :transform="`rotate(${a} 55 38)`"
      />
      <circle cx="55" cy="38" r="17" fill="#8a5a3c" />
      <circle cx="55" cy="38" r="11" fill="#a8704a" />
      <circle cx="49" cy="36" r="2.4" fill="#3a2a4a" />
      <circle cx="61" cy="36" r="2.4" fill="#3a2a4a" />
      <path
        d="M50 42Q55 47 60 42"
        fill="none"
        stroke="#3a2a4a"
        stroke-width="2.4"
        stroke-linecap="round"
      />
    </g>

    <g v-else-if="seed === 'rose'">
      <circle cx="34" cy="86" r="20" fill="#6ab45a" />
      <circle cx="77" cy="86" r="20" fill="#6ab45a" />
      <circle cx="55" cy="70" r="26" fill="#7cc46a" />
      <circle cx="55" cy="90" r="20" fill="#8fd47a" />
      <g
        v-for="[x, y, r] in [
          [55, 50, 15],
          [31, 72, 13],
          [79, 70, 13],
          [56, 84, 12],
        ] as const"
        :key="`${x}-${y}`"
      >
        <circle :cx="x" :cy="y" :r="r" fill="#e0486c" />
        <circle :cx="x - r * 0.2" :cy="y - r * 0.15" :r="r * 0.72" fill="#f2688a" />
        <path
          :d="`M${x - r * 0.45} ${y}A${r * 0.45} ${r * 0.45} 0 1 1 ${x + r * 0.1} ${y + r * 0.35}`"
          fill="none"
          stroke="#c83058"
          stroke-width="2.6"
          stroke-linecap="round"
        />
      </g>
    </g>

    <g v-else-if="seed === 'strawberry'">
      <ellipse
        v-for="a in [-75, -40, 0, 40, 75]"
        :key="a"
        cx="55"
        cy="72"
        rx="13"
        ry="25"
        :fill="a % 2 ? '#6ab45a' : '#7cc46a'"
        :transform="`rotate(${a} 55 104)`"
      />
      <g
        v-for="[x, y] in [
          [24, 92],
          [86, 92],
          [55, 98],
          [40, 74],
          [72, 72],
        ] as const"
        :key="x"
      >
        <path
          :d="`M${x - 12} ${y - 8}Q${x} ${y - 15} ${x + 12} ${y - 8}Q${x + 11} ${y + 9} ${x} ${y + 15}Q${x - 11} ${y + 9} ${x - 12} ${y - 8}Z`"
          fill="#f2485e"
        />
        <path
          :d="`M${x - 9} ${y - 9}L${x} ${y - 15}L${x + 9} ${y - 9}L${x + 3} ${y - 6}L${x} ${y - 3}L${x - 3} ${y - 6}Z`"
          fill="#5aa84c"
        />
        <circle :cx="x - 5" :cy="y" r="1.4" fill="#ffe9a0" />
        <circle :cx="x + 5" :cy="y" r="1.4" fill="#ffe9a0" />
        <circle :cx="x" :cy="y + 6" r="1.4" fill="#ffe9a0" />
      </g>
      <g transform="translate(55 54)">
        <circle
          v-for="a in around(5)"
          :key="a"
          cy="-7"
          r="6"
          fill="#fff"
          :transform="`rotate(${a})`"
        />
        <circle r="4.5" fill="#ffd95a" />
      </g>
    </g>

    <g v-else-if="seed === 'tomato'">
      <rect x="52" y="18" width="6" height="92" rx="3" fill="#c99b72" />
      <circle cx="55" cy="44" r="20" fill="#7cc46a" />
      <circle cx="36" cy="66" r="19" fill="#6ab45a" />
      <circle cx="74" cy="66" r="19" fill="#6ab45a" />
      <circle cx="55" cy="84" r="22" fill="#8fd47a" />
      <g
        v-for="[x, y, r] in [
          [50, 42, 12],
          [30, 72, 13],
          [80, 70, 13],
          [56, 88, 14],
        ] as const"
        :key="x"
      >
        <circle :cx="x" :cy="y" :r="r" fill="#f0503c" />
        <ellipse
          :cx="x - r * 0.35"
          :cy="y - r * 0.3"
          :rx="r * 0.28"
          :ry="r * 0.2"
          fill="#fff"
          opacity=".6"
        />
        <path
          v-for="a in around(5)"
          :key="a"
          :d="`M${x} ${y - r + 1}l-2.4 -1l2.4 -7l2.4 7Z`"
          fill="#4f9c44"
          :transform="`rotate(${a} ${x} ${y - r + 2})`"
        />
      </g>
    </g>

    <g v-else>
      <path d="M22 100C4 96 2 78 10 66C28 70 32 86 22 100Z" fill="#7cc46a" />
      <path d="M88 100C106 96 108 78 100 66C82 70 78 86 88 100Z" fill="#6ab45a" />
      <path
        d="M55 48C54 36 60 28 70 28"
        fill="none"
        stroke="#5aa84c"
        stroke-width="8"
        stroke-linecap="round"
      />
      <ellipse cx="29" cy="80" rx="20" ry="29" fill="#f08a2e" />
      <ellipse cx="81" cy="80" rx="20" ry="29" fill="#f08a2e" />
      <ellipse cx="40" cy="79" rx="19" ry="32" fill="#f89a3c" />
      <ellipse cx="70" cy="79" rx="19" ry="32" fill="#f89a3c" />
      <ellipse cx="55" cy="79" rx="17" ry="33" fill="#ffae56" />
      <circle cx="46" cy="78" r="3" fill="#3a2a4a" />
      <circle cx="64" cy="78" r="3" fill="#3a2a4a" />
      <path
        d="M49 85Q55 91 61 85"
        fill="none"
        stroke="#3a2a4a"
        stroke-width="2.8"
        stroke-linecap="round"
      />
    </g>
  </g>
</template>
