<script setup lang="ts">
import { useId } from 'vue'
import type { Show } from '@/data/shows'

// 卡通的背景（320 × 200）
defineProps<{ id: Show['id'] }>()
const sky = `stage-${useId()}`
const SKY: Record<Show['id'], [string, string]> = {
  ocean: ['#8fe0f8', '#3f8fd8'],
  space: ['#2c2468', '#6a4fb0'],
  farm: ['#a8e4f8', '#e8f8fc'],
}
const BUBBLES = [22, 78, 118, 176, 238, 296]
const STARS = [
  [20, 24],
  [96, 18],
  [142, 30],
  [204, 20],
  [300, 22],
  [24, 98],
  [118, 104],
  [210, 110],
  [306, 104],
  [180, 58],
] as const
</script>

<template>
  <g>
    <defs>
      <linearGradient :id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" :stop-color="SKY[id][0]" />
        <stop offset="1" :stop-color="SKY[id][1]" />
      </linearGradient>
    </defs>
    <rect width="320" height="200" :fill="`url(#${sky})`" />

    <g v-if="id === 'ocean'">
      <path
        d="M40 0L90 0L60 200H-20ZM150 0H186L230 200H150ZM250 0H270L350 170V60Z"
        fill="#fff"
        opacity=".12"
      />
      <g class="sway" stroke-width="11" stroke-linecap="round" fill="none">
        <path d="M24 184Q14 160 26 142T22 108" stroke="#4fc49a" />
        <path d="M40 186Q50 168 40 152" stroke="#7adcae" />
        <path d="M300 184Q310 158 298 138T304 100" stroke="#4fc49a" />
      </g>
      <path d="M0 168Q80 154 160 166T320 160V200H0Z" fill="#ffe3a8" />
      <path d="M0 182Q90 170 180 182T320 176V200H0Z" fill="#f8d48c" />
      <path
        d="M196 172Q188 156 196 150M196 160Q206 152 204 146"
        stroke="#ff8fa8"
        stroke-width="7"
        stroke-linecap="round"
        fill="none"
      />
      <circle
        v-for="(x, i) in BUBBLES"
        :key="x"
        class="bubble"
        :cx="x"
        cy="190"
        :r="3 + (i % 3) * 2"
        fill="#fff"
        opacity=".55"
        :style="{ animationDelay: `${-i * 0.9}s` }"
      />
    </g>

    <g v-else-if="id === 'space'">
      <circle
        v-for="([x, y], i) in STARS"
        :key="i"
        class="twinkle"
        :cx="x"
        :cy="y"
        :r="1.6 + (i % 3) * 0.7"
        fill="#fff"
        :style="{ animationDelay: `${-i * 0.4}s` }"
      />
      <g transform="rotate(-18 206 44)">
        <circle cx="206" cy="24" r="11" fill="#ff9fb8" />
        <ellipse cx="206" cy="24" rx="20" ry="4.5" fill="none" stroke="#ffe0a0" stroke-width="3" />
      </g>
      <path d="M0 178Q160 136 320 178V200H0Z" fill="#a78be0" />
      <ellipse cx="60" cy="184" rx="20" ry="5" fill="#8f72cc" />
      <ellipse cx="170" cy="176" rx="26" ry="6" fill="#8f72cc" />
      <ellipse cx="270" cy="186" rx="18" ry="5" fill="#8f72cc" />
    </g>

    <g v-else>
      <circle cx="40" cy="34" r="18" fill="#ffe07a" />
      <g class="drift" fill="#fff">
        <ellipse cx="130" cy="34" rx="24" ry="9" />
        <ellipse cx="122" cy="26" rx="12" ry="9" />
        <ellipse cx="292" cy="50" rx="18" ry="7" />
      </g>
      <path d="M0 116Q70 84 150 108T320 96V200H0Z" fill="#b6e08a" />
      <path d="M206 100V62L236 40L266 62V100Z" fill="#e8786c" />
      <path
        d="M200 66L236 38L272 66"
        fill="none"
        stroke="#fff4e8"
        stroke-width="7"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <path
        d="M224 100V76H248V100M224 76L248 100M248 76L224 100"
        fill="none"
        stroke="#fff4e8"
        stroke-width="4"
      />
      <path d="M0 138Q100 116 200 132T320 126V200H0Z" fill="#94cf68" />
      <g stroke="#fff8ec" stroke-width="6" stroke-linecap="round">
        <path d="M6 128V104M36 124V100M66 121V97M96 120V96" />
        <path d="M0 110L108 101M0 121L108 112" stroke-width="4" />
      </g>
      <path d="M0 178Q160 162 320 178V200H0Z" fill="#7fbf58" />
    </g>
  </g>
</template>

<style scoped>
.sway {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  animation: sway 2.4s ease-in-out infinite alternate;
}
@keyframes sway {
  from {
    transform: skewX(-4deg);
  }
  to {
    transform: skewX(4deg);
  }
}
.bubble {
  animation: rise 5.4s linear infinite;
}
@keyframes rise {
  to {
    transform: translateY(-210px);
  }
}
.twinkle {
  animation: twinkle 1.8s ease-in-out infinite alternate;
}
@keyframes twinkle {
  to {
    opacity: 0.25;
  }
}
.drift {
  animation: drift 9s ease-in-out infinite alternate;
}
@keyframes drift {
  to {
    transform: translateX(40px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .sway,
  .bubble,
  .twinkle,
  .drift {
    animation: none;
  }
}
</style>
