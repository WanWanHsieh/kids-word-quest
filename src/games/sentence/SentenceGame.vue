<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import type { GameProps, GameResult } from '@/types/game'
import { useSpeech } from '@/composables/useSpeech'
import { burstFrom } from '@/composables/useBurst'
import { sfx } from '@/lib/sfx'
import BoboMascot from '@/components/BoboMascot.vue'
import BoboDialog, { type DialogLine } from '@/components/BoboDialog.vue'
import WordPicture from '@/components/WordPicture.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'
import { bareWord, buildSentenceRounds, type SentenceRound, type SentenceTile } from './sentences'

// 句子排排看：聽一句話，把打散的字卡依順序點進格子。點錯只搖一下，同一格錯 2 次就提示。
const props = defineProps<GameProps>()
const emit = defineEmits<{ finish: [result: GameResult]; exit: [] }>()
const speech = useSpeech()

/** 同一格點錯幾次就提示 */
const HINT_AFTER = 2

const rounds = ref<SentenceRound[]>([])
const at = ref(0)
const filled = ref(0)
const used = ref<Set<number>>(new Set())
const wrong = ref(0)
const shakeId = ref(-1)
const done = ref(false)
/** 整個畫面放不下：先縮小間距，還是放不下才收起啵啵。字卡和「下一句」不用捲動、也不會被擋住 */
const tight = ref(false)
const noBuddy = ref(false)
const rootEl = ref<HTMLElement | null>(null)
/** 先照寬鬆的排，放不下才收緊；換句、排好、轉方向都要重量一次 */
let fitting = 0
async function fit(): Promise<void> {
  const mine = ++fitting
  const over = async (): Promise<boolean> => {
    await nextTick()
    const el = rootEl.value
    return !!el && el.scrollHeight > el.clientHeight
  }
  tight.value = false
  noBuddy.value = false
  const loose = await over()
  // 量到一半又要重量：交給後面那一次
  if (!loose || mine !== fitting) return
  tight.value = true
  const still = await over()
  if (mine === fitting) noBuddy.value = still
}
let resize: ResizeObserver | undefined
/** 字型晚到，字會變寬、換行，要重量 */
const onFonts = (): void => void fit()
const entering = ref(true)
const intro = ref(true)
const mood = ref<'idle' | 'jump' | 'dance'>('idle')
let left = false

const round = computed(() => rounds.value[at.value])
const solved = computed(() => at.value + (done.value ? 1 : 0))
const isLast = computed(() => at.value + 1 >= rounds.value.length)
/** 字很多的句子：手機上字卡會排成好幾行，要收掉啵啵才不會擋到 */
const isLong = computed(() => (round.value?.answer.length ?? 0) > 5)
/** 要提示的字卡（同一格錯太多次才有） */
const hintId = computed(() => {
  if (done.value || wrong.value < HINT_AFTER) return -1
  const want = round.value?.answer[filled.value]
  return round.value?.tiles.find((t) => !used.value.has(t.id) && t.text === want)?.id ?? -1
})
const dialogLines = computed<DialogLine[]>(() =>
  done.value
    ? [{ text: '跟著念一次！', zy: 'ㄍㄣ ˙ㄓㄜ ㄋㄧㄢˋ ㄧˊ ㄘˋ' }]
    : [{ text: '排成句子！', zy: 'ㄆㄞˊ ㄔㄥˊ ㄐㄩˋ ˙ㄗ' }],
)

const timers: number[] = []
const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms))

function say(): void {
  if (round.value) void speech.speak(round.value.word.ex)
}

function startRound(): void {
  filled.value = 0
  used.value = new Set()
  wrong.value = 0
  done.value = false
  void fit()
  entering.value = true
  later(() => (entering.value = false), 900)
  mood.value = 'jump'
  later(() => (mood.value = 'idle'), 800)
}

function tap(t: SentenceTile, ev: Event): void {
  const r = round.value
  if (!r || done.value || intro.value || used.value.has(t.id)) return
  if (t.text !== r.answer[filled.value]) {
    sfx.no()
    wrong.value++
    shakeId.value = -1
    requestAnimationFrame(() => (shakeId.value = t.id))
    ;(ev.currentTarget as HTMLElement).blur()
    return
  }
  used.value = new Set([...used.value, t.id])
  filled.value++
  wrong.value = 0
  if (filled.value >= r.answer.length) complete()
  else {
    sfx.pop()
    // 在點的當下就念：iPad 不讓網頁自己出聲
    void speech.speak(bareWord(t.text))
  }
}

