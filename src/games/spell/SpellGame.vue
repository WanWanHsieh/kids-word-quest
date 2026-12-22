<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { GameProps, GameResult } from '@/types/game'
import type { Word } from '@/types/content'
import { useSpeech } from '@/composables/useSpeech'
import { burstFrom } from '@/composables/useBurst'
import { useFrame } from '@/composables/useFrame'
import { sfx } from '@/lib/sfx'
import { cardColor } from '@/lib/palette'
import { shuffle } from '@/lib/random'
import BoboMascot from '@/components/BoboMascot.vue'
import WordPicture from '@/components/WordPicture.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'
import { buildPuzzle, nextSlot, type Puzzle } from './puzzle'

// 拼字挑戰：看圖聽音，點字母塊依序填進格子。點錯只搖一下，不扣分；卡住可以按提示。
const props = defineProps<GameProps>()
const emit = defineEmits<{ finish: [result: GameResult]; exit: [] }>()
const speech = useSpeech()
const frame = useFrame()

const order = ref<Word[]>([])
const at = ref(0)
const solved = ref(0)
const puzzle = ref<Puzzle>({ slots: [], tiles: [] })
const filled = ref(0)
const used = ref<Set<number>>(new Set())
const shakeId = ref(-1)
const hintId = ref(-1)
const done = ref(false)
/** 字母塊進場動畫播完後拿掉，搖晃或提示結束時才不會重播進場 */
const entering = ref(true)
const intro = ref(true)
const mood = ref<'idle' | 'jump' | 'dance'>('idle')
const missed = new Set<string>()
let leaving = false

const word = computed(() => order.value[at.value])
const color = computed(() => cardColor(props.words.findIndex((w) => w.id === word.value?.id)))
const cursor = computed(() => nextSlot(puzzle.value.slots, filled.value))
/** 每一格顯示的字：先填好的直接顯示，字母格要拼到才顯示 */
const shown = computed(() => {
  let k = 0
  return puzzle.value.slots.map((s) => {
    if (s.fixed) return s.char
    return k++ < filled.value ? s.char : ''
  })
})
/** 依空格分成一行一個字；格子寬度看最長的那個字，太長就讓字自己換行 */
const groups = computed(() => {
  const out: number[][] = [[]]
  puzzle.value.slots.forEach((s, i) => {
    if (s.char === ' ') out.push([])
    else out[out.length - 1]!.push(i)
  })
  return out.filter((g) => g.length > 0)
})
const slotWidth = computed(() => {
  const longest = Math.max(1, ...groups.value.map((g) => g.length))
  const room = Math.min(frame.value.width, 560) - 36
  return Math.max(32, Math.min(50, Math.floor(room / longest) - 5))
})
const canSpeak = computed(() => speech.status.value === 'available')

const timers: number[] = []
const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms))

function say(): void {
  if (word.value && canSpeak.value) void speech.speak(word.value.en)
}

function startWord(): void {
  const w = word.value
  if (!w) return
  puzzle.value = buildPuzzle(w.en)
  filled.value = 0
  used.value = new Set()
  hintId.value = -1
  done.value = false
  entering.value = true
  later(() => (entering.value = false), 900)
  mood.value = 'jump'
  later(() => (mood.value = 'idle'), 800)
  later(say, 400)
}

function tap(tileId: number, char: string, ev: Event): void {
  if (done.value || intro.value || used.value.has(tileId)) return
  const slot = puzzle.value.slots[cursor.value]
  if (!slot) return
  if (char === slot.char) {
    sfx.pop()
    used.value = new Set([...used.value, tileId])
    filled.value++
    hintId.value = -1
    if (cursor.value < 0) complete()
  } else {
    if (word.value) missed.add(word.value.id)
    sfx.no()
    shakeId.value = -1
    requestAnimationFrame(() => (shakeId.value = tileId))
    ;(ev.currentTarget as HTMLElement).blur()
  }
}

function hint(): void {
  if (done.value || intro.value) return
  const slot = puzzle.value.slots[cursor.value]
  const tile = puzzle.value.tiles.find((t) => !used.value.has(t.id) && t.char === slot?.char)
  if (!tile) return
  if (word.value) missed.add(word.value.id)
  sfx.tap()
  hintId.value = tile.id
  say()
}

