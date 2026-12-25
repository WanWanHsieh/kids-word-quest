<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Word } from '@/types/content'
import { useUnit } from '@/composables/useUnit'
import { useSpeech } from '@/composables/useSpeech'
import { burstFrom } from '@/composables/useBurst'
import { useFrame } from '@/composables/useFrame'
import { useProgressStore } from '@/stores/progress'
import { sfx } from '@/lib/sfx'
import { shuffle } from '@/lib/random'
import { CHALLENGE_TRIES, isSpelled, KEYS } from '@/lib/challenge'
import { buildPuzzle, type Slot, wordLines } from '@/games/spell/puzzle'
import BoboMascot from '@/components/BoboMascot.vue'
import BoboDialog, { type DialogLine } from '@/components/BoboDialog.vue'
import WordPicture from '@/components/WordPicture.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'

// 困難拼字挑戰：過關後才能玩。沒有字母塊，看圖聽音自己打出整個字；
// 每個字可以試 3 次，都錯就秀出答案、這個字進複習島。整關全對拿 👑 和 1 顆星
const props = defineProps<{ bookId: string; unitId: string }>()
const { unit, goMap } = useUnit(
  () => props.bookId,
  () => props.unitId,
)
const progress = useProgressStore()
const speech = useSpeech()
const frame = useFrame()

const order = ref<Word[]>([])
const at = ref(0)
const solved = ref(0)
const slots = ref<Slot[]>([])
const typed = ref<string[]>([])
const tries = ref(0)
/** 這個字的結果：拼對了、或 3 次都錯秀出答案 */
/** wrong：剛拼錯、格子還在搖，這段時間不能打字或再按 ✓（不然連按 Enter 會一次用完 3 次） */
const state = ref<'typing' | 'wrong' | 'right' | 'reveal'>('typing')
const shaking = ref(false)
const intro = ref(true)
const finished = ref(false)
const gained = ref(0)
const mood = ref<'idle' | 'jump' | 'dance'>('idle')
const missed = ref<string[]>([])
let leaving = false

const word = computed(() => order.value[at.value])
const letterCount = computed(() => slots.value.filter((s) => !s.fixed).length)
const full = computed(() => typed.value.length === letterCount.value)
const canSpeak = computed(() => speech.status.value === 'available')
const missedWords = computed(() =>
  missed.value.map((id) => order.value.find((w) => w.id === id)).filter((w): w is Word => !!w),
)

const dialogLines = computed<DialogLine[]>(() => {
  if (state.value === 'right') return [{ text: '答對了！', zy: 'ㄉㄚˊ ㄉㄨㄟˋ ˙ㄌㄜ' }]
  if (state.value === 'reveal') return [{ text: '答案在這裡！', zy: 'ㄉㄚˊ ㄢˋ ㄗㄞˋ ㄓㄜˋ ㄌㄧˇ' }]
  if (tries.value > 0) return [{ text: '再試一次！', zy: 'ㄗㄞˋ ㄕˋ ㄧˊ ㄘˋ' }]
  return [{ text: '自己拼拼看！', zy: 'ㄗˋ ㄐㄧˇ ㄆㄧㄣ ㄆㄧㄣ ㄎㄢˋ' }]
})

/** 每一格顯示的字：先填好的直接顯示；字母格顯示打的字，答對或秀答案時顯示正確拼法 */
const shown = computed(() => {
  let k = 0
  return slots.value.map((s) => {
    if (s.fixed) return s.char
    const i = k++
    return state.value === 'typing' || state.value === 'wrong' ? (typed.value[i] ?? '') : s.char
  })
})
/** 下一個要打的格子 */
const cursor = computed(() => {
  let k = 0
  for (let i = 0; i < slots.value.length; i++) {
    if (slots.value[i]!.fixed) continue
    if (k === typed.value.length) return i
    k++
  }
  return -1
})
/** 一排格子能用的寬度 */
const room = computed(() => Math.min(frame.value.width, 560) - 36)
/** 併行時格子至少 30px，加上間距 6px */
const groups = computed(() => wordLines(slots.value, Math.floor(room.value / 36)))
const longest = computed(() => Math.max(1, ...groups.value.map((g) => g.length)))
/** 很長的字（refrigerator）格子靠近一點，在手機上才排得進同一行 */
const slotGap = computed(() => (longest.value > 9 ? 3 : 6))
const slotWidth = computed(() => {
  const fit = Math.floor((room.value + slotGap.value) / longest.value) - slotGap.value
  return Math.max(20, Math.min(46, fit))
})

const timers: number[] = []
const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms))

function say(): void {
  if (word.value && canSpeak.value) void speech.speak(word.value.en)
}

