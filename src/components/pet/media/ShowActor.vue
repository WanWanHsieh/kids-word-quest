<script setup lang="ts">
import { useId } from 'vue'
import type { ActorId } from '@/data/shows'

// 卡通的角色（原創）：中心在 (0, 0)，大約 100 × 90；跟寵物同一套畫法——圓圓的、沒有輪廓線
defineProps<{ id: ActorId }>()
const uid = useId()
const S = `url(#a-shine-${uid})`
const D = `url(#a-shade-${uid})`

/** 臉：中間在哪裡、兩眼離中間多遠、多大 */
const FACE: Record<ActorId, { x: number; y: number; gap: number; s: number }> = {
  fish: { x: 20, y: -2, gap: 8, s: 0.95 },
  crab: { x: 0, y: 4, gap: 12, s: 1 },
  octopus: { x: 0, y: -8, gap: 12, s: 1.1 },
  whale: { x: -24, y: 2, gap: 10, s: 0.9 },
  star: { x: 0, y: 0, gap: 10, s: 1 },
  moon: { x: -14, y: 0, gap: 8, s: 0.95 },
  rocket: { x: 0, y: -8, gap: 6, s: 0.7 },
  alien: { x: 0, y: -4, gap: 13, s: 1.2 },
  cow: { x: 0, y: -14, gap: 13, s: 1 },
  pig: { x: 0, y: -10, gap: 16, s: 1 },
  hen: { x: 0, y: -18, gap: 8, s: 0.85 },
  horse: { x: 0, y: -20, gap: 12, s: 1 },
}
/** 有大鼻子的，嘴巴畫在鼻子上 */
const SNOUT = new Set<ActorId>(['cow', 'pig', 'hen', 'horse'])
</script>

