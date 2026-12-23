<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useUnit } from '@/composables/useUnit'
import { useSpeech } from '@/composables/useSpeech'
import { REVIEW_STARS, useProgressStore } from '@/stores/progress'
import { prefersReducedMotion } from '@/composables/useBurst'
import { sfx } from '@/lib/sfx'
import BoboMascot from '@/components/BoboMascot.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'

const props = defineProps<{ bookId: string; unitId: string }>()
const { book, unit, unitIndex, isReview, session, goMap } = useUnit(
  () => props.bookId,
  () => props.unitId,
)
const progress = useProgressStore()
const speech = useSpeech()

const TITLE: [string, string][] = isReview.value
  ? [
      ['複', 'ㄈㄨˋ'],
      ['習', 'ㄒㄧˊ'],
      ['完', 'ㄨㄢˊ'],
      ['成', 'ㄔㄥˊ'],
      ['！', ''],
    ]
  : [
      ['過', 'ㄍㄨㄛˋ'],
      ['關', 'ㄍㄨㄢ'],
      ['啦', '˙ㄌㄚ'],
      ['！', ''],
    ]
const titleText = TITLE.map(([ch]) => ch).join('')

/** 複習島的結果：學會了／再練練（從 session 拿，重新整理後就不顯示） */
const reviewLists = computed(() => {
  const r = session.review
  const all = book.value?.units.flatMap((u) => u.words) ?? []
  const pick = (ids: readonly string[]) =>
    ids.map((id) => all.find((w) => w.id === id)).filter((w) => w !== undefined)
  return r ? { learned: pick(r.learned), again: pick(r.again) } : null
})
const CONFETTI = ['#F8E028', '#C8A8F8', '#B8D858', '#F8C890', '#fff', '#F8A800']
const confetti = prefersReducedMotion()
  ? []
  : Array.from({ length: 36 }, (_, i) => ({
      left: Math.random() * 100,
      color: CONFETTI[i % CONFETTI.length],
      dur: 2.5 + Math.random() * 2.5,
      delay: Math.random() * 3,
    }))

const timers: number[] = []
// 第一次過關才讓地圖演「走到下一關」；重玩舊關或按上一頁回來都不演
let firstClear = false
/** 這次拿到幾顆可用星星：第一次過關 3、重玩 1；重新整理後不知道就是 0（不顯示 +N） */
const gained = ref(0)
onMounted(() => {
  const same = session.bookId === props.bookId && session.unitId === props.unitId
  if (isReview.value && unit.value && same && !session.recorded) {
    session.review = progress.completeReview(
      props.bookId,
      unit.value.words.map((w) => w.id),
      session.mistakes,
    )
    session.gained = REVIEW_STARS
    session.recorded = true
  } else if (!isReview.value && unit.value && same && !session.recorded) {
    firstClear = !progress.recordsOf(props.bookId)[props.unitId]?.stars
    session.gained = progress.completeUnit(props.bookId, props.unitId, session.mistakes)
    session.recorded = true
  }
  if (same && session.gained) gained.value = session.gained
  sfx.win()
  ;[...Array(gained.value || (isReview.value ? 0 : 3)).keys()].forEach((i) =>
    timers.push(window.setTimeout(() => sfx.star(i), 1000 + i * 350)),
  )
  timers.push(window.setTimeout(() => void speech.speak('Good job!'), 1400))
})
onBeforeUnmount(() => {
  timers.forEach((t) => clearTimeout(t))
  speech.stop()
})

function next(): void {
  sfx.pop()
  goMap(firstClear ? { walk: String(unitIndex.value) } : {})
}
</script>

