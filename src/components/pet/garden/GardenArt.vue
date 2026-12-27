<script setup lang="ts">
import { computed } from 'vue'
import type { FurnitureItem } from '@/types/pet'
import PlantArt from './PlantArt.vue'
import FishArt from './FishArt.vue'

// 平面小屋：花園固定的花圃和魚池（立體的在 room3d/garden.ts）
const props = defineProps<{ item: FurnitureItem; active?: boolean }>()
const words = computed(() => (props.item.look ?? '').split(' ').filter(Boolean))
const stage = computed(() => Number(words.value[1] ?? 0))
/** 魚在池子裡的位置、往哪邊游 */
const SPOTS: Record<string, [x: number, y: number, dir: 1 | -1]> = {
  goldfish: [96, 78, 1],
  koi: [214, 104, -1],
  catfish: [110, 118, 1],
  angelfish: [204, 70, -1],
}
const pond = computed(() => words.value.filter((id) => SPOTS[id]))
</script>

<template>
  <svg
    v-if="item.art === 'pond'"
    class="garden-art"
    :class="{ active }"
    viewBox="0 0 310 150"
    aria-hidden="true"
  >
    <ellipse cx="155" cy="96" rx="152" ry="53" fill="#2b1b5e" opacity=".12" />
    <ellipse cx="155" cy="92" rx="150" ry="53" fill="#e9dccb" />
    <ellipse cx="155" cy="93" rx="134" ry="43" fill="#4fb8dc" />
    <ellipse cx="155" cy="96" rx="130" ry="39" fill="#7fd4f0" />
    <ellipse cx="120" cy="80" rx="46" ry="7" fill="#fff" opacity=".35" />
    <g
      v-for="[x, y, r, c] in [
        [20, 70, 15, '#c8bcd8'],
        [62, 50, 13, '#d8cee4'],
        [6, 98, 13, '#d8cee4'],
        [292, 74, 15, '#c8bcd8'],
        [248, 50, 14, '#d8cee4'],
        [304, 102, 12, '#d8cee4'],
        [40, 128, 14, '#c8bcd8'],
        [272, 128, 14, '#d8cee4'],
      ] as const"
      :key="x"
    >
      <ellipse :cx="x" :cy="y" :rx="r" :ry="r * 0.72" :fill="c" />
      <ellipse :cx="x - 3" :cy="y - 3" :rx="r * 0.5" :ry="r * 0.26" fill="#fff" opacity=".45" />
    </g>
    <!-- 荷葉和荷花 -->
    <path d="M154 66a22 8 0 1 0 22 8l-22 0Z" fill="#7cc46a" />
    <path d="M262 98a20 8 0 1 0 -6 12l-14 -5Z" fill="#6ab45a" />
    <g transform="translate(146 68)">
      <path d="M0 0C-16 -2 -16 -14 -12 -16C-4 -14 0 -8 0 0Z" fill="#ffb7d2" />
      <path d="M0 0C16 -2 16 -14 12 -16C4 -14 0 -8 0 0Z" fill="#ffb7d2" />
      <path d="M0 1C-8 -8 -5 -18 0 -22C5 -18 8 -8 0 1Z" fill="#ff9cc0" />
    </g>
    <g
      v-for="(id, i) in pond"
      :key="id"
      :transform="`translate(${SPOTS[id]![0]} ${SPOTS[id]![1]})`"
    >
      <g class="swim" :style="{ animationDelay: `${-i * 1.3}s` }">
        <g class="leap" :style="{ animationDelay: `${i * 0.13}s` }">
          <g :transform="`scale(${0.8 * SPOTS[id]![2]} .8) translate(-40 -30)`">
            <FishArt :fish="id" />
          </g>
        </g>
      </g>
    </g>
    <g v-if="active" fill="#c98a4a">
      <circle
        v-for="i in 9"
        :key="i"
        class="crumb"
        :cx="62 + i * 19"
        :cy="70 + ((i * 7) % 3) * 14"
        r="3.4"
        :style="{ animationDelay: `${(i % 4) * 0.18}s` }"
      />
    </g>
  </svg>

  <svg
    v-else
    class="garden-art"
    :class="{ active }"
    viewBox="0 0 110 130"
    preserveAspectRatio="xMidYMax meet"
    aria-hidden="true"
  >
    <ellipse cx="55" cy="124" rx="54" ry="6" fill="#2b1b5e" opacity=".14" />
    <rect x="3" y="94" width="104" height="32" rx="11" fill="#d8a878" />
    <rect x="3" y="110" width="104" height="16" rx="8" fill="#c48f5e" />
    <ellipse cx="55" cy="105" rx="46" ry="11" fill="#8a5a48" />
    <ellipse cx="55" cy="103" rx="42" ry="8" fill="#9c6a54" />
    <g v-if="item.art === 'plot'" :key="item.look" class="plant">
      <PlantArt :seed="words[0]!" :stage="stage" />
    </g>
    <g v-else fill="#7a4c3c">
      <ellipse cx="34" cy="104" rx="7" ry="2.6" />
      <ellipse cx="56" cy="107" rx="7" ry="2.6" />
      <ellipse cx="77" cy="103" rx="7" ry="2.6" />
    </g>
    <!-- 今天還沒澆水 -->
    <path
      v-if="words[2] === 'dry'"
      class="thirsty"
      d="M92 40C104 56 108 62 108 69A16 16 0 0 1 76 69C76 62 80 56 92 40Z"
      fill="#5ab8f0"
      stroke="#fff"
      stroke-width="4"
    />
    <g v-if="active && item.art === 'plot'" fill="#5ab8f0">
      <ellipse
        v-for="i in 6"
        :key="i"
        class="wet"
        :cx="8 + i * 13.5"
        cy="20"
        rx="3"
        ry="5"
        :style="{ animationDelay: `${(i % 3) * 0.2}s` }"
      />
    </g>
  </svg>
</template>

<style scoped>
.garden-art {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.garden-art :deep(*) {
  pointer-events: visiblePainted;
}
.garden-art .wet,
.garden-art .crumb {
  pointer-events: none;
}
.plant {
  transform-origin: 55px 106px;
  animation: grow 0.6s var(--ease-pop);
}
.thirsty {
  animation: bob 1.4s ease-in-out infinite alternate;
}
.wet {
  opacity: 0;
  animation: fall 0.7s linear infinite;
}
.crumb {
  animation: crumb 0.8s ease-in infinite;
}
.swim {
  animation: swim 3.4s ease-in-out infinite alternate;
}
.active .leap {
  animation: leap 0.5s ease-out infinite alternate;
}
@keyframes grow {
  from {
    transform: scale(0.4);
  }
}
@keyframes bob {
  to {
    transform: translateY(-7px);
  }
}
@keyframes fall {
  from {
    opacity: 1;
  }
  to {
    opacity: 0.6;
    transform: translateY(84px);
  }
}
@keyframes crumb {
  from {
    transform: translateY(-64px);
  }
}
@keyframes swim {
  from {
    transform: translateX(-12px);
  }
  to {
    transform: translateX(14px);
  }
}
@keyframes leap {
  to {
    transform: translateY(-13px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .plant,
  .thirsty,
  .swim,
  .active .leap,
  .wet,
  .crumb {
    animation: none;
  }
}
</style>
