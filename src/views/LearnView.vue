<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useUnit } from '@/composables/useUnit'
import { useSpeech } from '@/composables/useSpeech'
import { burstFrom } from '@/composables/useBurst'
import { toFramePx } from '@/composables/useFrame'
import { sfx } from '@/lib/sfx'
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
  <section v-if="unit && word" class="screen learn bg-lav">
    <div class="topline col">
      <button class="round-btn" aria-label="回地圖" @click="goMap()">←</button>
      <div class="track" aria-hidden="true">
        <span
          v-for="(w, k) in words"
          :key="w.id"
          class="pdot"
          :class="{ now: k === index, past: k < index }"
        />
      </div>
      <BoboMascot class="top-mascot" :mood="mascotMood" />
    </div>

    <div class="card-wrap col">
      <div
        :key="cardKey"
        class="card card-frame"
        :class="dir === 'l' ? 'in-l' : 'in-r'"
        :style="drag ? { transform: `translateX(${drag}px) rotate(${drag / 25}deg)` } : undefined"
        @pointerdown="down"
        @pointermove="move"
        @pointerup="up"
        @pointercancel="cancel"
      >
        <div class="wine-bar">
          <ZhuyinText text="單字卡" zy="ㄉㄢ ㄗˋ ㄎㄚˇ" />
        </div>
        <div class="body">
          <div class="mint inner">
            <div ref="blob" class="blob pic-blob" :class="{ tapped }">
              <WordPicture :pic="word.pic" />
            </div>
            <div class="word" :class="{ long: word.en.length > 10 }">
              <!-- KK 放在字母正下方，跟字母對齊置中（不算右邊的喇叭） -->
              <span class="en">
                <span>{{ word.en }}</span>
                <span class="kk" :class="{ show: showKK }">[{{ word.kk }}]</span>
              </span>
              <span class="spk" aria-hidden="true">🔊</span>
            </div>
            <div v-if="word.alt" class="alt-word">( {{ word.alt }} )</div>
            <div class="zh"><ZhuyinText wrap :text="word.zh" :zy="word.zy" /></div>
          </div>
        </div>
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
      <button class="round-btn" :disabled="index === 0" aria-label="上一張" @click="go(-1)">
        ◀
      </button>
      <button
        class="btn btn-primary next"
        :class="{ playbtn: isLast }"
        :aria-label="isLast ? '去玩遊戲' : '下一張'"
        @click="go(1)"
      >
        <template v-if="isLast">
          <span aria-hidden="true">🎮</span>
          <ZhuyinText text="玩遊戲" zy="ㄨㄢˊ ㄧㄡˊ ㄒㄧˋ" />
        </template>
        <ZhuyinText v-else text="下一個" zy="ㄒㄧㄚˋ ㄧˊ ˙ㄍㄜ" />
      </button>
    </div>
  </section>
</template>

