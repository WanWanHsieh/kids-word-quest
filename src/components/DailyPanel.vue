<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { TaskId } from '@/lib/progressStorage'
import { allBonus, allGot, BOX_STARS, boxReady, canClaim, CARD_SIZE, QUIZ_GOAL } from '@/lib/daily'
import { useProgressStore } from '@/stores/progress'
import { burstFrom } from '@/composables/useBurst'
import { sfx } from '@/lib/sfx'
import ZhuyinText from '@/components/ZhuyinText.vue'

// 今日任務：做完的點一下拿星星，還沒做的點一下就帶去玩。集滿 7 個章開寶箱
const emit = defineEmits<{ close: []; go: [task: TaskId] }>()
const progress = useProgressStore()
const daily = computed(() => progress.data.daily)

const LOOK: Record<TaskId, { icon: string; text: string; zy: string }> = {
  review: { icon: '🏝️', text: '去複習島', zy: 'ㄑㄩˋ ㄈㄨˋ ㄒㄧˊ ㄉㄠˇ' },
  challenge: { icon: '🔥', text: '拼字大挑戰', zy: 'ㄆㄧㄣ ㄗˋ ㄉㄚˋ ㄊㄧㄠˇ ㄓㄢˋ' },
  quiz: { icon: '🐾', text: '考考你', zy: 'ㄎㄠˇ ㄎㄠˇ ㄋㄧˇ' },
  play: { icon: '🗺️', text: '玩一關', zy: 'ㄨㄢˊ ㄧˋ ㄍㄨㄢ' },
}
const rows = computed(() => {
  const d = daily.value
  return (d?.tasks ?? []).map((id) => ({
    id,
    ...LOOK[id],
    ready: !!d && canClaim(d, id),
    got: !!d && d.got.includes(id),
    step: id === 'quiz' && d ? `${d.quiz}/${QUIZ_GOAL}` : '',
  }))
})
const finished = computed(() => !!daily.value && allGot(daily.value))
/** 滿了就停在 7，多的章留到下一張 */
const stamps = computed(() => Math.min(CARD_SIZE, daily.value?.stamps ?? 0))
const full = computed(() => !!daily.value && boxReady(daily.value))
/** 剛蓋上去的章，跳一下 */
const fresh = ref(-1)
/** 剛打開寶箱 */
const opened = ref(false)

const panel = ref<HTMLElement | null>(null)
onMounted(() => panel.value?.focus({ preventScroll: true }))

function tap(id: TaskId, ev: Event): void {
  const row = rows.value.find((r) => r.id === id)
  if (!row || row.got) return
  if (!row.ready) return emit('go', id)
  burstFrom(ev.currentTarget as Element, 14)
  const n = progress.claimDaily(id)
  sfx.star(Math.min(2, n - 1))
  if (finished.value) {
    fresh.value = stamps.value - 1
    sfx.win()
  }
}
function open(ev: Event): void {
  if (!progress.openDailyBox()) return
  burstFrom(ev.currentTarget as Element, 30)
  sfx.win()
  fresh.value = -1
  opened.value = true
}
</script>

