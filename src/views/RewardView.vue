<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { useUnit } from '@/composables/useUnit'
import { useSpeech } from '@/composables/useSpeech'
import { useProgressStore } from '@/stores/progress'
import { prefersReducedMotion } from '@/composables/useBurst'
import { sfx } from '@/lib/sfx'
import BoboMascot from '@/components/BoboMascot.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'

const props = defineProps<{ bookId: string; unitId: string }>()
const { unit, unitIndex, session, goMap } = useUnit(
  () => props.bookId,
  () => props.unitId,
)
const progress = useProgressStore()
const speech = useSpeech()

const TITLE: [string, string][] = [
  ['過', 'ㄍㄨㄛˋ'],
  ['關', 'ㄍㄨㄢ'],
  ['啦', '˙ㄌㄚ'],
  ['！', ''],
]
const CONFETTI = ['#FFD93D', '#FF6FAE', '#3DDC84', '#4DB8FF', '#fff', '#FFB02E']
const confetti = prefersReducedMotion()
  ? []
  : Array.from({ length: 36 }, (_, i) => ({
      left: Math.random() * 100,
      color: CONFETTI[i % CONFETTI.length],
      dur: 2.5 + Math.random() * 2.5,
      delay: Math.random() * 3,
    }))

const timers: number[] = []
// 第一次過關才讓地圖演「走到下一關」；重玩舊關或按上一頁回來都不演
let firstClear = false
onMounted(() => {
  const fresh =
    unit.value &&
    session.bookId === props.bookId &&
    session.unitId === props.unitId &&
    !session.recorded
  if (fresh) {
    firstClear = !progress.recordsOf(props.bookId)[props.unitId]?.stars
    progress.completeUnit(props.bookId, props.unitId, session.mistakes)
    session.recorded = true
  }
  sfx.win()
  ;[0, 1, 2].forEach((i) => timers.push(window.setTimeout(() => sfx.star(i), 1000 + i * 350)))
  timers.push(window.setTimeout(() => void speech.speak('Good job!'), 1400))
})
onBeforeUnmount(() => {
  timers.forEach((t) => clearTimeout(t))
  speech.stop()
})

function next(): void {
  sfx.pop()
  goMap(firstClear ? { walk: String(unitIndex.value) } : {})
}
</script>

<template>
  <section class="screen reward">
    <div class="rays no-motion-hide" aria-hidden="true" />
    <i
      v-for="(c, k) in confetti"
      :key="k"
      class="confetti"
      :style="{
        left: `${c.left}%`,
        background: c.color,
        animationDuration: `${c.dur}s`,
        animationDelay: `${c.delay}s`,
      }"
      aria-hidden="true"
    />

    <h1 class="headline" aria-label="過關啦！">
      <span v-for="([ch, zy], i) in TITLE" :key="i" :style="{ animationDelay: `${i * 0.12}s` }">
        <ZhuyinText v-if="zy" :text="ch" :zy="zy" />
        <template v-else>{{ ch }}</template>
      </span>
    </h1>

    <div class="middle">
      <div class="medal" aria-hidden="true">
        <svg viewBox="-60 -10 120 150">
          <polygon points="-30,0 -6,0 10,60 -14,60" fill="#FF4E8A" />
          <polygon points="30,0 6,0 -10,60 14,60" fill="#4DB8FF" />
          <circle cx="0" cy="82" r="48" fill="#FFB02E" />
          <circle cx="0" cy="82" r="40" fill="#FFD93D" />
          <circle
            cx="0"
            cy="82"
            r="32"
            fill="none"
            stroke="#fff"
            stroke-width="3"
            stroke-dasharray="3 6"
            stroke-linecap="round"
          />
          <path
            transform="translate(0 82) scale(.95)"
            d="M0,-28L8.2,-9.5L28,-8.6L12.5,4L17.5,23.5L0,12.5L-17.5,23.5L-12.5,4L-28,-8.6L-8.2,-9.5Z"
            fill="#FF6FAE"
            stroke="#fff"
            stroke-width="3"
            stroke-linejoin="round"
          />
        </svg>
      </div>
      <div class="stars3" aria-label="得到 3 顆星">
        <span>⭐</span><span>⭐</span><span>⭐</span>
      </div>
    </div>

    <div class="bottom">
      <BoboMascot size="big" mood="dance" />
      <button class="bigbtn playbtn" aria-label="回地圖，前往下一關" @click="next">➡️</button>
    </div>
  </section>
</template>

<style scoped>
.reward {
  background: linear-gradient(180deg, #ff8fc8, #9a6bff);
  align-items: center;
  justify-content: space-between;
  overflow: hidden;
}
.rays {
  position: absolute;
  left: 50%;
  top: 32%;
  width: 900px;
  height: 900px;
  margin: -450px 0 0 -450px;
  border-radius: 50%;
  background: repeating-conic-gradient(
    rgba(255, 255, 255, 0.35) 0 10deg,
    rgba(255, 255, 255, 0) 10deg 20deg
  );
  animation: spin 24s linear infinite;
  mask: radial-gradient(circle, #000 10%, transparent 62%);
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
.confetti {
  position: absolute;
  top: -30px;
  width: 12px;
  height: 18px;
  border-radius: 3px;
  animation: fall linear infinite;
  z-index: 1;
}
@keyframes fall {
  to {
    transform: translateY(110cqh) rotate(720deg);
  }
}
.headline {
  position: relative;
  z-index: 2;
  margin: 24px 0 0;
  font-size: clamp(34px, 10.5cqw, 64px);
  font-weight: 900;
  display: flex;
  justify-content: center;
  gap: 4px;
  color: #fff;
  text-shadow: 0 4px 0 rgba(43, 27, 94, 0.45);
}
.headline > span {
  display: inline-block;
  animation: letter 1s ease-in-out infinite;
}
@keyframes letter {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-14px) rotate(-4deg);
  }
}
.middle {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.medal {
  width: clamp(170px, 52cqw, 230px);
  animation: medal-in 1s cubic-bezier(0.3, 1.5, 0.5, 1) 0.15s backwards;
}
.medal svg {
  width: 100%;
  display: block;
  animation: swing 3s ease-in-out 1.2s infinite;
  transform-origin: 50% 0;
}
@keyframes medal-in {
  from {
    transform: translateY(-300px) scale(0.3) rotate(-200deg);
    opacity: 0;
  }
  to {
    transform: none;
    opacity: 1;
  }
}
@keyframes swing {
  0%,
  100% {
    transform: rotate(-5deg);
  }
  50% {
    transform: rotate(5deg);
  }
}
.stars3 {
  display: flex;
  gap: 8px;
}
.stars3 span {
  font-size: clamp(52px, 16cqw, 70px);
  animation: star-pop 0.7s cubic-bezier(0.3, 1.8, 0.5, 1) backwards;
}
.stars3 span:nth-child(1) {
  animation-delay: 1s;
}
.stars3 span:nth-child(2) {
  animation-delay: 1.35s;
  transform: translateY(-14px);
}
.stars3 span:nth-child(3) {
  animation-delay: 1.7s;
}
.bottom {
  position: relative;
  z-index: 2;
  width: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding: 0 24px 22px;
}
.playbtn {
  background: linear-gradient(180deg, #ff8a5b, #ff4e8a);
  box-shadow: 0 8px 0 #c22a66;
  width: 96px;
  animation: pulse 1s ease-in-out infinite;
}
</style>