<style scoped>
/* 字很長又遇到小手機時可以往下捲，卡片才不會蓋住例句 */
.learn {
  overflow-x: hidden;
  overflow-y: auto;
}
.topline {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 18px 0;
}
.track {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  height: 48px;
  border-radius: var(--radius-pill);
  background: var(--surface);
  box-shadow: inset 0 0 0 3px var(--surface-hi);
}
.pdot {
  width: 16px;
  height: 16px;
  border-radius: var(--radius-pill);
  background: var(--line);
  transition: 0.3s var(--ease-pop);
}
.pdot.past {
  background: var(--sun);
}
.pdot.now {
  width: 44px;
  background: var(--orange);
}
.learn .top-mascot {
  width: 64px;
  height: 74px;
  margin-top: -6px;
}
.card-wrap {
  flex: 1 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px 18px 8px;
}
.card {
  width: 100%;
  max-width: 440px;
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
.body {
  padding: 22px 14px 14px;
}
.inner {
  padding: 14px 12px 16px;
  text-align: center;
}
.blob {
  /* 螢幕矮的時候圖跟著縮小，卡片才放得進去。
     cqh 是整個畫面高，iPhone 上下的安全區要另外扣掉 */
  --blob: max(
    80px,
    min(
      44cqw,
      180px,
      calc(100cqh - 530px - (env(safe-area-inset-top) + env(safe-area-inset-bottom)) / var(--s, 1))
    )
  );
  --pic-size: calc(var(--blob) * 0.56);
  width: var(--blob);
  height: var(--blob);
  margin: 0 auto;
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
  font-size: clamp(34px, 10cqw, 48px);
  font-weight: 800;
  margin: 12px 0 0;
  line-height: 1.1;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  gap: 10px;
  /* 左邊補一塊跟喇叭一樣寬的空白，英文字才會在卡片正中間（KK、中文也一樣置中） */
  padding-left: calc(0.715em + 10px);
}
/* 長單字（grandmother、police officers…）字小一點，喇叭才不會被擠到下一行 */
.word.long {
  font-size: clamp(28px, 8.4cqw, 40px);
}
.en {
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.spk {
  width: 1.3em;
  height: 1.3em;
  border-radius: 50%;
  background: var(--sky);
  display: grid;
  place-items: center;
  font-size: 0.55em;
  box-shadow: 0 3px 0 var(--sky-deep);
  /* 跟第一行字（單字）的中線對齊 */
  margin-top: 0.35em;
}
.alt-word {
  font-size: 22px;
  font-weight: 800;
  color: var(--plate-violet);
}
.zh {
  display: inline-block;
  max-width: 100%;
  margin-top: 8px;
  font-size: 32px;
  color: var(--text);
  background: var(--surface);
  box-shadow: inset 0 0 0 3px var(--surface-hi);
  border-radius: var(--radius-pill);
  text-align: center;
  /* 上下留白：三個注音疊起來、加上輕聲點，都要留在框框裡 */
  padding: 10px clamp(12px, 5cqw, 28px);
  line-height: 1.2;
  --zy-size: 0.5em;
}
.kk {
  max-height: 0;
  line-height: 1.2;
  overflow: hidden;
  opacity: 0;
  font-size: 24px;
  font-weight: 600;
  transition:
    max-height 0.4s,
    opacity 0.4s,
    margin 0.4s;
}
.kk.show {
  max-height: 50px;
  opacity: 1;
  margin-top: 4px;
}
.exrow {
  display: flex;
  gap: 12px;
  padding: 10px 18px 4px;
}
.ex {
  flex: 1;
  min-width: 0;
  min-height: 72px;
  border-radius: 36px;
  background: var(--surface);
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 20px 8px 14px;
  font-size: 20px;
  text-align: left;
  line-height: 1.2;
}
.ic {
  flex: none;
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background: var(--sky);
  display: grid;
  place-items: center;
  font-size: 24px;
}
.ex:active,
.kkbtn:active {
  transform: translateY(3px);
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.12);
}
.kkbtn {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: var(--surface);
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.12);
  font-size: 22px;
  font-weight: 800;
  flex: none;
}
.kkbtn[aria-pressed='true'] {
  background: var(--sun);
  box-shadow:
    0 0 0 4px var(--surface-hi),
    0 0 0 6px var(--tooltip-border);
}
.navrow {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 18px 20px;
}
.navrow .next {
  flex: 1;
  min-width: 0;
  font-size: 26px;
}
/* 小手機：收緊間距，盡量不用捲動 */
@container (max-height: 720px) {
  .topline {
    padding-top: 8px;
  }
  .card-wrap {
    padding: 8px 18px 4px;
  }
  .body {
    padding: 14px 10px 10px;
  }
  .inner {
    padding: 8px 10px 10px;
  }
  .word {
    margin-top: 6px;
  }
  .zh {
    font-size: 28px;
    padding-block: 6px;
  }
  .exrow {
    padding-top: 6px;
  }
  .ex {
    font-size: 18px;
    gap: 8px;
    padding: 6px 12px 6px 10px;
  }
  .ic {
    width: 38px;
    height: 38px;
    font-size: 20px;
  }
  .navrow {
    padding: 8px 18px 12px;
  }
}
.playbtn {
  animation: pulse 1s ease-in-out infinite;
}
</style>