function startWord(): void {
  const w = word.value
  if (!w) return
  slots.value = buildPuzzle(w.en).slots
  typed.value = []
  tries.value = 0
  state.value = 'typing'
  mood.value = 'jump'
  later(() => (mood.value = 'idle'), 800)
  later(say, 400)
}

const playing = () => !intro.value && !finished.value && state.value === 'typing'

function press(c: string): void {
  if (!playing() || full.value) return
  sfx.tap()
  typed.value = [...typed.value, c]
}

function back(): void {
  if (!playing() || typed.value.length === 0) return
  sfx.tap()
  typed.value = typed.value.slice(0, -1)
}

const slotsEl = ref<HTMLElement | null>(null)
function check(): void {
  if (!playing() || !full.value || !word.value) return
  if (isSpelled(slots.value, typed.value)) {
    state.value = 'right'
    solved.value++
    sfx.ok()
    burstFrom(slotsEl.value, 22)
    mood.value = 'dance'
    later(say, 300)
    later(nextWord, 1900)
    return
  }
  tries.value++
  sfx.no()
  shaking.value = false
  requestAnimationFrame(() => (shaking.value = true))
  if (tries.value >= CHALLENGE_TRIES) {
    missed.value = [...missed.value, word.value.id]
    state.value = 'reveal'
    later(say, 500)
    later(nextWord, 3200)
  } else {
    state.value = 'wrong'
    later(() => {
      if (state.value !== 'wrong') return
      typed.value = []
      state.value = 'typing'
      say()
    }, 700)
  }
}

function nextWord(): void {
  if (leaving) return
  mood.value = 'idle'
  if (at.value + 1 < order.value.length) {
    at.value++
    startWord()
    return
  }
  gained.value = progress.completeChallenge(props.bookId, props.unitId, missed.value)
  finished.value = true
  sfx.win()
  if (gained.value) later(() => sfx.star(2), 900)
}

/** 平板接實體鍵盤或電腦也能直接打字 */
function onKey(e: KeyboardEvent): void {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  // 按住不放會一直重複送出，不算
  if (e.repeat) {
    e.preventDefault()
    return
  }
  if (/^[a-z]$/i.test(e.key)) press(e.key.toLowerCase())
  else if (e.key === 'Backspace') back()
  else if (e.key === 'Enter') check()
  // 空白鍵會按到目前有焦點的字母鍵、多打一個字，擋掉
  else if (e.key !== ' ') return
  e.preventDefault()
}

function exit(): void {
  leaving = true
  timers.forEach((t) => clearTimeout(t))
  speech.stop()
  goMap()
}

onMounted(() => {
  const u = unit.value
  // 沒過關（或網址打錯）不能挑戰
  if (!u || !(progress.recordsOf(props.bookId)[props.unitId]?.stars ?? 0)) {
    goMap()
    return
  }
  order.value = shuffle(u.words)
  window.addEventListener('keydown', onKey)
  sfx.win()
  later(() => {
    intro.value = false
    startWord()
  }, 1500)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  timers.forEach((t) => clearTimeout(t))
  speech.stop()
})
</script>

