<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { GameProps, GameResult } from '@/types/game'
import type { Word } from '@/types/content'
import { useSpeech } from '@/composables/useSpeech'
import { burstFrom } from '@/composables/useBurst'
import { sfx } from '@/lib/sfx'
import BoboMascot from '@/components/BoboMascot.vue'
import BoboDialog, { type DialogLine } from '@/components/BoboDialog.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'
import WordPicture from '@/components/WordPicture.vue'
import { buildRounds, type Round } from './rounds'

// 聽音選圖：念一個字，從 3 張圖選出來。答錯不扣分，搖一下再念一次。
const props = defineProps<GameProps>()
const emit = defineEmits<{ finish: [result: GameResult]; exit: [] }>()
const speech = useSpeech()

const rounds = ref<Round[]>([])
const at = ref(0)
const solved = ref(0)
const wrong = ref<Set<string>>(new Set())
const okId = ref('')
const locked = ref(false)
const mood = ref<'idle' | 'jump'>('idle')
const missed = new Set<string>()
let leaving = false
const round = computed(() => rounds.value[at.value])
// 啵啵的話跟著目前狀態走（只是顯示，不影響判斷）
const dialogLines = computed<DialogLine[]>(() => {
  if (okId.value) return [{ text: '答對了！', zy: 'ㄉㄚˊ ㄉㄨㄟˋ ˙ㄌㄜ' }]
  if (wrong.value.size > 0) return [{ text: '再聽一次！', zy: 'ㄗㄞˋ ㄊㄧㄥ ㄧˊ ㄘˋ' }]
  return [{ text: '是哪一個？', zy: 'ㄕˋ ㄋㄚˇ ㄧˊ ˙ㄍㄜ' }]
})

const timers: number[] = []
const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms))

function jump(): void {
  mood.value = 'jump'
  later(() => (mood.value = 'idle'), 800)
}

function say(): void {
  if (round.value) void speech.speak(round.value.answer.en)
}

function startRound(): void {
  wrong.value = new Set()
  okId.value = ''
  locked.value = false
  jump()
  later(say, 600)
}

function pick(w: Word, ev: Event): void {
  const r = round.value
  if (!r || locked.value || wrong.value.has(w.id)) return
  if (w.id === r.answer.id) {
    locked.value = true
    okId.value = w.id
    solved.value++
    sfx.ok()
    burstFrom(ev.currentTarget as Element, 18)
    jump()
    later(say, 500)
    later(() => {
      if (leaving) return
      if (at.value + 1 >= rounds.value.length) {
        emit('finish', { total: rounds.value.length, mistakes: [...missed] })
      } else {
        at.value++
        startRound()
      }
    }, 1700)
  } else {
    missed.add(r.answer.id)
    wrong.value = new Set([...wrong.value, w.id])
    sfx.no()
    later(say, 550)
  }
}

function exit(): void {
  leaving = true
  timers.forEach((t) => clearTimeout(t))
  speech.stop()
  emit('exit')
}

onMounted(() => {
  rounds.value = buildRounds(props.words, 3, Math.random, props.extras)
  startRound()
})
onBeforeUnmount(() => {
  timers.forEach((t) => clearTimeout(t))
  speech.stop()
})
</script>

<template>
  <section class="screen listen bg-sky">
    <div class="game-head col">
      <div class="violet-bar">
        <button class="round-btn" aria-label="回地圖" @click="exit">←</button>
        <span class="ttl"><ZhuyinText text="聽音選圖" zy="ㄊㄧㄥ ㄧㄣ ㄒㄩㄢˇ ㄊㄨˊ" /></span>
        <span class="head-spacer" />
      </div>
    </div>

    <div class="prog" :aria-label="`答對 ${solved} 題，共 ${rounds.length} 題`">
      <span v-for="(_, i) in rounds" :key="i" class="pslot" :class="{ on: i < solved }">⭐</span>
    </div>

    <div class="stage">
      <button class="hear" aria-label="再聽一次" @click="(sfx.pop(), say())">🔊</button>
    </div>

    <div v-if="round" :key="at" class="choices col">
      <button
        v-for="w in round.options"
        :key="w.id"
        class="choice"
        :class="{ ok: okId === w.id, no: wrong.has(w.id), dim: okId && okId !== w.id }"
        :aria-label="`選項 ${w.zh}`"
        @click="pick(w, $event)"
      >
        <WordPicture :pic="w.pic" />
      </button>
    </div>

    <div class="dlg-wrap col">
      <BoboDialog :lines="dialogLines">
        <template #mascot><BoboMascot class="dlg-bobo" :mood="mood" /></template>
      </BoboDialog>
    </div>
  </section>
