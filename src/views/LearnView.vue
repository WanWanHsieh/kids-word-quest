<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useUnit } from '@/composables/useUnit'
import { useSpeech } from '@/composables/useSpeech'
import { burstFrom } from '@/composables/useBurst'
import { toFramePx } from '@/composables/useFrame'
import { sfx } from '@/lib/sfx'
import { cardColor } from '@/lib/palette'
import BoboMascot from '@/components/BoboMascot.vue'
import WordPicture from '@/components/WordPicture.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'

const props = defineProps<{ bookId: string; unitId: string }>()
const { unit, session, ensureSession, goGameOrReward, goMap } = useUnit(
  () => props.bookId,
  () => props.unitId,
)
const speech = useSpeech()

const words = computed(() => unit.value?.words ?? [])
const index = ref(0)
const dir = ref<'r' | 'l'>('r')
const showKK = ref(false)
const cardKey = ref(0)
const mascotMood = ref<'idle' | 'jump'>('idle')
const word = computed(() => words.value[index.value])
const isLast = computed(() => index.value === words.value.length - 1)
const blob = ref<HTMLElement | null>(null)
const tapped = ref(false)

let timer = 0
function show(i: number, d: 'r' | 'l'): void {
  index.value = i
  dir.value = d
  showKK.value = false
  cardKey.value++
  mascotMood.value = 'jump'
  window.setTimeout(() => (mascotMood.value = 'idle'), 800)
  clearTimeout(timer)
  timer = window.setTimeout(() => word.value && speech.speak(word.value.en), 250)
}

function go(step: number): void {
  const n = index.value + step
  if (n < 0) return
  if (n >= words.value.length) {
    sfx.ok()
    goGameOrReward(session.queue[0])
    return
  }
  sfx.tap()
  show(n, step > 0 ? 'r' : 'l')
}

function sayWord(): void {
  if (!word.value) return
  sfx.pop()
  void speech.speak(word.value.en)
  tapped.value = false
  requestAnimationFrame(() => (tapped.value = true))
  burstFrom(blob.value, 8)
}

function sayExample(): void {
  if (!word.value) return
  sfx.pop()
  void speech.speak(word.value.ex)
}

// 左右滑換卡；輕點念單字
const drag = ref(0)
let startX = 0
let dragging = false
function down(e: PointerEvent): void {
  dragging = true
  startX = e.clientX
  drag.value = 0
  ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
}
function move(e: PointerEvent): void {
  if (dragging) drag.value = toFramePx(e.clientX - startX)
}
function cancel(): void {
  dragging = false
  drag.value = 0
}
function up(): void {
  if (!dragging) return
  dragging = false
  const dx = drag.value
  drag.value = 0
  if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1)
  else if (Math.abs(dx) < 8) sayWord()
}

onMounted(async () => {
  if (!unit.value) {
    goMap()
    return
  }
  await ensureSession()
  show(0, 'r')
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  speech.stop()
})
</script>

