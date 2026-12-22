<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { GameProps, GameResult } from '@/types/game'
import type { Word } from '@/types/content'
import { useSpeech } from '@/composables/useSpeech'
import { burstFrom } from '@/composables/useBurst'
import { sfx } from '@/lib/sfx'
import { cardColor } from '@/lib/palette'
import BoboMascot from '@/components/BoboMascot.vue'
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
const colorOf = (w: Word) => cardColor(props.words.findIndex((x) => x.id === w.id))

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
  rounds.value = buildRounds(props.words)
  startRound()
})
onBeforeUnmount(() => {
  timers.forEach((t) => clearTimeout(t))
  speech.stop()
})
</script>

<template>
  <section class="screen listen">
    <div class="topbar">
      <button class="iconbtn" aria-label="回地圖" @click="exit">🗺️</button>
      <div class="prog" :aria-label="`答對 ${solved} 題，共 ${rounds.length} 題`">
        <span v-for="(_, i) in rounds" :key="i" class="pslot" :class="{ on: i < solved }">⭐</span>
      </div>
      <span class="spacer" />
    </div>

    <div class="stage">
      <div class="bubble">
        <button class="hear" aria-label="再聽一次" @click="(sfx.pop(), say())">🔊</button>
      </div>
      <BoboMascot size="big" :mood="mood" />
    </div>

    <div v-if="round" :key="at" class="choices col">
      <button
        v-for="w in round.options"
        :key="w.id"
        class="choice"
        :class="{ ok: okId === w.id, no: wrong.has(w.id), dim: okId && okId !== w.id }"
        :style="{ background: colorOf(w) }"
        :aria-label="`選項 ${w.zh}`"
        @click="pick(w, $event)"
      >
        <WordPicture :pic="w.pic" />
      </button>
    </div>
  </section>
</template>

<style scoped>
.listen {
  background: linear-gradient(180deg, #ffd6a5, #ffb3d9 45%, #b79bff);
}
.prog {
  display: flex;
  gap: 8px;
  flex: 1;
  justify-content: center;
}
.spacer {
  width: 64px;
}
.pslot {
  font-size: 36px;
  filter: grayscale(1) opacity(0.35);
  transition: 0.3s;
}
.pslot.on {
  filter: none;
  animation: star-pop 0.6s cubic-bezier(0.3, 1.8, 0.5, 1);
}
.stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1;
  gap: 8px;
  min-height: 0;
}
.bubble {
  background: #fff;
  border-radius: 34px;
  padding: 10px 14px;
  position: relative;
  box-shadow: 0 7px 0 rgba(43, 27, 94, 0.2);
}
.bubble::after {
  content: '';
  position: absolute;
  bottom: -14px;
  left: 50%;
  margin-left: -14px;
  border: 14px solid transparent;
  border-top-color: #fff;
  border-bottom: 0;
}
.hear {
  width: 112px;
  height: 80px;
  border-radius: 30px;
  background: var(--orange);
  box-shadow: 0 6px 0 #c97f00;
  font-size: 46px;
  display: grid;
  place-items: center;
  animation: pulse 1.3s ease-in-out infinite;
}
.choices {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  padding: 6px 14px 26px;
}
.choice {
  --pic-size: clamp(46px, 14cqw, 70px);
  aspect-ratio: 1;
  min-height: 96px;
  border-radius: 30px;
  box-shadow: 0 9px 0 rgba(43, 27, 94, 0.25);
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
  transform: translateY(6px);
  box-shadow: 0 3px 0 rgba(43, 27, 94, 0.25);
}
.choice.ok {
  outline: 6px solid var(--green);
  animation: ok-pulse 0.6s forwards;
}
.choice.no {
  animation: shake 0.5s;
  opacity: 0.45;
}
.choice.dim {
  opacity: 0.55;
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
