<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { GameProps, GameResult } from '@/types/game'
import type { Word } from '@/types/content'
import { useSpeech } from '@/composables/useSpeech'
import { burstFrom } from '@/composables/useBurst'
import { useFrame } from '@/composables/useFrame'
import { sfx } from '@/lib/sfx'
import { shuffle } from '@/lib/random'
import BoboMascot from '@/components/BoboMascot.vue'
import BoboDialog, { type DialogLine } from '@/components/BoboDialog.vue'
import WordPicture from '@/components/WordPicture.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'
import { buildPuzzle, nextSlot, type Puzzle, wordLines } from './puzzle'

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
// 啵啵的話跟著目前狀態走（只是顯示）
const dialogLines = computed<DialogLine[]>(() =>
  done.value
    ? [{ text: '答對了！', zy: 'ㄉㄚˊ ㄉㄨㄟˋ ˙ㄌㄜ' }]
    : [{ text: '拼出來吧！', zy: 'ㄆㄧㄣ ㄔㄨ ㄌㄞˊ ˙ㄅㄚ' }],
)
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
/** 一排格子能用的寬度 */
const room = computed(() => Math.min(frame.value.width, 560) - 36)
/** 併行時格子至少 32px，加上間距 6px */
const groups = computed(() => wordLines(puzzle.value.slots, Math.floor(room.value / 38)))
const longest = computed(() => Math.max(1, ...groups.value.map((g) => g.length)))
/** 很長的字（refrigerator）格子靠近一點，在手機上才排得進同一行 */
const slotGap = computed(() => (longest.value > 9 ? 3 : 6))
const slotWidth = computed(() => {
  const fit = Math.floor((room.value + slotGap.value) / longest.value) - slotGap.value
  return Math.max(20, Math.min(50, fit))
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
  <section class="screen spell bg-lav" :class="{ many: puzzle.tiles.length > 6 }">
    <div class="game-head col">
      <div class="violet-bar">
        <button class="round-btn" aria-label="回地圖" @click="exit">←</button>
        <span class="ttl"><ZhuyinText text="拼字挑戰" zy="ㄆㄧㄣ ㄗˋ ㄊㄧㄠˇ ㄓㄢˋ" /></span>
        <span class="head-spacer" />
      </div>
    </div>

    <div class="prog" :aria-label="`拼對 ${solved} 個字，共 ${order.length} 個`">
      <span v-for="(_, i) in order" :key="i" class="pslot" :class="{ on: i < solved }">👑</span>
    </div>

    <Transition name="intro">
      <div v-if="intro" class="intro" role="status">
        <span class="crown" aria-hidden="true">👑</span>
        <span class="intro-title wine-bar no-scallop"
          ><ZhuyinText text="拼字挑戰！" zy="ㄆㄧㄣ ㄗˋ ㄊㄧㄠˇ ㄓㄢˋ"
        /></span>
      </div>
    </Transition>

    <template v-if="!intro && word">
      <div :key="at" class="target col">
        <div class="pic2 pic-blob" aria-hidden="true"><WordPicture :pic="word.pic" /></div>
        <div class="meaning"><ZhuyinText wrap :text="word.zh" :zy="word.zy" /></div>
      </div>

      <div
        ref="slotsEl"
        class="slots"
        :class="{ done }"
        :style="{ '--w': `${slotWidth}px`, '--g': `${slotGap}px` }"
        :aria-label="`已經拼出 ${shown.join('')}`"
      >
        <span v-for="(g, gi) in groups" :key="`${at}-g${gi}`" class="word-line">
          <span
            v-for="i in g"
            :key="`${at}-${i}`"
            class="slot"
            :class="{
              fixed: puzzle.slots[i]?.fixed,
              space: puzzle.slots[i]?.char === ' ',
              cur: i === cursor && !done,
              got: !puzzle.slots[i]?.fixed && shown[i],
            }"
            >{{ shown[i] }}</span
          >
        </span>
      </div>

      <div class="tiles col">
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

      <div class="tools">
        <button class="round-btn" aria-label="提示下一個字母" @click="hint">💡</button>
        <button
          v-if="canSpeak"
          class="round-btn sky"
          aria-label="再聽一次"
          @click="(sfx.pop(), say())"
        >
          🔊
        </button>
      </div>

      <div class="dlg-wrap col">
        <BoboDialog :lines="dialogLines">
          <template #mascot><BoboMascot class="dlg-bobo" :mood="mood" /></template>
        </BoboDialog>
      </div>
    </template>
  </section>
</template>

<style scoped>
.spell {
  overflow-x: hidden;
  overflow-y: auto;
}
.head-spacer {
  flex: 0 1 64px;
  min-width: 0;
}
.prog {
  align-self: center;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px;
  margin-top: 14px;
  min-height: 44px;
  max-width: calc(100% - 36px);
  padding: 0 14px;
  align-items: center;
  border-radius: var(--radius-pill);
  background: var(--surface);
  box-shadow: inset 0 0 0 3px var(--surface-hi);
}
.pslot {
  font-size: 26px;
  line-height: 1;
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
  gap: 14px;
}
.crown {
  font-size: 110px;
  animation: crown-in 0.8s cubic-bezier(0.3, 1.6, 0.5, 1);
}
.intro-title {
  padding: 4px 34px;
  border-radius: var(--radius-pill);
  font-size: clamp(32px, 9cqw, 44px);
  white-space: nowrap;
  box-shadow:
    0 6px 0 rgba(0, 0, 0, 0.12),
    0 0 0 4px var(--surface-hi);
  --zy-size: 0.45em;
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

.target {
  display: flex;
  align-items: center;
  gap: 18px;
  width: calc(100% - 40px);
  margin-top: 16px;
  padding: 12px 18px 12px 12px;
  border-radius: var(--radius-card);
  background: var(--surface);
  box-shadow: 0 6px 0 rgba(0, 0, 0, 0.08);
  animation: clue-in 0.5s cubic-bezier(0.3, 1.5, 0.5, 1);
}
@keyframes clue-in {
  from {
    transform: scale(0.8);
    opacity: 0;
  }
}
.pic2 {
  --pic-size: 64px;
  flex: none;
  width: 104px;
  height: 104px;
  display: grid;
  place-items: center;
  background:
    radial-gradient(var(--surface-hi) 3px, transparent 3.5px) 0 0 / 22px 22px,
    var(--surface-mint);
}
.meaning {
  flex: 1;
  min-width: 0;
  text-align: center;
  font-size: 38px;
  line-height: 1.2;
  --zy-size: 0.5em;
}

.slots {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 36px 12px 6px;
}
.word-line {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--g);
}
.slot {
  position: relative;
  width: var(--w);
  height: calc(var(--w) * 1.3);
  border-radius: 16px;
  background: var(--surface-2);
  box-shadow: inset 0 0 0 3px var(--line);
  display: grid;
  place-items: center;
  font-size: calc(var(--w) * 0.72);
  font-weight: 800;
  color: var(--text);
  line-height: 1;
}
/* 併成一行的片語：字和字中間只留一個空 */
.slot.space {
  visibility: hidden;
  width: calc(var(--w) * 0.4);
}
.slot.fixed {
  background: var(--surface-hi);
  box-shadow:
    inset 0 0 0 3px var(--line),
    0 4px 0 rgba(0, 0, 0, 0.08);
}
/* 輪到這一格：橘框 + 上方一個會跳的橘色三角形 */
.slot.cur {
  box-shadow: inset 0 0 0 4px var(--orange);
  animation: pulse 1.1s ease-in-out infinite;
}
.slot.cur::after {
  content: '';
  position: absolute;
  top: -22px;
  left: 50%;
  margin-left: -10px;
  border: 10px solid transparent;
  border-top: 14px solid var(--orange);
  border-bottom: 0;
}
.slot.got {
  background: var(--surface-hi);
  box-shadow:
    inset 0 0 0 3px var(--line),
    0 4px 0 rgba(0, 0, 0, 0.08);
  animation: star-pop 0.35s cubic-bezier(0.3, 1.8, 0.5, 1);
}
.slots.done .slot {
  background: var(--leaf);
  box-shadow: 0 4px 0 var(--leaf-deep);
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
  gap: 12px;
  padding: 22px 18px 0;
}
.tile {
  width: 64px;
  height: 68px;
  border-radius: 22px;
  background: var(--surface);
  box-shadow: 0 6px 0 rgba(0, 0, 0, 0.1);
  font-size: 38px;
  font-weight: 800;
  color: var(--text);
  line-height: 1;
}
.tile.entering {
  animation: choice-in 0.45s cubic-bezier(0.3, 1.5, 0.5, 1) backwards;
}
.tile:active {
  transform: translateY(4px);
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.1);
}
.tile.used {
  visibility: hidden;
}
.tile.shake {
  animation: shake 0.45s;
  background: var(--peach);
}
/* 提示：sun 黃 + 白框 + 橘框 */
.tile.hint {
  background: var(--sun);
  box-shadow:
    0 0 0 5px var(--surface-hi),
    0 0 0 8px var(--tooltip-border);
  animation: pulse 0.8s ease-in-out infinite;
}
@keyframes choice-in {
  from {
    transform: translateY(80px) scale(0.5);
    opacity: 0;
  }
}

