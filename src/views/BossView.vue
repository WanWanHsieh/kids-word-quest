<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { Word } from '@/types/content'
import type { ShopItem } from '@/types/pet'
import { getBook } from '@/data/books'
import { useProgressStore } from '@/stores/progress'
import { useSpeech } from '@/composables/useSpeech'
import { burstFrom } from '@/composables/useBurst'
import { sfx } from '@/lib/sfx'
import { themeOf } from '@/lib/mapThemes'
import {
  BOSS_HP,
  bossAsk,
  type BossAsk,
  bossCount,
  type BossKind,
  bossReady,
  bossUnits,
  bossWords,
} from '@/lib/boss'
import BoboMascot from '@/components/BoboMascot.vue'
import BossArt from '@/components/boss/BossArt.vue'
import ItemArt from '@/components/pet/ItemArt.vue'
import WordPicture from '@/components/WordPicture.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'

// 魔王關：混考 5 關的字，答對扣魔王一格血。答錯秀答案、不扣分，那個字等一下再考
const props = defineProps<{ bookId: string; n: string }>()
const router = useRouter()
const progress = useProgressStore()
const speech = useSpeech()

const book = computed(() => getBook(props.bookId))
/** 從 0 起算 */
const rank = computed(() => Number(props.n) - 1)
const theme = computed(() => themeOf(book.value))
const units = computed(() => (book.value ? bossUnits(book.value, rank.value) : []))
const canSpeak = computed(() => speech.status.value === 'available')

const step = ref<'intro' | 'fight' | 'won'>('intro')
const queue = ref<Word[]>([])
const total = ref(BOSS_HP)
const hp = ref(BOSS_HP)
const ask = ref<BossAsk | null>(null)
const asked = ref(0)
const picked = ref<string | null>(null)
const bossMood = ref<'idle' | 'hurt' | 'laugh' | 'happy'>('idle')
const attacking = ref(false)
const missed = ref<string[]>([])
const prize = ref<{ stars: number; doll: ShopItem | null }>({ stars: 0, doll: null })
/** 這本書還有幾隻沒打贏 */
const left = computed(() =>
  book.value ? bossCount(book.value) - (progress.data.bosses[props.bookId]?.length ?? 0) : 0,
)
const missedWords = computed(() => {
  const all = units.value.flatMap((u) => u.words)
  return all.filter((w) => missed.value.includes(w.id))
})

const timers: number[] = []
const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms))
function say(): void {
  if (ask.value && canSpeak.value) void speech.speak(ask.value.answer.en)
}

function next(): void {
  const w = queue.value[0]
  if (!w) return win()
  // 聽和看輪流；沒有英文語音就都用看的
  const kind: BossKind = canSpeak.value && asked.value % 2 === 0 ? 'listen' : 'read'
  asked.value++
  ask.value = bossAsk(w, units.value, kind)
  picked.value = null
  bossMood.value = 'idle'
  if (kind === 'listen') say()
}
function start(): void {
  sfx.pop()
  step.value = 'fight'
  next()
}

const bossEl = ref<HTMLElement | null>(null)
function pick(w: Word): void {
  const a = ask.value
  if (!a || picked.value) return
  picked.value = w.id
  const [now, ...rest] = queue.value
  if (w.id === a.answer.id) {
    queue.value = rest
    attacking.value = true
    sfx.ok()
    later(() => {
      hp.value--
      bossMood.value = 'hurt'
      burstFrom(bossEl.value, 18)
    }, 260)
    later(() => (attacking.value = false), 650)
    later(say, 450)
    later(next, 1700)
    return
  }
  // 先看答案，這個字排到最後再考一次
  queue.value = [...rest, now!]
  if (!missed.value.includes(a.answer.id)) missed.value = [...missed.value, a.answer.id]
  bossMood.value = 'laugh'
  sfx.no()
  later(say, 600)
  later(next, 2800)
}

const okBtn = ref<HTMLButtonElement | null>(null)
function win(): void {
  prize.value = progress.beatBoss(props.bookId, rank.value, missed.value)
  ask.value = null
  bossMood.value = 'happy'
  step.value = 'won'
  sfx.win()
  later(() => okBtn.value?.focus({ preventScroll: true }), 50)
  for (let i = 0; i < prize.value.stars; i++) later(() => sfx.star(i), 900 + i * 220)
}