<template>
  <div class="mask" @click.self="emit('close')" @keydown.esc="emit('close')">
    <section
      ref="panel"
      class="daily card-frame"
      role="dialog"
      aria-modal="true"
      aria-label="今日任務"
      tabindex="-1"
    >
      <div class="wine-bar title">
        <ZhuyinText text="今日任務" zy="ㄐㄧㄣ ㄖˋ ㄖㄣˋ ㄨˋ" />
      </div>
      <button class="round-btn close" type="button" aria-label="關掉" @click="emit('close')">
        ✕
      </button>
      <div class="body">
        <button
          v-for="r in rows"
          :key="r.id"
          class="task"
          :class="{ ready: r.ready, got: r.got }"
          type="button"
          :disabled="r.got"
          :aria-label="`${r.text}${r.step ? `，${r.step}` : ''}，${r.got ? '拿過星星了' : r.ready ? '完成了，點一下拿 1 顆星' : '點一下去玩'}`"
          @click="tap(r.id, $event)"
        >
          <span class="icon" aria-hidden="true">{{ r.icon }}</span>
          <span class="name">
            <ZhuyinText :text="r.text" :zy="r.zy" />
            <small v-if="r.step && !r.got && !r.ready">{{ r.step }}</small>
          </span>
          <b class="prize" aria-hidden="true">{{ r.got ? '✅' : '⭐+1' }}</b>
        </button>
        <p v-if="daily" class="bonus" :class="{ got: finished }">
          <ZhuyinText text="全部完成" zy="ㄑㄩㄢˊ ㄅㄨˋ ㄨㄢˊ ㄔㄥˊ" />
          <b>{{ finished ? '✅' : `⭐+${allBonus(daily)} 🐾` }}</b>
        </p>

        <div class="card mint" :aria-label="`集點卡，${stamps} 個章，集滿 ${CARD_SIZE} 個開寶箱`">
          <template v-if="opened">
            <p class="win">
              <span class="chest" aria-hidden="true">🎁</span>
              <ZhuyinText
                :text="`得到 ${BOX_STARS} 顆星星！`"
                zy="ㄉㄜˊ ㄉㄠˋ ㄎㄜ ㄒㄧㄥ ㄒㄧㄥ"
              />
            </p>
          </template>
          <template v-else>
            <p class="card-title">
              <ZhuyinText text="集點卡" zy="ㄐㄧˊ ㄉㄧㄢˇ ㄎㄚˇ" />
              <b>{{ stamps }}/{{ CARD_SIZE }}</b>
            </p>
            <div class="stamps" aria-hidden="true">
              <span
                v-for="i in CARD_SIZE"
                :key="i"
                class="stamp"
                :class="{ on: i <= stamps, fresh: i - 1 === fresh }"
                >{{ i <= stamps ? '🐾' : i === CARD_SIZE ? '🎁' : '' }}</span
              >
            </div>
            <button v-if="full" class="btn btn-primary box-btn" type="button" @click="open">
              <span aria-hidden="true">🎁</span>
              <ZhuyinText text="打開寶箱" zy="ㄉㄚˇ ㄎㄞ ㄅㄠˇ ㄒㄧㄤ" />
            </button>
          </template>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.mask {
  position: absolute;
  inset: 0;
  z-index: 30;
  display: grid;
  grid-template-columns: minmax(0, 380px);
  justify-content: center;
  padding: 26px 18px;
  overflow-y: auto;
  background: rgba(88, 88, 88, 0.35);
}
.daily {
  position: relative;
  /* 上下置中；比畫面高時從頂端開始，才捲得到標題 */
  margin-block: auto;
  min-width: 0;
  outline: none;
  animation: pop-in 0.3s var(--ease-pop);
}
.title {
  font-size: 26px;
}
.close {
  position: absolute;
  top: -18px;
  right: -10px;
  z-index: 2;
}
.body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px 14px 16px;
}
.task {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 64px;
  padding: 4px 10px;
  border-radius: 20px;
  background: var(--surface-hi);
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.1);
  color: var(--text);
  font-size: min(22px, 5.4cqw);
  text-align: left;
}
.task:active:not(:disabled) {
  transform: translateY(3px);
}
.icon {
  flex: none;
  font-size: 30px;
  line-height: 1;
}
.name {
  flex: 1;
  min-width: 0;
}
.name small {
  margin-left: 6px;
  color: var(--plate-violet);
  font-weight: 800;
}
.prize {
  flex: none;
  padding: 2px 10px;
  border-radius: var(--radius-pill);
  background: var(--surface-2);
  font-size: 20px;
}
/* 做完了：整排變綠、星星跳一下，提醒點它 */
.task.ready {
  background: var(--leaf);
  box-shadow: 0 4px 0 var(--leaf-deep);
}
.task.ready .prize {
  background: var(--sun);
  animation: nudge 0.8s ease-in-out infinite alternate;
}
.task.got {
  background: var(--surface-mint);
  box-shadow: none;
}
.bonus {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin: 0;
  font-size: 20px;
}
.card {
  padding: 10px 12px 12px;
}
.card-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 0 8px;
  font-size: 20px;
}
.stamps {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 5px;
}
.stamp {
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  border: 2px dashed var(--text-muted);
  border-radius: 50%;
  font-size: min(20px, 5cqw);
  line-height: 1;
}
.stamp.on {
  border: none;
  background: var(--lavender);
}
.stamp.fresh {
  animation: stamp-in 0.6s var(--ease-pop) 0.2s backwards;
}
.box-btn {
  width: 100%;
  min-height: 60px;
  margin-top: 12px;
  font-size: 24px;
  animation: nudge 0.8s ease-in-out infinite alternate;
}
.win {
  margin: 0;
  font-size: 24px;
  text-align: center;
}
.chest {
  display: block;
  font-size: 64px;
  line-height: 1.2;
  animation: stamp-in 0.6s var(--ease-pop);
}
@keyframes nudge {
  to {
    transform: scale(1.06);
  }
}
@keyframes stamp-in {
  from {
    opacity: 0;
    transform: scale(2.4) rotate(-30deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .daily,
  .task.ready .prize,
  .stamp.fresh,
  .box-btn,
  .chest {
    animation: none;
  }
}
</style>