<template>
  <section v-if="unit && word" class="screen learn">
    <div class="topbar">
      <button class="iconbtn" aria-label="回地圖" @click="goMap()">🗺️</button>
      <div class="dots" aria-hidden="true">
        <span
          v-for="(w, k) in words"
          :key="w.id"
          class="dot"
          :class="{ on: k === index, past: k < index }"
        />
      </div>
      <span class="spacer" />
    </div>

    <div class="card-wrap">
      <div
        :key="cardKey"
        class="card"
        :class="dir === 'l' ? 'in-l' : 'in-r'"
        :style="drag ? { transform: `translateX(${drag}px) rotate(${drag / 25}deg)` } : undefined"
        @pointerdown="down"
        @pointermove="move"
        @pointerup="up"
        @pointercancel="cancel"
      >
        <div ref="blob" class="blob" :class="{ tapped }" :style="{ background: cardColor(index) }">
          <WordPicture :pic="word.pic" />
        </div>
        <div class="word">
          <span>{{ word.en }}</span>
          <span class="spk" aria-hidden="true">🔊</span>
        </div>
        <div v-if="word.alt" class="alt-word">( {{ word.alt }} )</div>
        <div class="zh"><ZhuyinText :text="word.zh" :zy="word.zy" /></div>
        <div class="kk" :class="{ show: showKK }">[{{ word.kk }}]</div>
      </div>
    </div>

    <div class="exrow col">
      <button class="ex" aria-label="聽例句" @click="sayExample">
        <span class="ic" aria-hidden="true">🔊</span><span>{{ word.ex }}</span>
      </button>
      <button
        class="kkbtn"
        :aria-pressed="showKK"
        aria-label="顯示 KK 音標"
        @click="(sfx.tap(), (showKK = !showKK))"
      >
        KK
      </button>
    </div>

    <div class="navrow col">
      <button class="bigbtn alt" :disabled="index === 0" aria-label="上一張" @click="go(-1)">
        ◀
      </button>
      <BoboMascot :mood="mascotMood" />
      <button
        class="bigbtn"
        :class="{ playbtn: isLast }"
        :aria-label="isLast ? '去玩遊戲' : '下一張'"
        @click="go(1)"
      >
        {{ isLast ? '🎮' : '▶' }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.learn {
  background: linear-gradient(160deg, #ffe6f4, #e3d6ff 55%, #c9ecff);
}
.dots {
  display: flex;
  gap: 10px;
  flex: 1;
  justify-content: center;
}
.spacer {
  width: 64px;
}
.dot {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: rgba(43, 27, 94, 0.18);
  transition: 0.3s;
}
.dot.on {
  background: var(--pink);
  transform: scale(1.35);
}
.dot.past {
  background: var(--yellow);
}
.card-wrap {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4px 18px;
  min-height: 0;
}
.card {
  width: 100%;
  max-width: 440px;
  background: #fff;
  border-radius: 36px;
  padding: 18px 16px 20px;
  text-align: center;
  box-shadow: 0 10px 0 rgba(43, 27, 94, 0.18);
  touch-action: pan-y;
  user-select: none;
  cursor: grab;
}
.in-r {
  animation: in-r 0.45s cubic-bezier(0.2, 1.3, 0.5, 1);
}
.in-l {
  animation: in-l 0.45s cubic-bezier(0.2, 1.3, 0.5, 1);
}
@keyframes in-r {
  from {
    transform: translateX(110%) rotate(12deg);
    opacity: 0;
  }
  to {
    transform: none;
    opacity: 1;
  }
}
@keyframes in-l {
  from {
    transform: translateX(-110%) rotate(-12deg);
    opacity: 0;
  }
  to {
    transform: none;
    opacity: 1;
  }
}
.blob {
  --pic-size: min(26cqw, 110px);
  width: min(52cqw, 210px);
  height: min(52cqw, 210px);
  max-height: 30cqh;
  max-width: 30cqh;
  margin: 0 auto;
  border-radius: 46% 54% 50% 50% / 55% 45% 55% 45%;
  display: grid;
  place-items: center;
  animation: wobble 4s ease-in-out infinite;
}
.blob :deep(.pic) {
  animation: floaty 2.2s ease-in-out infinite;
}
.blob.tapped :deep(.pic) {
  animation: boing 0.6s;
}
@keyframes wobble {
  0%,
  100% {
    border-radius: 46% 54% 50% 50%/55% 45% 55% 45%;
  }
  50% {
    border-radius: 54% 46% 45% 55%/45% 55% 45% 55%;
  }
}
@keyframes boing {
  0% {
    transform: scale(1);
  }
  30% {
    transform: scale(1.3, 0.8);
  }
  55% {
    transform: scale(0.9, 1.2);
  }
  100% {
    transform: scale(1);
  }
}
.word {
  font-size: clamp(40px, 12cqw, 60px);
  font-weight: 900;
  margin: 10px 0 0;
  line-height: 1.1;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.spk {
  font-size: 0.55em;
  animation: wave 1.4s ease-in-out infinite;
}
@keyframes wave {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.25);
  }
}
.alt-word {
  font-size: 24px;
  font-weight: 700;
  color: var(--purple);
}
.zh {
  display: inline-block;
  margin-top: 8px;
  font-size: 34px;
  font-weight: 900;
  color: #fff;
  background: linear-gradient(90deg, var(--pink), var(--purple-l));
  border-radius: 30px;
  padding: 2px 26px;
  --zy-size: 0.52em;
}
.kk {
  max-height: 0;
  overflow: hidden;
  opacity: 0;
  font-size: 26px;
  font-weight: 700;
  color: var(--purple);
  transition:
    max-height 0.4s,
    opacity 0.4s,
    margin 0.4s;
}
.kk.show {
  max-height: 50px;
  opacity: 1;
  margin-top: 10px;
}
.exrow {
  display: flex;
  gap: 12px;
  padding: 6px 18px 4px;
}
.ex {
  flex: 1;
  min-height: 72px;
  border-radius: 36px;
  background: var(--blue);
  box-shadow: 0 7px 0 #1b86c8;
  color: #fff;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 20px;
  font-size: 20px;
  font-weight: 700;
  text-align: left;
  line-height: 1.2;
}
.ic {
  font-size: 36px;
}
.ex:active,
.kkbtn:active {
  transform: translateY(5px);
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.25);
}
.kkbtn {
  width: 72px;
  min-height: 72px;
  border-radius: 36px;
  background: var(--yellow);
  box-shadow: 0 7px 0 #d9a900;
  font-size: 24px;
  font-weight: 900;
  color: var(--ink);
  flex: none;
}
.navrow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 18px 16px;
  gap: 8px;
}
.bigbtn.alt {
  background: var(--purple);
  box-shadow: 0 8px 0 #4528b8;
}
.bigbtn[disabled] {
  opacity: 0.35;
  pointer-events: none;
}
.playbtn {
  background: linear-gradient(180deg, #ff8a5b, #ff4e8a);
  box-shadow: 0 8px 0 #c22a66;
  width: 96px;
  animation: pulse 1s ease-in-out infinite;
}
</style>