/** 「下一句」會出現在字卡的位置：剛排好的一下下不收，免得連點直接跳過 */
const NEXT_GUARD_MS = 600
let doneAt = 0
const lineEl = ref<HTMLElement | null>(null)
const nextBtn = ref<HTMLButtonElement | null>(null)
function complete(): void {
  done.value = true
  doneAt = performance.now()
  sfx.ok()
  burstFrom(lineEl.value, 22)
  mood.value = 'dance'
  // 排好就念整句，讓小孩跟著念；念完自己按下一句，不催
  say()
  void fit()
  void nextTick(() => nextBtn.value?.focus({ preventScroll: true }))
}

function next(): void {
  if (!done.value || left || performance.now() - doneAt < NEXT_GUARD_MS) return
  sfx.pop()
  if (isLast.value) {
    left = true
    // 排錯順序不代表單字不會，不放進錯字清單
    emit('finish', { total: rounds.value.length, mistakes: [] })
    return
  }
  at.value++
  startRound()
  say()
}

function exit(): void {
  left = true
  emit('exit')
}

onMounted(() => {
  rounds.value = buildSentenceRounds(props.words)
  if (rounds.value.length === 0) {
    emit('finish', { total: 0, mistakes: [] })
    return
  }
  if (rootEl.value && typeof ResizeObserver !== 'undefined') {
    resize = new ResizeObserver(() => void fit())
    resize.observe(rootEl.value)
  }
  document.fonts?.addEventListener?.('loadingdone', onFonts)
  sfx.win()
  later(() => {
    intro.value = false
    startRound()
    later(say, 400)
  }, 1500)
})
onBeforeUnmount(() => {
  resize?.disconnect()
  document.fonts?.removeEventListener?.('loadingdone', onFonts)
  timers.forEach((t) => clearTimeout(t))
  speech.stop()
})
</script>