<template>
  <section class="screen reward bg-sky">
    <div class="backdrop" aria-hidden="true">
      <div class="rays no-motion-hide" aria-hidden="true" />
      <i
        v-for="(c, k) in confetti"
        :key="k"
        class="confetti"
        :style="{
          left: `${c.left}%`,
          background: c.color,
          animationDuration: `${c.dur}s`,
          animationDelay: `${c.delay}s`,
        }"
        aria-hidden="true"
      />
    </div>

    <h1 class="headline wine-bar no-scallop" :aria-label="titleText">
      <span v-for="([ch, zy], i) in TITLE" :key="i" :style="{ animationDelay: `${i * 0.12}s` }">
        <ZhuyinText v-if="zy" :text="ch" :zy="zy" />
        <template v-else>{{ ch }}</template>
      </span>
    </h1>

    <div
      class="stars3"
      :class="{ one: gained === 1 }"
      :aria-label="gained ? `得到 ${gained} 顆星` : titleText"
    >
      <span v-for="k in gained || (isReview ? 0 : 3)" :key="k" aria-hidden="true">⭐</span>
      <b v-if="gained" class="plus" aria-hidden="true">+{{ gained }}</b>
    </div>

    <BoboMascot class="reward-mascot" size="big" mood="dance" />

    <template v-if="isReview">
      <div v-if="reviewLists?.learned.length" class="sum card-frame">
        <div class="wine-bar">
          <ZhuyinText text="學會了" zy="ㄒㄩㄝˊ ㄏㄨㄟˋ ˙ㄌㄜ" />
        </div>
        <div class="mint chips">
          <span v-for="w in reviewLists.learned" :key="w.id" class="chip">
            <i v-if="w.pic.kind === 'emoji'" aria-hidden="true">{{ w.pic.char }}</i
            >{{ w.en }}
          </span>
        </div>
      </div>
      <div v-if="reviewLists?.again.length" class="sum card-frame">
        <div class="wine-bar">
          <ZhuyinText text="再練練" zy="ㄗㄞˋ ㄌㄧㄢˋ ㄌㄧㄢˋ" />
        </div>
        <div class="mint chips">
          <span v-for="w in reviewLists.again" :key="w.id" class="chip">
            <i v-if="w.pic.kind === 'emoji'" aria-hidden="true">{{ w.pic.char }}</i
            >{{ w.en }}
          </span>
        </div>
      </div>
    </template>
    <div v-else-if="unit" class="sum card-frame">
      <div class="wine-bar">
        <ZhuyinText text="今天學會了" zy="ㄐㄧㄣ ㄊㄧㄢ ㄒㄩㄝˊ ㄏㄨㄟˋ ˙ㄌㄜ" />
      </div>
      <div class="mint chips">
        <span v-for="w in unit.words" :key="w.id" class="chip">
          <i v-if="w.pic.kind === 'emoji'" aria-hidden="true">{{ w.pic.char }}</i
          >{{ w.en }}
        </span>
      </div>
    </div>

    <div class="bottom col">
      <button
        class="btn btn-primary"
        :aria-label="isReview ? '回地圖' : '回地圖，前往下一關'"
        @click="next"
      >
        <ZhuyinText text="回地圖" zy="ㄏㄨㄟˊ ㄉㄧˋ ㄊㄨˊ" />
      </button>
    </div>
  </section>
</template>

<style scoped>
.reward {
  align-items: center;
  justify-content: space-between;
  overflow-x: hidden;
  overflow-y: auto;
}
.backdrop {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
.rays {
  position: absolute;
  left: 50%;
  top: 38%;
  width: 900px;
  height: 900px;
  margin: -450px 0 0 -450px;
  border-radius: 50%;
  background: repeating-conic-gradient(
    rgba(255, 255, 255, 0.35) 0 10deg,
    rgba(255, 255, 255, 0) 10deg 20deg
  );
  animation: spin 30s linear infinite;
  mask: radial-gradient(circle, #000 8%, transparent 62%);
  pointer-events: none;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
.confetti {
  position: absolute;
  top: -30px;
  width: 12px;
  height: 18px;
  border-radius: 6px;
  animation: fall linear infinite;
  z-index: 1;
  pointer-events: none;
}
@keyframes fall {
  to {
    transform: translateY(110cqh) rotate(720deg);
  }
}
.headline {
  position: relative;
  z-index: 2;
  margin: 28px 0 0;
  min-width: 280px;
  height: 84px;
  padding: 0 30px;
  border-radius: var(--radius-pill);
  font-size: 36px;
  font-weight: 400;
  white-space: nowrap;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  box-shadow:
    0 6px 0 rgba(0, 0, 0, 0.12),
    0 0 0 4px var(--surface-hi);
}
.headline > span {
  display: inline-block;
  animation: letter 1s ease-in-out infinite;
}
@keyframes letter {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-6px) rotate(-3deg);
  }
}
.stars3 {
  position: relative;
  z-index: 2;
  display: flex;
  gap: 6px;
  margin-top: 8px;
}
.stars3 span {
  font-size: 64px;
  line-height: 1;
  animation: star-pop 0.7s cubic-bezier(0.3, 1.8, 0.5, 1) backwards;
}
.stars3 span:nth-child(1) {
  animation-delay: 0.3s;
}
.stars3 span:nth-child(2) {
  animation-delay: 0.6s;
  margin-top: -12px;
}
.stars3 span:nth-child(3) {
  animation-delay: 0.9s;
}
.stars3.one span:nth-child(1) {
  margin-top: -12px;
}
.plus {
  align-self: center;
  margin-left: 6px;
  padding: 0 16px;
  border-radius: var(--radius-pill);
  background: var(--surface);
  box-shadow: 0 0 0 4px var(--dialog-border);
  font-size: 34px;
  font-weight: 800;
  line-height: 1.5;
  animation: star-pop 0.7s cubic-bezier(0.3, 1.8, 0.5, 1) 1.2s backwards;
}
.reward .reward-mascot {
  position: relative;
  z-index: 2;
  margin-top: 4px;
}
.sum {
  position: relative;
  z-index: 2;
  width: calc(100% - 36px);
  max-width: 420px;
  margin-top: 6px;
}
.sum > .wine-bar {
  height: 50px;
  font-size: 26px;
}
.chips {
  margin: 22px 12px 12px;
  padding: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
}
.chip {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 46px;
  padding: 0 14px 0 8px;
  border-radius: var(--radius-pill);
  background: var(--surface-hi);
  font-size: 20px;
  font-weight: 800;
  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.06);
}
.chip i {
  font-style: normal;
  font-size: 26px;
}
.bottom {
  position: relative;
  z-index: 2;
  padding: 14px 18px 22px;
}
.bottom .btn {
  width: 100%;
  animation: pulse 1.4s ease-in-out infinite;
}
</style>