</template>

<style scoped>
.head-spacer {
  flex: 0 1 64px;
  min-width: 0;
}
.prog {
  align-self: center;
  display: flex;
  gap: 6px;
  margin-top: 16px;
  height: 48px;
  padding: 0 16px;
  align-items: center;
  border-radius: var(--radius-pill);
  background: var(--surface);
  box-shadow: inset 0 0 0 3px var(--surface-hi);
}
.pslot {
  font-size: 28px;
  line-height: 1;
  filter: grayscale(1) opacity(0.35);
  transition: 0.3s;
}
.pslot.on {
  filter: none;
  animation: star-pop 0.6s cubic-bezier(0.3, 1.8, 0.5, 1);
}
.stage {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  min-height: 0;
  padding: 12px 0;
}
.hear {
  position: relative;
  width: 150px;
  height: 96px;
  border-radius: var(--radius-pill);
  background: var(--sky);
  box-shadow:
    0 5px 0 var(--sky-deep),
    0 0 0 5px var(--surface-hi);
  font-size: 50px;
  display: grid;
  place-items: center;
}
.hear::after {
  content: '';
  position: absolute;
  inset: -12px;
  border-radius: var(--radius-pill);
  border: 4px solid var(--surface-hi);
  opacity: 0.9;
  animation: ring 1.6s ease-out infinite;
  pointer-events: none;
}
@keyframes ring {
  from {
    transform: scale(0.92);
    opacity: 0.9;
  }
  to {
    transform: scale(1.14);
    opacity: 0;
  }
}
.choices {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
  padding: 10px 20px 64px;
}
.choice {
  --pic-size: clamp(46px, 14cqw, 70px);
  position: relative;
  aspect-ratio: 1;
  min-height: 96px;
  border-radius: var(--radius-card);
  background: var(--surface);
  box-shadow: 0 6px 0 rgba(0, 0, 0, 0.08);
  display: grid;
  place-items: center;
  animation: choice-in 0.5s cubic-bezier(0.3, 1.5, 0.5, 1) backwards;
}
.choice:nth-child(2) {
  animation-delay: 0.1s;
}
.choice:nth-child(3) {
  animation-delay: 0.2s;
}
.choice:active {
  transform: translateY(4px);
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.08);
}
/* 答對：葉綠底 + 白框 + 打勾（不只靠顏色） */
.choice.ok {
  background: var(--leaf);
  box-shadow:
    0 0 0 6px var(--surface-hi),
    0 0 0 8px #7fa02c;
  z-index: 2;
  animation: ok-pulse 0.6s forwards;
}
.choice.ok::before {
  content: '✓';
  position: absolute;
  top: -14px;
  right: -14px;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: #fff;
  color: var(--text);
  font-size: 26px;
  line-height: 42px;
  text-align: center;
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.12);
}
.choice.no {
  animation: shake 0.5s;
  opacity: 0.45;
}
.choice.dim {
  opacity: 0.55;
}
.dlg-wrap {
  padding: 0 20px 26px;
}
.listen .dlg-bobo {
  width: 72px;
  height: 83px;
}
@keyframes choice-in {
  from {
    transform: translateY(120px) scale(0.5);
    opacity: 0;
  }
  to {
    transform: none;
    opacity: 1;
  }
}
@keyframes ok-pulse {
  0% {
    transform: scale(1);
  }
  40% {
    transform: scale(1.18) rotate(-4deg);
  }
  70% {
    transform: scale(1.1) rotate(4deg);
  }
  100% {
    transform: scale(1.06);
  }
}
</style>