function goMap(): void {
  sfx.pop()
  void router.push({ name: 'map', params: { bookId: props.bookId } })
}

onMounted(() => {
  const b = book.value
  const records = progress.recordsOf(props.bookId)
  if (!b || !bossReady(b, records, rank.value)) {
    void router.replace(b ? { name: 'map', params: { bookId: b.id } } : '/')
    return
  }
  queue.value = bossWords(units.value, records)
  total.value = hp.value = queue.value.length
})
onBeforeUnmount(() => {
  timers.forEach((t) => clearTimeout(t))
  speech.stop()
})
</script>

<template>
  <section class="screen boss bg-lav" :class="step">
    <div class="game-head col">
      <div class="violet-bar">
        <button class="round-btn" aria-label="回地圖" @click="goMap">←</button>
        <span class="ttl"><ZhuyinText text="魔王關" zy="ㄇㄛˊ ㄨㄤˊ ㄍㄨㄢ" /></span>
        <span class="head-spacer" />
      </div>
    </div>

    <div
      v-if="step !== 'won'"
      class="hp col"
      role="img"
      :aria-label="`魔王的血還有 ${hp} 格，一共 ${total} 格`"
    >
      <i v-for="k in total" :key="k" :class="{ off: k > hp }" />
    </div>
    <h1 v-else class="headline wine-bar no-scallop">
      <ZhuyinText text="打贏魔王了！" zy="ㄉㄚˇ ㄧㄥˊ ㄇㄛˊ ㄨㄤˊ ˙ㄌㄜ" />
    </h1>

    <div class="stage col">
      <div class="hero" :class="{ attack: attacking }">
        <BoboMascot :mood="attacking || step === 'won' ? 'dance' : 'idle'" flip />
      </div>
      <div ref="bossEl" class="foe">
        <span v-if="bossMood === 'laugh'" class="say" aria-hidden="true"
          ><ZhuyinText text="嘻嘻！" zy="ㄒㄧ ㄒㄧ"
        /></span>
        <BossArt :theme="theme" :rank="rank" :mood="bossMood" />
      </div>
    </div>

    <div v-if="step === 'intro'" class="panel col card-frame">
      <p class="big"><ZhuyinText text="魔王來了！" zy="ㄇㄛˊ ㄨㄤˊ ㄌㄞˊ ˙ㄌㄜ" /></p>
      <p>
        <ZhuyinText text="答對就能打敗牠" zy="ㄉㄚˊ ㄉㄨㄟˋ ㄐㄧㄡˋ ㄋㄥˊ ㄉㄚˇ ㄅㄞˋ ㄊㄚ" />
      </p>
      <button class="btn btn-primary go" type="button" @click="start">
        <ZhuyinText text="開始挑戰" zy="ㄎㄞ ㄕˇ ㄊㄧㄠˇ ㄓㄢˋ" />
      </button>
    </div>

    <div v-else-if="ask" class="quiz col">
      <button v-if="ask.kind === 'listen'" class="hear" type="button" @click="(sfx.pop(), say())">
        <span aria-hidden="true">🔊</span>
        <ZhuyinText text="再聽一次" zy="ㄗㄞˋ ㄊㄧㄥ ㄧˊ ㄘˋ" />
      </button>
      <div v-else class="look">
        <span class="look-pic"><WordPicture :pic="ask.answer.pic" /></span>
        <ZhuyinText :text="ask.answer.zh" :zy="ask.answer.zy" />
      </div>
      <div :key="asked" class="choices" :class="ask.kind">
        <button
          v-for="w in ask.options"
          :key="w.id"
          class="choice"
          type="button"
          :class="{
            ok: picked && w.id === ask.answer.id,
            no: picked === w.id && w.id !== ask.answer.id,
            dim: picked && w.id !== ask.answer.id,
          }"
          :aria-label="ask.kind === 'listen' ? `選項 ${w.zh}` : w.en"
          @click="pick(w)"
        >
          <WordPicture v-if="ask.kind === 'listen'" :pic="w.pic" />
          <span v-else lang="en" class="en">{{ w.en }}</span>
        </button>
      </div>
    </div>

    <div v-else-if="step === 'won'" class="panel col card-frame">
      <p class="big">
        <ZhuyinText text="變成好朋友！" zy="ㄅㄧㄢˋ ㄔㄥˊ ㄏㄠˇ ㄆㄥˊ ㄧㄡˇ" />
      </p>
      <p v-if="prize.stars" class="stars" :aria-label="`得到 ${prize.stars} 顆星`">
        <span v-for="k in prize.stars" :key="k" aria-hidden="true">⭐</span>
        <b aria-hidden="true">+{{ prize.stars }}</b>
      </p>
      <div v-if="prize.doll" class="doll mint">
        <ItemArt class="doll-art" :item="prize.doll" />
        <span>
          <ZhuyinText text="得到魔王娃娃！" zy="ㄉㄜˊ ㄉㄠˋ ㄇㄛˊ ㄨㄤˊ ㄨㄚˊ ˙ㄨㄚ" /><br />
          <small><ZhuyinText text="放在包包裡" zy="ㄈㄤˋ ㄗㄞˋ ㄅㄠ ㄅㄠ ㄌㄧˇ" /></small>
        </span>
      </div>
      <p v-else-if="prize.stars && left > 0">
        <ZhuyinText
          :text="`再打贏 ${left} 隻，就有娃娃`"
          zy="ㄗㄞˋ ㄉㄚˇ ㄧㄥˊ ㄓ ㄐㄧㄡˋ ㄧㄡˇ ㄨㄚˊ ˙ㄨㄚ"
        />
      </p>
      <p v-if="missedWords.length" class="again">
        <ZhuyinText text="再練練" zy="ㄗㄞˋ ㄌㄧㄢˋ ㄌㄧㄢˋ" />
        <b v-for="w in missedWords" :key="w.id" lang="en">{{ w.en }}</b>
      </p>
      <button ref="okBtn" class="btn btn-primary go" type="button" @click="goMap">
        <ZhuyinText text="回地圖" zy="ㄏㄨㄟˊ ㄉㄧˋ ㄊㄨˊ" />
      </button>
    </div>
  </section>