.tools {
  display: flex;
  justify-content: center;
  gap: 18px;
  padding-top: 22px;
}
.dlg-wrap {
  margin-top: auto;
  padding: 56px 20px 26px;
}
.spell .dlg-bobo {
  width: 72px;
  height: 83px;
}

/* 螢幕不夠高時把間距收緊，盡量不用捲動 */
@container (max-height: 800px) {
  .prog {
    margin-top: 10px;
  }
  .target {
    margin-top: 10px;
  }
  .slots {
    padding-top: 30px;
  }
  .tiles,
  .tools {
    padding-top: 16px;
  }
  .dlg-wrap {
    padding: 46px 20px 18px;
  }
}
@container (max-height: 720px) {
  .dlg-wrap {
    display: none;
  }
  .tools {
    padding-bottom: 16px;
  }
}
/* 字母很多的字（elephants、make a sandwich）：啵啵的對話框收起來，才不用捲動 */
.many .dlg-wrap {
  display: none;
}
.many .target {
  margin-top: 10px;
}
.many .slots {
  gap: 8px;
  padding-top: 28px;
}
.many .tiles {
  gap: 10px;
}
.many .tile {
  width: 60px;
  height: 62px;
  font-size: 36px;
}
.many .tools {
  padding-bottom: 16px;
}
@container (max-width: 500px) {
  .meaning {
    font-size: 32px;
  }
  .many .tiles {
    gap: 8px;
    padding-inline: 12px;
  }
  .many .tile {
    width: 52px;
    height: 56px;
    border-radius: 18px;
    font-size: 32px;
  }
}
/* 小手機：再省一點高度 */
@container (max-width: 500px) and (max-height: 720px) {
  .meaning {
    font-size: 26px;
  }
  .spell .prog {
    display: none;
  }
  .spell .pic2 {
    --pic-size: 44px;
    width: 70px;
    height: 70px;
  }
  .spell .slot {
    height: calc(var(--w) * 1.15);
  }
  .spell .tiles,
  .spell .tools {
    padding-top: 12px;
  }
  .spell .tile {
    width: 46px;
    height: 48px;
    font-size: 28px;
  }
}
</style>