<template>
  <section
    ref="rootEl"
    class="screen sentence bg-lav"
    :class="{ long: isLong, tight, 'no-buddy': noBuddy }"
  >
    <div class="game-head col">
      <div class="violet-bar">
        <button class="round-btn" aria-label="回地圖" @click="exit">←</button>
        <span class="ttl"><ZhuyinText text="句子排排看" zy="ㄐㄩˋ ˙ㄗ ㄆㄞˊ ㄆㄞˊ ㄎㄢˋ" /></span>
        <span class="head-spacer" />
      </div>
    </div>

    <div class="prog" role="img" :aria-label="`排好 ${solved} 句，共 ${rounds.length} 句`">
      <span v-for="(_, i) in rounds" :key="i" class="pslot" :class="{ on: i < solved }">💬</span>
    </div>

    <Transition name="intro">
      <div v-if="intro" class="intro" role="status">
        <span class="big" aria-hidden="true">💬</span>
        <span class="intro-title wine-bar no-scallop"
          ><ZhuyinText text="句子排排看！" zy="ㄐㄩˋ ˙ㄗ ㄆㄞˊ ㄆㄞˊ ㄎㄢˋ"
        /></span>
      </div>
    </Transition>

    <template v-if="!intro && round">
      <div :key="at" class="target col">
        <div class="pic2 pic-blob" aria-hidden="true"><WordPicture :pic="round.word.pic" /></div>
        <button class="round-btn sky listen" aria-label="再聽一次" @click="say">🔊</button>
      </div>

      <div
        ref="lineEl"
        class="line col"
        :class="{ done }"
        role="group"
        :aria-label="`已經排好 ${round.answer.slice(0, filled).join(' ') || '0 個字'}`"
      >
        <span
          v-for="(a, i) in round.answer"
          :key="`${at}-${i}`"
          class="slot"
          :class="{ got: i < filled, cur: i === filled && !done }"
          lang="en"
          ><span class="txt">{{ a }}</span></span
        >
      </div>

      <!-- 排好才出現：先讓小孩自己聽、自己排 -->
      <div v-if="done && round.word.exZh" class="mean">
        <ZhuyinText :text="round.word.exZh.zh" :zy="round.word.exZh.zy" wrap />
      </div>

      <div v-if="!done" class="tiles col">
        <button
          v-for="t in round.tiles"
          :key="`${at}-${t.id}`"
          class="tile"
          :class="{
            entering,
            used: used.has(t.id),
            shake: shakeId === t.id,
            hint: hintId === t.id,
          }"
          lang="en"
          :disabled="used.has(t.id)"
          @click="tap(t, $event)"
          @animationend="shakeId === t.id && (shakeId = -1)"
        >
          {{ t.text }}
        </button>
      </div>
      <div v-else class="tiles col">
        <button ref="nextBtn" class="btn btn-primary next" @click="next">
          <ZhuyinText v-if="isLast" text="完成" zy="ㄨㄢˊ ㄔㄥˊ" />
          <ZhuyinText v-else text="下一句" zy="ㄒㄧㄚˋ ㄧˊ ㄐㄩˋ" />
          <span aria-hidden="true">➜</span>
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
.sentence {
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
  gap: 8px;
  margin-top: 14px;
  min-height: 44px;
  padding: 0 16px;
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
.big {
  font-size: 110px;
  animation: star-pop 0.8s cubic-bezier(0.3, 1.6, 0.5, 1);
}
.intro-title {
  padding: 4px 30px;
  border-radius: var(--radius-pill);
  font-size: clamp(30px, 8.4cqw, 44px);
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

.target {
  display: flex;
  align-items: center;
  justify-content: space-evenly;
  gap: 14px;
  width: calc(100% - 40px);
  margin-top: 16px;
  padding: 12px 14px;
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
  --pic-size: 72px;
  flex: none;
  width: 116px;
  height: 116px;
  display: grid;
  place-items: center;
  background:
    radial-gradient(var(--surface-hi) 3px, transparent 3.5px) 0 0 / 22px 22px,
    var(--surface-mint);
}
.sentence .listen {
  width: 88px;
  height: 88px;
  font-size: 44px;
}

/* 句子：一格一個字，寬度跟著字；還沒填的是空格 */
.line {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 22px 8px;
  padding: 34px 16px 6px;
}
.slot {
  position: relative;
  min-width: 62px;
  height: 58px;
  padding: 0 12px;
  border-radius: 18px;
  background: var(--surface-2);
  box-shadow: inset 0 0 0 3px var(--line);
  display: grid;
  place-items: center;
  font-size: 30px;
  font-weight: 800;
  color: var(--text);
  line-height: 1;
}
/* 還沒填的字先藏著佔位置：填進去時格子不會變寬，下面的字卡不會跑掉 */
.slot:not(.got) .txt {
  visibility: hidden;
}
/* 輪到這一格：橘框 + 上方一個橘色三角形 */
.slot.cur {
  box-shadow: inset 0 0 0 4px var(--orange);
  animation: pulse 1.1s ease-in-out infinite;
}
.slot.cur::after {
  content: '';
  position: absolute;
  top: -20px;
  left: 50%;
  margin-left: -10px;
  border: 10px solid transparent;
  border-top: 14px solid var(--orange);
  border-bottom: 0;
}
.slot.got {
  background: var(--surface-hi);
  animation: star-pop 0.35s cubic-bezier(0.3, 1.8, 0.5, 1);
}
.line.done .slot {
  background: var(--leaf);
  box-shadow: 0 4px 0 var(--leaf-deep);
  animation: hop 0.5s ease-in-out;
}
@keyframes hop {
  50% {
    transform: translateY(-12px);
  }
}

/* 中文意思 */
.mean {
  align-self: center;
  max-width: calc(100% - 40px);
  margin-top: 20px;
  padding: 8px 20px;
  border-radius: var(--radius-card);
  background: var(--surface);
  box-shadow: 0 6px 0 rgba(0, 0, 0, 0.08);
  font-size: 30px;
  text-align: center;
  text-wrap: balance;
  animation: clue-in 0.5s cubic-bezier(0.3, 1.5, 0.5, 1);
}

.tiles {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-content: flex-start;
  gap: 14px 12px;
  /* 不能被壓扁，不然字卡會跑到啵啵的對話框底下 */
  flex: none;
  min-height: 100px;
  padding: 26px 16px 0;
}
.tile {
  min-width: 68px;
  height: 68px;
  padding: 0 18px;
  border-radius: 22px;
  background: var(--surface);
  box-shadow: 0 6px 0 rgba(0, 0, 0, 0.1);
  font-size: 32px;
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
/* 提示：sun 黃 + 白框 + 橘框 */
.tile.hint {
  background: var(--sun);
  box-shadow:
    0 0 0 5px var(--surface-hi),
    0 0 0 8px var(--tooltip-border);
  animation: pulse 0.8s ease-in-out infinite;
}
.tile.shake {
  animation: shake 0.45s;
  background: var(--peach);
}
@keyframes choice-in {
  from {
    transform: translateY(80px) scale(0.5);
    opacity: 0;
  }
}
.next {
  min-width: 200px;
}

.dlg-wrap {
  margin-top: auto;
  /* 上面留給啵啵站的高度，才不會蓋到字卡 */
  padding: 92px 20px 26px;
}
.sentence .dlg-bobo {
  width: 72px;
  height: 83px;
}

/* 螢幕不夠高時把間距收緊，盡量不用捲動 */
@container (max-height: 800px) {
  .prog,
  .target {
    margin-top: 10px;
  }
  .line {
    padding-top: 30px;
  }
  .tiles {
    padding-top: 20px;
  }
  .dlg-wrap {
    padding: 88px 20px 18px;
  }
}
/* 小手機：啵啵的話收起來，圖和喇叭縮小，字卡才放得下 */
@container (max-height: 720px) {
  .dlg-wrap {
    display: none;
  }
  .target {
    padding: 6px 14px;
  }
  .pic2 {
    --pic-size: 52px;
    width: 84px;
    height: 84px;
  }
  .sentence .listen {
    width: 72px;
    height: 72px;
    font-size: 36px;
  }
  .line {
    gap: 18px 8px;
    padding-top: 26px;
  }
  .slot {
    height: 50px;
    font-size: 27px;
  }
  .tiles {
    gap: 10px;
    padding: 14px 12px 16px;
  }
  .tile {
    height: 58px;
    font-size: 28px;
  }
  .mean {
    margin-top: 14px;
    padding: 4px 14px;
    font-size: 26px;
  }
}
@container (max-width: 500px) {
  .long .dlg-wrap {
    display: none;
  }
}
@container (max-width: 500px) and (max-height: 720px) {
  .long .prog {
    display: none;
  }
  .long .pic2 {
    --pic-size: 40px;
    width: 62px;
    height: 62px;
  }
  .long .listen {
    width: 60px;
    height: 60px;
    font-size: 30px;
  }
  .long .line {
    gap: 14px 6px;
    padding-top: 22px;
  }
  .long .slot {
    min-width: 54px;
    height: 42px;
    padding: 0 9px;
    font-size: 24px;
  }
  .long .tiles {
    gap: 8px;
    padding-top: 10px;
  }
  .long .tile {
    min-width: 60px;
    height: 50px;
    padding: 0 14px;
    font-size: 26px;
  }
}
/* 放不下：先縮小間距（小手機再收進度），不夠才收啵啵 */
.no-buddy .dlg-wrap {
  display: none;
}
@container (max-height: 800px) or (max-width: 500px) {
  .tight .pic2 {
    --pic-size: 52px;
    width: 84px;
    height: 84px;
  }
  .tight .listen {
    width: 72px;
    height: 72px;
    font-size: 36px;
  }
  .tight .line {
    gap: 16px 8px;
    padding-top: 24px;
  }
  .tight .mean {
    margin-top: 12px;
  }
  .tight .tiles {
    min-height: 0;
    padding-top: 14px;
  }
}
@container (max-height: 720px) {
  .tight .prog {
    display: none;
  }
  .tight .mean {
    margin-top: 8px;
  }
  .tight .pic2 {
    --pic-size: 40px;
    width: 58px;
    height: 58px;
  }
  .tight .listen {
    width: 58px;
    height: 58px;
    font-size: 30px;
  }
  .tight .line {
    gap: 14px 8px;
    padding-top: 18px;
  }
  .tight .tiles {
    min-height: 0;
    padding: 8px 12px 6px;
  }
}
@container (max-width: 420px) {
  .sentence .ttl {
    font-size: 20px;
  }
}
</style>