</template>

<style scoped>
.boss {
  overflow-y: auto;
}
.head-spacer {
  flex: 0 1 64px;
  min-width: 0;
}
.hp {
  display: flex;
  gap: 4px;
  margin-top: 14px;
  padding: 0 24px;
}
.hp i {
  flex: 1;
  height: 18px;
  border-radius: 6px;
  background: #e5566e;
  box-shadow: inset 0 -4px 0 rgba(0, 0, 0, 0.14);
  transition: background 0.3s;
}
.hp i.off {
  background: rgba(255, 255, 255, 0.6);
  box-shadow: none;
}
.headline {
  align-self: center;
  margin: 12px 0 0;
  padding: 4px 24px;
  border-radius: var(--radius-pill);
  font-size: min(28px, 6.2cqw);
}
.stage {
  flex: 1 1 190px;
  min-height: 150px;
  max-height: 340px;
  /* 打贏時東西比較多：讓魔王小一點，按鈕才不會掉到畫面外 */
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding: 26px 24px 8px;
}
.won .stage {
  flex-basis: 110px;
  min-height: 110px;
  padding-top: 14px;
}
.hero {
  flex: none;
  transition: transform 0.26s ease-in;
}
.hero.attack {
  transform: translate(90px, -40px) rotate(14deg) scale(1.1);
}
.foe {
  position: relative;
  height: 100%;
  max-width: 58%;
  aspect-ratio: 160 / 170;
}
.foe .boss-art {
  width: 100%;
  height: 100%;
}
.say {
  position: absolute;
  top: -8px;
  left: -34px;
  z-index: 1;
  padding: 4px 14px;
  border-radius: var(--radius-pill);
  background: var(--surface-hi);
  font-size: 22px;
}
.panel {
  flex: none;
  width: calc(100% - 40px);
  margin: 8px auto 20px;
  padding: 14px 16px 18px;
  font-size: min(21px, 5.2cqw);
  text-align: center;
}
.panel p {
  margin: 0 0 10px;
}
.panel .big {
  font-size: min(27px, 6.6cqw);
}
.go {
  width: 100%;
  min-height: 64px;
  font-size: 26px;
}
.stars {
  font-size: min(30px, 7cqw);
  line-height: 1.2;
}
.stars span {
  display: inline-block;
  animation: star-pop 0.6s cubic-bezier(0.3, 1.8, 0.5, 1) backwards;
}
.stars b {
  margin-left: 8px;
}
.doll {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 10px;
  padding: 6px 8px;
  font-size: min(19px, 4.6cqw);
}
.doll-art {
  flex: none;
  width: 76px;
  height: 80px;
}
.again {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 6px 10px;
  font-size: 19px;
}
.again b {
  padding: 0 12px;
  border-radius: var(--radius-pill);
  background: var(--surface-hi);
}
.quiz {
  flex: none;
  padding: 8px 20px 30px;
  text-align: center;
}
.hear {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 81px;
  padding: 0 26px;
  border-radius: var(--radius-pill);
  background: var(--sky);
  box-shadow:
    0 5px 0 var(--sky-deep),
    0 0 0 5px var(--surface-hi);
  font-size: 24px;
}
.hear > span:first-child {
  font-size: 34px;
}
.look {
  --pic-size: 54px;
  display: inline-flex;
  align-items: center;
  gap: 14px;
  min-height: 81px;
  padding: 4px 24px;
  border-radius: var(--radius-card);
  background: var(--surface);
  font-size: 25px;
}
.look-pic {
  display: grid;
  place-items: center;
  height: 72px;
}
.choices {
  display: grid;
  gap: 12px;
  /* 兩種題目一樣高，魔王才不會忽大忽小 */
  height: 198px;
  margin-top: 16px;
}
.choices.listen {
  align-items: center;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.choice {
  --pic-size: clamp(46px, 14cqw, 66px);
  position: relative;
  min-width: 0;
  border-radius: var(--radius-card);
  background: var(--surface);
  box-shadow: 0 5px 0 rgba(0, 0, 0, 0.09);
  display: grid;
  place-items: center;
}
.listen .choice {
  height: 150px;
}
.read .choice {
  min-height: 58px;
  padding: 2px 12px;
}
.en {
  font-size: 25px;
  font-weight: 800;
  overflow-wrap: anywhere;
}
.choice:active {
  transform: translateY(3px);
}
.choice.ok {
  background: var(--leaf);
  box-shadow:
    0 0 0 5px var(--surface-hi),
    0 0 0 8px #7fa02c;
}
.choice.ok::before {
  content: '✓';
  position: absolute;
  top: -12px;
  right: -8px;
  z-index: 1;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: #fff;
  font-size: 24px;
  line-height: 38px;
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.12);
}
.choice.no {
  animation: shake 0.5s;
}
.choice.dim {
  opacity: 0.5;
}
/* 很矮的手機：選英文的題目排成一排 */
@container (max-height: 640px) {
  .stage {
    flex-basis: 110px;
    min-height: 110px;
    padding-top: 14px;
  }
  .won .stage {
    flex-basis: 84px;
    min-height: 84px;
    padding-bottom: 0;
  }
  .won .hero {
    align-self: center;
    zoom: 0.75;
  }
  .panel {
    margin-bottom: 10px;
    padding: 10px 14px 14px;
  }
  .panel p {
    margin-bottom: 6px;
  }
  .doll-art {
    width: 62px;
    height: 66px;
  }
  .go {
    min-height: 54px;
    font-size: 23px;
  }
  .quiz {
    padding-bottom: 16px;
  }
  .read .choice {
    min-height: 50px;
  }
  .choices {
    gap: 9px;
    height: 168px;
    margin-top: 12px;
  }
  .listen .choice {
    height: 126px;
  }
}
/* 手機橫拿：左邊打魔王、右邊答題 */
@container (max-height: 520px) and (min-width: 600px) {
  .boss {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
    grid-template-rows: auto auto minmax(0, 1fr);
    align-content: start;
  }
  .game-head {
    grid-column: 1 / -1;
  }
  .hp,
  .headline {
    grid-area: 2 / 1;
  }
  .headline {
    justify-self: center;
  }
  .stage {
    grid-area: 3 / 1;
    max-height: none;
    height: 100%;
    min-height: 0;
    padding-bottom: 12px;
  }
  .panel,
  .quiz {
    grid-area: 2 / 2 / 4 / 3;
    align-self: center;
  }
}
@media (prefers-reduced-motion: reduce) {
  .hero,
  .choice.no,
  .stars span {
    transition: none;
    animation: none;
  }
}
</style>
