<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useUnit } from '@/composables/useUnit'
import { useSpeech } from '@/composables/useSpeech'
import { burstFrom } from '@/composables/useBurst'
import { useProgressStore } from '@/stores/progress'
import { dealCards, PAIR_COUNT, type PairCard, pairWords, PEEK_MS } from '@/lib/pairs'
import { sfx } from '@/lib/sfx'
import BoboMascot from '@/components/BoboMascot.vue'
import WordPicture from '@/components/WordPicture.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'

// 翻牌配對：過關後才能玩。圖片牌配英文牌，每翻一張都念英文；不計時、不扣分
const props = defineProps<{ bookId: string; unitId: string }>()
const { book, unit, goMap } = useUnit(
  () => props.bookId,
  () => props.unitId,
)
const progress = useProgressStore()
const speech = useSpeech()

const cards = ref<PairCard[]>([])
const pairs = computed(() => cards.value.length / 2)
/** peek：開始時全部翻開；play：在玩；done：全部找到 */
const step = ref<'peek' | 'play' | 'done'>('peek')
/** 現在翻開、還沒配對的（最多兩張） */
const open = ref<string[]>([])
/** 找到的字，最新的在最後 */
const found = ref<string[]>([])
const missed = ref(false)
const gained = ref(0)

const lastWord = computed(() => {
  const id = found.value[found.value.length - 1]
  return cards.value.find((c) => c.word.id === id)?.word
})
/** 剛找到一對、還沒翻下一張：寵物跳起來，說這個字 */
const cheering = computed(() => step.value === 'play' && !!lastWord.value && !open.value.length)
const isFound = (c: PairCard) => found.value.includes(c.word.id)
const isUp = (c: PairCard) => step.value === 'peek' || isFound(c) || open.value.includes(c.key)

let timer = 0
function later(fn: () => void, ms: number): void {
  clearTimeout(timer)
  timer = window.setTimeout(fn, ms)
}
function closeOpen(): void {
  open.value = []
  missed.value = false
}

function start(): void {
  const b = book.value
  const u = unit.value
  if (!b || !u) return
  cards.value = dealCards(pairWords(b, u, progress.recordsOf(b.id)))
  found.value = []
  closeOpen()
  step.value = 'peek'
  later(() => {
    sfx.tap()
    step.value = 'play'
  }, PEEK_MS)
}

const okBtn = ref<HTMLButtonElement | null>(null)
function flip(c: PairCard, ev: Event): void {
  if (step.value !== 'play') return
  // 翻開的牌再點一次：只再念一次
  if (isUp(c)) return void speech.speak(c.word.en)
  // 配錯的兩張還開著就點下一張：不用等，先蓋回去
  if (open.value.length === 2) closeOpen()
  sfx.pop()
  void speech.speak(c.word.en)
  const first = cards.value.find((x) => x.key === open.value[0])
  if (!first) {
    clearTimeout(timer)
    missed.value = false
    open.value = [c.key]
    return
  }
  if (first.word.id !== c.word.id) {
    open.value = [first.key, c.key]
    missed.value = true
    later(closeOpen, 1500)
    return
  }
  open.value = []
  found.value = [...found.value, c.word.id]
  sfx.ok()
  burstFrom(ev.currentTarget as Element, 14)
  if (found.value.length === pairs.value) later(finish, 1500)
}

function finish(): void {
  gained.value = progress.completePairs(props.bookId, props.unitId)
  step.value = 'done'
  sfx.win()
  void nextTick(() => okBtn.value?.focus({ preventScroll: true }))
}
function again(): void {
  sfx.pop()
  start()
}
function leave(): void {
  sfx.pop()
  goMap()
}

onMounted(() => {
  // 還沒過關的不能玩（直接打網址進來）
  if (!unit.value || !(progress.recordsOf(props.bookId)[props.unitId]?.stars ?? 0)) return goMap()
  start()
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  speech.stop()
})
</script>

<template>
  <section class="screen pairs bg-lav" :class="step">
    <div class="game-head col">
      <div class="violet-bar">
        <button class="round-btn" aria-label="回地圖" @click="leave">←</button>
        <span class="ttl"><ZhuyinText text="翻牌配對" zy="ㄈㄢ ㄆㄞˊ ㄆㄟˋ ㄉㄨㄟˋ" /></span>
        <span class="score" role="img" :aria-label="`找到 ${found.length} 對，一共 ${pairs} 對`"
          >{{ found.length }}/{{ pairs || PAIR_COUNT }}</span
        >
      </div>
    </div>

    <template v-if="step !== 'done'">
      <div class="guide col">
        <BoboMascot :mood="cheering ? 'dance' : 'idle'" />
        <p class="bubble" role="status">
          <ZhuyinText v-if="step === 'peek'" text="記住位置" zy="ㄐㄧˋ ㄓㄨˋ ㄨㄟˋ ㄓˋ" />
          <template v-else-if="cheering && lastWord">
            <b lang="en">{{ lastWord.en }}</b>
            <ZhuyinText :text="lastWord.zh" :zy="lastWord.zy" />
          </template>
          <ZhuyinText v-else-if="missed" text="再找找看" zy="ㄗㄞˋ ㄓㄠˇ ㄓㄠˇ ㄎㄢˋ" />
          <ZhuyinText v-else text="圖片配英文" zy="ㄊㄨˊ ㄆㄧㄢˋ ㄆㄟˋ ㄧㄥ ㄨㄣˊ" />
        </p>
      </div>
      <div class="cards col">
        <button
          v-for="(c, i) in cards"
          :key="c.key"
          class="card"
          type="button"
          :class="{ up: isUp(c), found: isFound(c), miss: missed && open.includes(c.key) }"
          :aria-label="
            !isUp(c) ? `第 ${i + 1} 張牌` : c.side === 'en' ? c.word.en : `圖片：${c.word.zh}`
          "
          @click="flip(c, $event)"
        >
          <span v-if="!isUp(c)" key="back" class="face back" aria-hidden="true">?</span>
          <span v-else-if="c.side === 'pic'" key="pic" class="face"
            ><WordPicture :pic="c.word.pic"
          /></span>
          <span
            v-else
            key="en"
            class="face en"
            lang="en"
            :class="{ long: Math.max(...c.word.en.split(' ').map((s) => s.length)) > 7 }"
            >{{ c.word.en }}</span
          >
        </button>
      </div>
    </template>

    <div v-else class="end col card-frame">
      <p class="big">
        <ZhuyinText text="全部找到了！" zy="ㄑㄩㄢˊ ㄅㄨˋ ㄓㄠˇ ㄉㄠˋ ˙ㄌㄜ" />
      </p>
      <BoboMascot mood="dance" size="big" />
      <p v-if="gained" class="star" :aria-label="`得到 ${gained} 顆星`">
        <span aria-hidden="true">⭐ +{{ gained }}</span>
      </p>
      <button ref="okBtn" class="btn btn-primary" type="button" @click="leave">
        <ZhuyinText text="回地圖" zy="ㄏㄨㄟˊ ㄉㄧˋ ㄊㄨˊ" />
      </button>
      <button class="btn btn-secondary" type="button" @click="again">
        <ZhuyinText text="再玩一次" zy="ㄗㄞˋ ㄨㄢˊ ㄧˊ ㄘˋ" />
      </button>
    </div>
  </section>