const slotsEl = ref<HTMLElement | null>(null)
function complete(): void {
  done.value = true
  solved.value++
  sfx.ok()
  burstFrom(slotsEl.value, 22)
  mood.value = 'dance'
  later(say, 300)
  later(() => {
    if (leaving) return
    mood.value = 'idle'
    if (at.value + 1 >= order.value.length) {
      emit('finish', { total: order.value.length, mistakes: [...missed] })
    } else {
      at.value++
      startWord()
    }
  }, 1900)
}

function exit(): void {
  leaving = true
  timers.forEach((t) => clearTimeout(t))
  speech.stop()
  emit('exit')
}

onMounted(() => {
  order.value = shuffle(props.words)
  sfx.win()
  later(() => {
    intro.value = false
    startWord()
  }, 1500)
})
onBeforeUnmount(() => {
  timers.forEach((t) => clearTimeout(t))
  speech.stop()
})
</script>

<template>
  <section class="screen spell">
    <div class="topbar">
      <button class="iconbtn" aria-label="回地圖" @click="exit">🗺️</button>
      <div class="prog" :aria-label="`拼對 ${solved} 個字，共 ${order.length} 個`">
        <span v-for="(_, i) in order" :key="i" class="pslot" :class="{ on: i < solved }">👑</span>
      </div>
      <span class="spacer" />
    </div>

    <Transition name="intro">
      <div v-if="intro" class="intro" role="status">
        <span class="crown" aria-hidden="true">👑</span>
        <span class="intro-title"
          ><ZhuyinText text="拼字挑戰！" zy="ㄆㄧㄣ ㄗˋ ㄊㄧㄠˇ ㄓㄢˋ"
        /></span>
      </div>
    </Transition>

    <template v-if="!intro && word">
      <div :key="at" class="clue">
        <div class="blob" :style="{ background: color }"><WordPicture :pic="word.pic" /></div>
        <div class="zhrow">
          <span class="zh"><ZhuyinText :text="word.zh" :zy="word.zy" /></span>
          <button v-if="canSpeak" class="hear" aria-label="再聽一次" @click="(sfx.pop(), say())">
            🔊
          </button>
        </div>
      </div>

      <div
        ref="slotsEl"
        class="slots"
        :class="{ done }"
        :style="{ '--w': `${slotWidth}px` }"
        :aria-label="`已經拼出 ${shown.join('')}`"
      >
        <span v-for="(g, gi) in groups" :key="`${at}-g${gi}`" class="word-line">
          <span
            v-for="i in g"
            :key="`${at}-${i}`"
            class="slot"
            :class="{
              fixed: puzzle.slots[i]?.fixed,
              cur: i === cursor && !done,
              got: !puzzle.slots[i]?.fixed && shown[i],
            }"
            >{{ shown[i] }}</span
          >
        </span>
      </div>

      <div class="tiles">
        <button
          v-for="t in puzzle.tiles"
          :key="`${at}-${t.id}`"
          class="tile"
          :class="{
            entering,
            used: used.has(t.id),
            shake: shakeId === t.id,
            hint: hintId === t.id,
          }"
          :aria-label="`字母 ${t.char}`"
          :disabled="used.has(t.id)"
          @click="tap(t.id, t.char, $event)"
          @animationend="shakeId === t.id && (shakeId = -1)"
        >
          {{ t.char }}
        </button>
      </div>

      <div class="foot">
        <BoboMascot :mood="mood" />
        <button class="hintbtn" aria-label="提示下一個字母" @click="hint">💡</button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.spell {
  overflow-x: hidden;
  overflow-y: auto;
  background: linear-gradient(180deg, #b8f0ff, #c9b8ff 55%, #ffb3d9);
}
.prog {
  display: flex;
  gap: 6px;
  flex: 1;
  justify-content: center;
}
.spacer {
  width: 64px;
}
.pslot {
  font-size: 30px;
  filter: grayscale(1) opacity(0.35);
  transition: 0.3s;
}
.pslot.on {
  filter: none;
  animation: star-pop 0.6s cubic-bezier(0.3, 1.8, 0.5, 1);
}

.intro {
  position: absolute;
  inset: 0;
  z-index: 5;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.crown {
  font-size: 110px;
  animation: crown-in 0.8s cubic-bezier(0.3, 1.6, 0.5, 1);
}
.intro-title {
  font-size: clamp(36px, 11cqw, 60px);
  font-weight: 900;
  color: #fff;
  text-shadow: 0 4px 0 rgba(43, 27, 94, 0.45);
  --zy-size: 0.4em;
}
.intro-leave-active {
  transition:
    opacity 0.3s,
    transform 0.3s;
}
.intro-leave-to {
  opacity: 0;
  transform: scale(1.3);
}
@keyframes crown-in {
  from {
    transform: translateY(-200px) rotate(-30deg) scale(0.4);
  }
}

.clue {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding-top: 6px;
  animation: clue-in 0.5s cubic-bezier(0.3, 1.5, 0.5, 1);
}
@keyframes clue-in {
  from {
    transform: scale(0.6);
    opacity: 0;
  }
}
.blob {
  --pic-size: clamp(70px, 22cqw, 110px);
  width: clamp(130px, 38cqw, 190px);
  aspect-ratio: 1;
  border-radius: 46% 54% 48% 52% / 54% 46% 54% 46%;
  display: grid;
  place-items: center;
  box-shadow: 0 8px 0 rgba(43, 27, 94, 0.18);
}
.zhrow {
  display: flex;
  align-items: center;
  gap: 12px;
}
.zh {
  background: #fff;
  color: var(--ink);
  font-size: 26px;
  font-weight: 800;
  padding: 4px 18px;
  border-radius: 99px;
  --zy-size: 0.5em;
}
.hear {
  width: 58px;
  height: 52px;
  border-radius: 20px;
  background: var(--orange);
  box-shadow: 0 5px 0 #c97f00;
  font-size: 28px;
}
.hear:active {
  transform: translateY(4px);
  box-shadow: 0 1px 0 #c97f00;
}

.slots {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 16px 12px 6px;
}
.word-line {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 5px;
}
.slot {
  width: var(--w);
  height: calc(var(--w) * 1.25);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.55);
  border-bottom: 4px solid rgba(43, 27, 94, 0.35);
  display: grid;
  place-items: center;
  font-size: calc(var(--w) * 0.72);
  font-weight: 900;
  color: var(--ink);
  line-height: 1;
}
.slot.fixed {
  background: none;
  border-bottom-color: transparent;
}
.slot.cur {
  background: #fff;
  border-bottom-color: var(--pink);
  animation: pulse 1.1s ease-in-out infinite;
}
.slot.got {
  background: #fff;
  border-bottom-color: var(--green);
  animation: star-pop 0.35s cubic-bezier(0.3, 1.8, 0.5, 1);
}
.slots.done .slot {
  background: var(--green);
  color: #fff;
  border-bottom-color: #22a862;
  animation: hop 0.5s ease-in-out;
}
@keyframes hop {
  50% {
    transform: translateY(-12px);
  }
}

.tiles {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  padding: 12px 14px 0;
}
.tile {
  width: 56px;
  height: 60px;
  border-radius: 18px;
  background: var(--yellow);
  box-shadow: 0 6px 0 #d9a800;
  font-size: 34px;
  font-weight: 900;
  color: var(--ink);
  line-height: 1;
}
.tile.entering {
  animation: choice-in 0.45s cubic-bezier(0.3, 1.5, 0.5, 1) backwards;
}
.tile:active {
  transform: translateY(5px);
  box-shadow: 0 1px 0 #d9a800;
}
.tile.used {
  visibility: hidden;
}
.tile.shake {
  animation: shake 0.45s;
  background: #ffb3b3;
}
.tile.hint {
  background: #fff;
  outline: 5px solid var(--pink);
  animation: pulse 0.8s ease-in-out infinite;
}
@keyframes choice-in {
  from {
    transform: translateY(80px) scale(0.5);
    opacity: 0;
  }
}

.foot {
  margin-top: auto;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  padding: 0 22px 20px;
}
.hintbtn {
  width: 72px;
  height: 66px;
  border-radius: 24px;
  background: #fff;
  box-shadow: 0 6px 0 rgba(43, 27, 94, 0.25);
  font-size: 34px;
}
.hintbtn:active {
  transform: translateY(5px);
  box-shadow: 0 1px 0 rgba(43, 27, 94, 0.25);
}
</style>