<template>
  <section class="screen challenge bg-lav" :class="{ many: slots.length > 6 }">
    <div class="game-head col">
      <div class="violet-bar">
        <button class="round-btn" aria-label="回地圖" @click="exit">←</button>
        <span class="ttl"
          ><ZhuyinText text="拼字大挑戰" zy="ㄆㄧㄣ ㄗˋ ㄉㄚˋ ㄊㄧㄠˇ ㄓㄢˋ"
        /></span>
        <span class="head-spacer" />
      </div>
    </div>

    <Transition name="intro">
      <div v-if="intro" class="intro" role="status">
        <span class="fire" aria-hidden="true">🔥</span>
        <span class="intro-title wine-bar no-scallop"
          ><ZhuyinText text="拼字大挑戰！" zy="ㄆㄧㄣ ㄗˋ ㄉㄚˋ ㄊㄧㄠˇ ㄓㄢˋ"
        /></span>
      </div>
    </Transition>

    <!-- 結果 -->
    <div v-if="finished" class="result col">
      <template v-if="missed.length === 0">
        <span class="big-crown" aria-hidden="true">👑</span>
        <h1 class="headline wine-bar no-scallop">
          <ZhuyinText text="挑戰成功！" zy="ㄊㄧㄠˇ ㄓㄢˋ ㄔㄥˊ ㄍㄨㄥ" />
        </h1>
        <div v-if="gained" class="plus-star" :aria-label="`多拿到 ${gained} 顆星星`">
          ⭐ <b>+{{ gained }}</b>
        </div>
      </template>
      <template v-else>
        <BoboMascot class="result-bobo" size="big" mood="jump" />
        <h1 class="headline wine-bar no-scallop">
          <ZhuyinText text="差一點點！" zy="ㄔㄚ ㄧˋ ㄉㄧㄢˇ ㄉㄧㄢˇ" />
        </h1>
        <div class="sum card-frame">
          <div class="wine-bar">
            <ZhuyinText text="去複習島練練" zy="ㄑㄩˋ ㄈㄨˋ ㄒㄧˊ ㄉㄠˇ ㄌㄧㄢˋ ㄌㄧㄢˋ" />
          </div>
          <div class="mint chips">
            <span v-for="w in missedWords" :key="w.id" class="chip">{{ w.en }}</span>
          </div>
        </div>
      </template>
      <button class="btn btn-primary back-btn" @click="exit">
        <ZhuyinText text="回地圖" zy="ㄏㄨㄟˊ ㄉㄧˋ ㄊㄨˊ" />
      </button>
    </div>

    <template v-else-if="!intro && word">
      <div class="prog" :aria-label="`拼對 ${solved} 個字，共 ${order.length} 個`">
        <span v-for="(_, i) in order" :key="i" class="pslot" :class="{ on: i < solved }">👑</span>
      </div>

      <div :key="at" class="target col">
        <div class="pic2 pic-blob" aria-hidden="true"><WordPicture :pic="word.pic" /></div>
        <div class="meaning"><ZhuyinText wrap :text="word.zh" :zy="word.zy" /></div>
        <button
          v-if="canSpeak"
          class="round-btn sky say"
          aria-label="再聽一次"
          @click="(sfx.pop(), say())"
        >
          🔊
        </button>
      </div>

      <div class="tries" :aria-label="`還可以試 ${CHALLENGE_TRIES - tries} 次`">
        <span v-for="i in CHALLENGE_TRIES" :key="i" :class="{ off: i <= tries }">❤️</span>
      </div>

      <div
        ref="slotsEl"
        class="slots"
        :class="{ right: state === 'right', reveal: state === 'reveal', shake: shaking }"
        :style="{ '--w': `${slotWidth}px`, '--g': `${slotGap}px` }"
        :aria-label="`已經打了 ${typed.join('')}`"
        @animationend="shaking = false"
      >
        <span v-for="(g, gi) in groups" :key="`${at}-g${gi}`" class="word-line">
          <span
            v-for="i in g"
            :key="`${at}-${i}`"
            class="slot"
            :class="{
              fixed: slots[i]?.fixed,
              space: slots[i]?.char === ' ',
              cur: i === cursor && state === 'typing',
              got: !slots[i]?.fixed && shown[i],
            }"
            >{{ shown[i] }}</span
          >
        </span>
      </div>

      <div class="keys" role="group" aria-label="字母鍵盤">
        <button
          v-for="k in KEYS"
          :key="k"
          class="key"
          :aria-label="`字母 ${k}`"
          :disabled="state !== 'typing'"
          @click="press(k)"
        >
          {{ k }}
        </button>
        <button
          class="key wide del"
          aria-label="刪掉一個字母"
          :disabled="state !== 'typing' || typed.length === 0"
          @click="back"
        >
          ⌫
        </button>
        <button
          class="key wide ok"
          :class="{ ready: full && state === 'typing' }"
          aria-label="拼好了"
          :disabled="state !== 'typing' || !full"
          @click="check"
        >
          ✓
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
.challenge {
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
  margin-top: 10px;
  min-height: 40px;
  max-width: calc(100% - 36px);
  padding: 0 14px;
  align-items: center;
  border-radius: var(--radius-pill);
  background: var(--surface);
  box-shadow: inset 0 0 0 3px var(--surface-hi);
}
.pslot {
  font-size: 24px;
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
.fire {
  font-size: 110px;
  animation: fire-in 0.8s cubic-bezier(0.3, 1.6, 0.5, 1);
}
.intro-title {
  padding: 4px 34px;
  border-radius: var(--radius-pill);
  font-size: clamp(30px, 8.5cqw, 42px);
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
@keyframes fire-in {
  from {
    transform: translateY(200px) scale(0.4);
  }
}

.target {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  width: calc(100% - 40px);
  margin-top: 12px;
  padding: 10px 14px 10px 10px;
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
  --pic-size: 56px;
  flex: none;
  width: 88px;
  height: 88px;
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
  font-size: 34px;
  line-height: 1.2;
  --zy-size: 0.5em;
}
.say {
  flex: none;
}

.tries {
  display: flex;
  justify-content: center;
  gap: 6px;
  padding-top: 10px;
  font-size: 20px;
  line-height: 1;
}
.tries .off {
  filter: grayscale(1) opacity(0.3);
}

.slots {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 28px 12px 4px;
}
.slots.shake {
  animation: shake 0.45s;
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
  border-radius: 14px;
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
.slot.fixed,
.slot.got {
  background: var(--surface-hi);
  box-shadow:
    inset 0 0 0 3px var(--line),
    0 4px 0 rgba(0, 0, 0, 0.08);
}
.slot.got {
  animation: star-pop 0.35s cubic-bezier(0.3, 1.8, 0.5, 1);
}
/* 輪到這一格：橘框 + 上方一個會跳的橘色三角形 */
.slot.cur {
  box-shadow: inset 0 0 0 4px var(--orange);
  animation: pulse 1.1s ease-in-out infinite;
}
.slot.cur::after {
  content: '';
  position: absolute;
  top: -20px;
  left: 50%;
  margin-left: -9px;
  border: 9px solid transparent;
  border-top: 12px solid var(--orange);
  border-bottom: 0;
}
.slots.right .slot {
  background: var(--leaf);
  box-shadow: 0 4px 0 var(--leaf-deep);
  animation: hop 0.5s ease-in-out;
}
/* 秀答案：黃底 + 白框，跟答對的綠色分開 */
.slots.reveal .slot {
  background: var(--sun);
  box-shadow:
    inset 0 0 0 3px var(--surface-hi),
    0 4px 0 rgba(0, 0, 0, 0.1);
}
@keyframes hop {
  50% {
    transform: translateY(-12px);
  }
}

/* a～z 照順序，一排 7 個；最後一排放刪除和確定 */
.keys {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 7px;
  align-self: center;
  width: calc(100% - 28px);
  max-width: 420px;
  margin-top: 18px;
}
.key {
  height: 50px;
  border-radius: 16px;
  background: var(--surface);
  box-shadow: 0 5px 0 rgba(0, 0, 0, 0.1);
  font-size: 28px;
  font-weight: 800;
  color: var(--text);
  line-height: 1;
}
.key:active:not(:disabled) {
  transform: translateY(4px);
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.1);
}
.key:disabled {
  opacity: 0.45;
}
.key.wide {
  grid-column: span 1;
}
.key.del {
  background: var(--peach);
}
.key.ok {
  background: var(--surface-2);
}
.key.ok.ready {
  background: var(--leaf);
  box-shadow:
    0 0 0 3px var(--surface-hi),
    0 5px 0 var(--leaf-deep);
  animation: pulse 1s ease-in-out infinite;
}

.dlg-wrap {
  margin-top: auto;
  /* 上面留給啵啵站的高度，才不會蓋到 ✓ 鍵 */
  padding: 78px 20px 20px;
}
.challenge .dlg-bobo {
  width: 64px;
  height: 74px;
}

.result {
  flex: 1;
  justify-content: center;
  gap: 18px;
  padding: 20px;
  text-align: center;
}
.big-crown {
  font-size: 120px;
  line-height: 1;
  animation: fire-in 0.8s cubic-bezier(0.3, 1.6, 0.5, 1);
}
.headline {
  padding: 4px 30px;
  border-radius: var(--radius-pill);
  font-size: 36px;
  --zy-size: 0.45em;
}
.plus-star {
  font-size: 44px;
  animation: star-pop 0.6s 0.6s cubic-bezier(0.3, 1.8, 0.5, 1) backwards;
}
.plus-star b {
  color: var(--orange-deep, var(--text));
}
.result-bobo {
  width: 120px;
}
.sum {
  width: 100%;
  max-width: 360px;
}
.sum > .wine-bar {
  font-size: 22px;
  --zy-size: 0.45em;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  padding: 12px;
}
.chip {
  padding: 4px 14px;
  border-radius: var(--radius-pill);
  background: var(--surface-hi);
  font-size: 22px;
  font-weight: 800;
}
.back-btn {
  margin-top: 10px;
}

@container (max-height: 720px) {
  .dlg-wrap {
    display: none;
  }
  .keys {
    margin: 12px 0 14px;
  }
  .key {
    height: 44px;
  }
}
/* 字很長：啵啵的對話框收起來，鍵盤才不用捲動 */
.many .dlg-wrap {
  display: none;
}
.many .slots {
  gap: 8px;
}
.many .keys {
  margin-bottom: 16px;
}
/* 手機：中文欄位留寬一點，長的字才不會一行一個字 */
@container (max-width: 500px) {
  .target {
    gap: 8px;
  }
  .meaning {
    font-size: 28px;
  }
}
/* 小手機：再省一點高度 */
@container (max-width: 500px) and (max-height: 720px) {
  .challenge .ttl {
    font-size: 20px;
  }
  .pic2 {
    --pic-size: 40px;
    width: 62px;
    height: 62px;
  }
  .meaning {
    font-size: 24px;
  }
  .challenge .say {
    width: 54px;
    height: 54px;
    font-size: 26px;
  }
  .challenge .prog {
    display: none;
  }
  .challenge .slot {
    height: calc(var(--w) * 1.15);
  }
}
</style>