</template>

<style scoped>
.pairs {
  overflow-y: auto;
}
.score {
  flex: none;
  min-width: 64px;
  padding: 0 12px;
  border-radius: var(--radius-pill);
  background: var(--surface-hi);
  color: var(--text);
  font-size: 22px;
  font-weight: 800;
  line-height: 44px;
  text-align: center;
}
.guide {
  flex: none;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 24px 6px;
}
.bubble {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0 12px;
  min-height: 74px;
  margin: 0;
  padding: 6px 14px;
  border-radius: var(--radius-card);
  background: var(--surface);
  font-size: min(24px, 5.8cqw);
}
.cards {
  flex: 1 1 0;
  min-height: 330px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: minmax(0, 1fr);
  gap: 11px;
  max-height: 560px;
  padding: 10px 20px 26px;
}
.card {
  --pic-size: min(60px, 13cqw, 7.4cqh);
  position: relative;
  min-width: 0;
  min-height: 0;
  border-radius: var(--radius-card);
  color: var(--text);
}
.face {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  padding: 4px;
  border-radius: inherit;
  background: var(--surface-hi);
  box-shadow: 0 5px 0 rgba(0, 0, 0, 0.09);
  animation: turn 0.22s ease-out;
}
.back {
  background: var(--menu-violet-deep);
  color: #fff;
  font-size: 34px;
  font-weight: 800;
}
.en {
  font-size: min(23px, 5.6cqw);
  font-weight: 800;
  line-height: 1.15;
  text-align: center;
}
.en.long {
  font-size: min(18px, 4.3cqw);
}
.card:active {
  transform: translateY(3px);
}
.found .face {
  background: var(--leaf);
  box-shadow: 0 0 0 4px var(--surface-hi);
}
.found::after {
  content: '✓';
  position: absolute;
  top: -8px;
  right: -5px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #fff;
  font-size: 18px;
  font-weight: 800;
  line-height: 28px;
  text-align: center;
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.12);
}
.miss {
  animation: shake 0.5s 0.25s;
}
@keyframes turn {
  from {
    transform: scaleX(0.05);
  }
}
.end {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  width: calc(100% - 40px);
  margin: auto;
  padding: 18px;
}
.end p {
  margin: 0;
}
/* 跳舞時耳朵會往上，留位置才不會蓋到標題 */
.end .mascot {
  margin-top: 44px;
}
.big {
  font-size: min(28px, 6.6cqw);
}
.star {
  font-size: 32px;
  font-weight: 800;
  animation: star-pop 0.6s cubic-bezier(0.3, 1.8, 0.5, 1) backwards;
}
.end .btn {
  width: 100%;
  min-height: 60px;
  font-size: 24px;
}
/* 小手機：標題縮小，分數才不會被擠出去 */
@container (max-width: 350px) {
  .violet-bar .ttl {
    font-size: 19px;
  }
  .score {
    min-width: 52px;
    padding: 0 8px;
    font-size: 19px;
  }
  .guide {
    padding: 8px 16px 0;
  }
  .cards {
    gap: 9px;
    padding: 10px 14px 18px;
  }
  .en.long {
    font-size: 12.5px;
  }
}
/* 手機橫拿：牌排成兩排六張 */
@container (max-height: 520px) and (min-width: 600px) {
  .guide {
    padding-block: 6px 0;
  }
  .bubble {
    min-height: 50px;
  }
  .guide .mascot {
    zoom: 0.6;
  }
  .cards {
    max-width: none;
    min-height: 0;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    padding-block: 10px 14px;
  }
  .card {
    --pic-size: 54px;
  }
  .en {
    font-size: 20px;
  }
  .en.long {
    font-size: 17px;
  }
  .end {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    justify-items: center;
    max-width: 640px;
  }
  .end .mascot {
    margin-top: 0;
    grid-area: 1 / 1 / 3 / 2;
  }
}
@media (prefers-reduced-motion: reduce) {
  .face,
  .miss,
  .star {
    animation: none;
  }
}
</style>