<template>
  <g>
    <defs>
      <radialGradient :id="`a-shine-${uid}`" cx="32%" cy="22%" r="75%">
        <stop offset="0" stop-color="#fff" stop-opacity=".6" />
        <stop offset=".5" stop-color="#fff" stop-opacity=".08" />
        <stop offset="1" stop-color="#fff" stop-opacity="0" />
      </radialGradient>
      <linearGradient :id="`a-shade-${uid}`" x1="0" y1="0" x2="0" y2="1">
        <stop offset=".45" stop-color="#4a3060" stop-opacity="0" />
        <stop offset="1" stop-color="#4a3060" stop-opacity=".22" />
      </linearGradient>
    </defs>

    <g v-if="id === 'fish'">
      <path class="wag" d="M-24 0Q-40 -26 -52 -20Q-46 0 -52 20Q-40 26 -24 0Z" fill="#ff8f5a" />
      <path d="M-8 -22Q2 -42 20 -32Q18 -22 14 -18Z" fill="#ff8f5a" />
      <ellipse rx="40" ry="27" fill="#ffb04a" />
      <path d="M-14 -25Q-4 0 -14 25Q-22 22 -26 18Q-18 0 -26 -18Q-22 -22 -14 -25Z" fill="#fff4dc" />
      <ellipse rx="40" ry="27" :fill="S" />
      <ellipse rx="40" ry="27" :fill="D" />
      <path d="M-4 10Q-14 20 -8 26Q4 24 8 12Z" fill="#ff8f5a" />
    </g>

    <g v-else-if="id === 'crab'">
      <g stroke="#e0605a" stroke-width="6" stroke-linecap="round" fill="none">
        <path d="M-26 18L-40 26M-22 24L-32 36M26 18L40 26M22 24L32 36" />
        <path d="M-30 2L-42 -10M30 2L42 -10" />
      </g>
      <g class="wag">
        <path d="M-42 -10Q-58 -14 -54 -30L-44 -22L-38 -34Q-28 -20 -42 -10Z" fill="#f27a70" />
        <path d="M42 -10Q58 -14 54 -30L44 -22L38 -34Q28 -20 42 -10Z" fill="#f27a70" />
      </g>
      <ellipse cy="8" rx="36" ry="25" fill="#f27a70" />
      <ellipse cy="8" rx="36" ry="25" :fill="S" />
      <ellipse cy="8" rx="36" ry="25" :fill="D" />
    </g>

    <g v-else-if="id === 'octopus'">
      <g class="wag" stroke="#a884ea" stroke-width="13" stroke-linecap="round" fill="none">
        <path d="M-22 14Q-26 34 -42 32M-9 18Q-8 38 -18 42" />
        <path d="M22 14Q26 34 42 32M9 18Q8 38 18 42" />
      </g>
      <path d="M-32 -8Q-32 -44 0 -44T32 -8Q32 24 0 24T-32 -8Z" fill="#b99af0" />
      <path d="M-32 -8Q-32 -44 0 -44T32 -8Q32 24 0 24T-32 -8Z" :fill="S" />
      <path d="M-32 -8Q-32 -44 0 -44T32 -8Q32 24 0 24T-32 -8Z" :fill="D" />
      <circle cx="16" cy="-32" r="4" fill="#d9c6fa" />
      <circle cx="24" cy="-24" r="2.6" fill="#d9c6fa" />
    </g>

    <g v-else-if="id === 'whale'">
      <g class="spout" fill="none" stroke="#d6f2ff" stroke-width="5" stroke-linecap="round">
        <path d="M-10 -30V-42M-10 -42Q-12 -52 -22 -50M-10 -42Q-8 -52 2 -50" />
      </g>
      <path
        class="wag"
        d="M34 4Q48 0 48 -12Q36 -18 34 -28Q46 -30 52 -22Q58 -32 68 -28Q68 -14 58 -10Q58 10 42 18Z"
        fill="#5a9ee0"
      />
      <path d="M-50 2Q-50 -30 -12 -30Q26 -30 46 4Q36 30 -8 30Q-50 30 -50 2Z" fill="#6cb0f0" />
      <path d="M-48 12Q-20 22 24 22Q10 30 -8 30Q-42 30 -48 12Z" fill="#eaf7ff" />
      <path d="M-50 2Q-50 -30 -12 -30Q26 -30 46 4Q36 30 -8 30Q-50 30 -50 2Z" :fill="S" />
      <path d="M2 14Q4 32 18 34Q22 22 14 12Z" fill="#5a9ee0" />
    </g>

    <g v-else-if="id === 'star'">
      <path
        d="M0 -40L11 -14L39 -12L17 6L24 34L0 19L-24 34L-17 6L-39 -12L-11 -14Z"
        fill="#ffd93d"
        stroke="#ffd93d"
        stroke-width="12"
        stroke-linejoin="round"
      />
      <circle r="30" :fill="S" />
    </g>

    <g v-else-if="id === 'moon'">
      <path d="M8 -42A42 42 0 1 0 38 24A34 34 0 0 1 8 -42Z" fill="#ffe89a" />
      <path d="M8 -42A42 42 0 1 0 38 24A34 34 0 0 1 8 -42Z" :fill="S" />
      <circle cx="-26" cy="20" r="5" fill="#f4d06a" />
      <circle cx="-12" cy="30" r="3.4" fill="#f4d06a" />
      <circle cx="-14" cy="-26" r="4" fill="#f4d06a" />
    </g>

    <g v-else-if="id === 'rocket'">
      <g class="flame">
        <path d="M-12 30Q0 66 12 30Z" fill="#ff9a3d" />
        <path d="M-6 30Q0 50 6 30Z" fill="#ffe07a" />
      </g>
      <path d="M-18 6L-34 28V38L-14 28Z" fill="#ff7f9c" />
      <path d="M18 6L34 28V38L14 28Z" fill="#ff7f9c" />
      <path d="M0 -50Q22 -30 20 4L14 32H-14L-20 4Q-22 -30 0 -50Z" fill="#fbfdff" />
      <path d="M0 -50Q13 -38 17.5 -22H-17.500Q-13 -38 0 -50Z" fill="#ff7f9c" />
      <circle cy="-6" r="13" fill="#8fd4f4" />
      <path d="M-15 18H15L14 26H-14Z" fill="#ffd93d" />
      <path d="M0 -50Q22 -30 20 4L14 32H-14L-20 4Q-22 -30 0 -50Z" :fill="D" />
    </g>

    <g v-else-if="id === 'alien'">
      <g class="wag">
        <path d="M-12 -34L-20 -48M12 -34L20 -48" stroke="#6cc46a" stroke-width="5" />
        <circle cx="-21" cy="-50" r="6" fill="#ffe07a" />
        <circle cx="21" cy="-50" r="6" fill="#ffe07a" />
      </g>
      <path
        d="M-30 14Q-46 8 -46 -6M30 14Q46 8 46 -6"
        fill="none"
        stroke="#8fdc84"
        stroke-width="9"
        stroke-linecap="round"
      />
      <ellipse cx="-13" cy="40" rx="11" ry="6" fill="#6cc46a" />
      <ellipse cx="13" cy="40" rx="11" ry="6" fill="#6cc46a" />
      <path d="M-36 0Q-36 -38 0 -38T36 0Q36 42 0 42T-36 0Z" fill="#8fdc84" />
      <ellipse cy="26" rx="19" ry="12" fill="#d2f5c8" />
      <path d="M-36 0Q-36 -38 0 -38T36 0Q36 42 0 42T-36 0Z" :fill="S" />
    </g>

    <g v-else-if="id === 'cow'">
      <path
        d="M-20 -36Q-28 -50 -18 -54M20 -36Q28 -50 18 -54"
        fill="none"
        stroke="#f4dcb0"
        stroke-width="8"
        stroke-linecap="round"
      />
      <ellipse class="wag" cx="-38" cy="-24" rx="14" ry="8" fill="#ffc2d0" />
      <ellipse class="wag" cx="38" cy="-24" rx="14" ry="8" fill="#ffc2d0" />
      <ellipse cx="-14" cy="42" rx="11" ry="6" fill="#8a6a5a" />
      <ellipse cx="14" cy="42" rx="11" ry="6" fill="#8a6a5a" />
      <path d="M-38 2Q-38 -42 0 -42T38 2Q38 44 0 44T-38 2Z" fill="#fffaf4" />
      <path d="M10 -41Q38 -34 38 -6Q22 -2 14 -14T10 -41Z" fill="#7a5c50" />
      <path d="M-38 6Q-26 8 -26 22T-30 35Q-38 26 -38 6Z" fill="#7a5c50" />
      <path d="M-38 2Q-38 -42 0 -42T38 2Q38 44 0 44T-38 2Z" :fill="D" />
      <ellipse cy="8" rx="24" ry="14" fill="#ffc2d0" />
      <circle cx="-9" cy="4" r="3" fill="#d88a9c" />
      <circle cx="9" cy="4" r="3" fill="#d88a9c" />
    </g>

    <g v-else-if="id === 'pig'">
      <path
        class="wag"
        d="M-34 -18L-34 -46L-10 -36Z"
        fill="#ff9fb8"
        stroke="#ff9fb8"
        stroke-width="5"
        stroke-linejoin="round"
      />
      <path
        class="wag"
        d="M34 -18L34 -46L10 -36Z"
        fill="#ff9fb8"
        stroke="#ff9fb8"
        stroke-width="5"
        stroke-linejoin="round"
      />
      <ellipse cx="-14" cy="38" rx="11" ry="6" fill="#f08aa4" />
      <ellipse cx="14" cy="38" rx="11" ry="6" fill="#f08aa4" />
      <ellipse rx="42" ry="39" fill="#ffbfd0" />
      <ellipse rx="42" ry="39" :fill="S" />
      <ellipse rx="42" ry="39" :fill="D" />
      <ellipse cy="6" rx="17" ry="12" fill="#ff9fb8" />
      <ellipse cx="-6" cy="5" rx="3" ry="4.5" fill="#d8708c" />
      <ellipse cx="6" cy="5" rx="3" ry="4.5" fill="#d8708c" />
    </g>

    <g v-else-if="id === 'hen'">
      <path d="M-10 -40Q-14 -54 -4 -50Q0 -60 5 -50Q15 -54 11 -40Z" fill="#f0605c" />
      <path d="M-11 38V46M11 38V46" stroke="#ff9a3d" stroke-width="5" stroke-linecap="round" />
      <path
        d="M-20 -22Q-20 -42 0 -42T20 -22Q22 -10 34 -2Q42 40 0 40T-34 -2Q-22 -10 -20 -22Z"
        fill="#fffaf4"
      />
      <path
        d="M-20 -22Q-20 -42 0 -42T20 -22Q22 -10 34 -2Q42 40 0 40T-34 -2Q-22 -10 -20 -22Z"
        :fill="D"
      />
      <path class="wag" d="M-32 2Q-52 6 -46 24Q-30 30 -24 14Z" fill="#f4e2cc" />
      <path class="wag" d="M32 2Q52 6 46 24Q30 30 24 14Z" fill="#f4e2cc" />
      <path
        d="M-7 -15H7L0 -4Z"
        fill="#ff9a3d"
        stroke="#ff9a3d"
        stroke-width="3"
        stroke-linejoin="round"
      />
      <ellipse cy="2" rx="4" ry="6" fill="#f0605c" />
    </g>

    <g v-else>
      <path
        class="wag"
        d="M-20 -34L-24 -54L-8 -42Z"
        fill="#c98a5c"
        stroke="#c98a5c"
        stroke-width="5"
        stroke-linejoin="round"
      />
      <path
        class="wag"
        d="M20 -34L24 -54L8 -42Z"
        fill="#c98a5c"
        stroke="#c98a5c"
        stroke-width="5"
        stroke-linejoin="round"
      />
      <ellipse cx="-13" cy="42" rx="11" ry="6" fill="#8a5a48" />
      <ellipse cx="13" cy="42" rx="11" ry="6" fill="#8a5a48" />
      <path d="M-32 -8Q-32 -44 0 -44T32 -8L34 14Q34 44 0 44T-34 14Z" fill="#dca070" />
      <path d="M-32 -8Q-32 -44 0 -44T32 -8L34 14Q34 44 0 44T-34 14Z" :fill="S" />
      <path d="M-32 -8Q-32 -44 0 -44T32 -8L34 14Q34 44 0 44T-34 14Z" :fill="D" />
      <path
        d="M-14 -40Q-6 -56 8 -48Q20 -44 14 -32Q8 -26 4 -34Q0 -24 -6 -32Q-14 -30 -14 -40Z"
        fill="#7a4a3a"
      />
      <ellipse cy="8" rx="25" ry="16" fill="#f6d8b4" />
      <circle cx="-9" cy="4" r="3" fill="#b07850" />
      <circle cx="9" cy="4" r="3" fill="#b07850" />
    </g>

    <g :transform="`translate(${FACE[id].x} ${FACE[id].y}) scale(${FACE[id].s})`">
      <g v-for="s in [-1, 1]" :key="s">
        <ellipse :cx="(s * FACE[id].gap) / FACE[id].s" rx="4.6" ry="5.8" fill="#3a2a4a" />
        <circle :cx="(s * FACE[id].gap) / FACE[id].s + 1.5" cy="-2.2" r="1.9" fill="#fff" />
        <ellipse
          v-if="id !== 'rocket'"
          :cx="(s * FACE[id].gap) / FACE[id].s + s * 7"
          cy="8"
          rx="4.5"
          ry="2.8"
          fill="#ff7f9c"
          opacity=".55"
        />
      </g>
      <path
        v-if="id !== 'hen'"
        :transform="SNOUT.has(id) ? `translate(0 ${id === 'pig' ? 26 : 23})` : undefined"
        d="M-5 6Q0 12 5 6"
        fill="none"
        stroke="#3a2a4a"
        stroke-width="2.6"
        stroke-linecap="round"
      />
    </g>
  </g>
</template>

<style scoped>
.wag {
  transform-box: fill-box;
  transform-origin: 50% 50%;
  animation: wag 0.7s ease-in-out infinite alternate;
}
@keyframes wag {
  from {
    transform: rotate(-5deg);
  }
  to {
    transform: rotate(5deg);
  }
}
.flame,
.spout {
  transform-box: fill-box;
  transform-origin: 50% 0;
  animation: flame 0.3s ease-in-out infinite alternate;
}
.spout {
  transform-origin: 50% 100%;
  animation-duration: 0.8s;
}
@keyframes flame {
  from {
    transform: scaleY(0.75);
  }
  to {
    transform: scaleY(1.1);
  }
}
@media (prefers-reduced-motion: reduce) {
  .wag,
  .flame,
  .spout {
    animation: none;
  }
}
</style>
