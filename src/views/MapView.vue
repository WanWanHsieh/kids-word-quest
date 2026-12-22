<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getBook } from '@/data/books'
import { gamesForUnit } from '@/games'
import { useProgressStore, unitStates } from '@/stores/progress'
import { useSessionStore } from '@/stores/session'
import { useSpeech } from '@/composables/useSpeech'
import { burstFrom } from '@/composables/useBurst'
import { sfx } from '@/lib/sfx'
import { decorations, mapHeight, nodePoint, smoothPath } from '@/lib/mapLayout'
import BoboMascot from '@/components/BoboMascot.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'
import FullscreenButton from '@/components/FullscreenButton.vue'
import BoboDialog, { type DialogLine } from '@/components/BoboDialog.vue'
import PetAvatar from '@/components/pet/PetAvatar.vue'
import { getItem, getPet } from '@/data/petRoom'

const props = defineProps<{ bookId: string }>()
const route = useRoute()
const router = useRouter()
const progress = useProgressStore()
const session = useSessionStore()
const speech = useSpeech()

const book = computed(() => getBook(props.bookId))
const units = computed(() => book.value?.units ?? [])
const states = computed(() =>
  book.value ? unitStates(book.value, progress.recordsOf(book.value.id)) : [],
)
const currentIndex = computed(() => {
  const i = states.value.indexOf('current')
  return i >= 0 ? i : units.value.length - 1
})

// 寵物小屋入口：孵過蛋就顯示自己的寵物，還沒孵是一顆蛋
const myPet = computed(() => getPet(progress.data.pet?.kind))
const myHat = computed(() => {
  const it = getItem(progress.data.pet?.hat)
  return it?.category === 'hat' ? it : undefined
})
const myOutfit = computed(() => {
  const it = getItem(progress.data.pet?.outfit)
  return it?.category === 'outfit' ? it : undefined
})
function goPetRoom(): void {
  sfx.pop()
  void router.push({ name: 'pet' })
}

// 啵啵的話：先說這關要學幾個字，再說出發
const COUNT_ZY: Record<number, [string, string]> = {
  1: ['一', 'ㄧ'],
  2: ['二', 'ㄦˋ'],
  3: ['三', 'ㄙㄢ'],
  4: ['四', 'ㄙˋ'],
  5: ['五', 'ㄨˇ'],
  6: ['六', 'ㄌㄧㄡˋ'],
  7: ['七', 'ㄑㄧ'],
  8: ['八', 'ㄅㄚ'],
  9: ['九', 'ㄐㄧㄡˇ'],
  10: ['十', 'ㄕˊ'],
}
const dialogLines = computed<DialogLine[]>(() => {
  const go: DialogLine = { text: '‹出發›！', zy: 'ㄔㄨ ㄈㄚ' }
  const c = COUNT_ZY[units.value[currentIndex.value]?.words.length ?? 0]
  return c ? [{ text: `學‹${c[0]}›個字！`, zy: `ㄒㄩㄝˊ ${c[1]} ˙ㄍㄜ ㄗˋ` }, go] : [go]
})

// 版面：寬度跟著容器
const scroller = ref<HTMLElement | null>(null)
const width = ref(400)
const height = computed(() => mapHeight(units.value.length))
const points = computed(() =>
  units.value.map((_, i) => nodePoint(i, width.value, units.value.length)),
)
const roadAll = computed(() => smoothPath(points.value))
const roadDone = computed(() =>
  smoothPath(points.value.slice(0, Math.max(currentIndex.value + 1, 1))),
)
const decos = computed(() => decorations(height.value))

// 吉祥物位置；剛過關時從上一關走過來
const walkFrom = Number(route.query.walk)
const willWalk =
  route.query.walk !== undefined &&
  Number.isInteger(walkFrom) &&
  walkFrom >= 0 &&
  walkFrom < currentIndex.value
const mascotAt = ref(willWalk ? walkFrom : currentIndex.value)
const walking = ref(false)
const popIndex = ref(-1)
const mascotPos = computed(() => {
  const p = points.value[mascotAt.value] ?? { x: 0, y: 0 }
  // 站在下一關的反方向，才不會擋住下一關
  const next = points.value[mascotAt.value + 1]
  const standRight = next ? next.x < p.x : p.x < width.value / 2
  return { left: standRight ? p.x + 52 : p.x - 140, top: p.y - 80, flip: standRight }
})

function focus(i: number, smooth: boolean): void {
  const el = scroller.value
  const p = points.value[i]
  if (!el || !p) return
  el.scrollTo({ top: p.y - el.clientHeight / 2, behavior: smooth ? 'smooth' : 'auto' })
}

let ro: ResizeObserver | null = null
const timers: number[] = []
onMounted(async () => {
  const el = scroller.value
  if (el) {
    width.value = el.clientWidth
    ro = new ResizeObserver(() => (width.value = el.clientWidth))
    ro.observe(el)
  }
  if (!book.value) {
    void router.replace('/')
    return
  }
  await nextTick()
  if (willWalk) {
    focus(walkFrom, false)
    timers.push(
      window.setTimeout(() => {
        walking.value = true
        mascotAt.value = currentIndex.value
        focus(currentIndex.value, true)
        sfx.tap()
      }, 900),
      window.setTimeout(() => {
        walking.value = false
        popIndex.value = currentIndex.value
        sfx.ok()
        burstFrom(document.querySelector('.node.current'), 14)
        router.replace({ query: {} })
      }, 2700),
    )
  } else {
    focus(currentIndex.value, false)
  }
})
onBeforeUnmount(() => {
  ro?.disconnect()
  timers.forEach((t) => clearTimeout(t))
})

const shaking = ref(-1)
async function tapNode(i: number, ev: Event): Promise<void> {
  const unit = units.value[i]
  const b = book.value
  if (!unit || !b) return
  if (states.value[i] === 'locked') {
    sfx.lock()
    shaking.value = -1
    await nextTick()
    shaking.value = i
    return
  }
  sfx.pop()
  burstFrom(ev.currentTarget as Element, 10)
  await speech.ready()
  const games = gamesForUnit(unit, { speechAvailable: speech.status.value === 'available' })
  session.start(
    b.id,
    unit.id,
    games.map((g) => g.id),
  )
  timers.push(
    window.setTimeout(
      () => router.push({ name: 'learn', params: { bookId: b.id, unitId: unit.id } }),
      350,
    ),
  )
}
</script>

<template>
  <section v-if="book" class="screen map bg-lav">
    <header class="hdr wine-bar">
      <span class="hdr-title"
        ><ZhuyinText text="單字冒險島" zy="ㄉㄢ ㄗˋ ㄇㄠˋ ㄒㄧㄢˇ ㄉㄠˇ"
      /></span>
      <span class="stars-pill" :aria-label="`${progress.totalStars(book.id)} 顆星星`">
        <span aria-hidden="true">⭐</span><b>{{ progress.totalStars(book.id) }}</b>
      </span>
    </header>

    <div class="violet-bar viol">
      <span class="ttl"
        ><span aria-hidden="true">{{ book.cover }}</span> {{ book.title }}</span
      >
      <FullscreenButton />
      <button
        class="round-btn"
        :aria-label="progress.data.muted ? '打開音效' : '關掉音效'"
        @click="progress.toggleMuted()"
      >
        {{ progress.data.muted ? '🔕' : '🔔' }}
      </button>
    </div>

    <div ref="scroller" class="scroll">
      <div class="inner" :style="{ height: `${height}px` }">
        <svg class="road" :width="width" :height="height" aria-hidden="true">
          <path :d="roadAll" class="road-edge" />
          <path :d="roadAll" class="road-base" />
          <path :d="roadAll" class="road-dash" />
          <path :d="roadDone" class="road-done" />
        </svg>

        <span
          v-for="(d, k) in decos"
          :key="`d${k}`"
          class="decor"
          :style="{ left: `${d.leftPct}%`, top: `${d.top}px`, animationDelay: `${d.delay}s` }"
          aria-hidden="true"
          >{{ d.char }}</span
        >
        <span
          v-for="k in 4"
          :key="`c${k}`"
          class="cloud no-motion-hide"
          :style="{ top: `${80 + (k - 1) * 430}px`, animationDelay: `${-k * 5}s` }"
          aria-hidden="true"
          >☁️</span
        >

        <button
          v-for="(u, i) in units"
          :key="u.id"
          class="node"
          :class="[states[i], { pop: popIndex === i, shake: shaking === i }]"
          :style="{ left: `${points[i]?.x}px`, top: `${points[i]?.y}px` }"
          :aria-label="`第 ${u.label} 關${states[i] === 'locked' ? '，還沒打開' : ''}`"
          @click="tapNode(i, $event)"
          @animationend="shaking === i && (shaking = -1)"
        >
          <template v-if="states[i] === 'locked'">
            <span aria-hidden="true">🔒</span><span class="lock-label">{{ u.label }}</span>
          </template>
          <template v-else>
            {{ u.label }}
            <template v-if="states[i] === 'done'">
              <span class="chk" aria-hidden="true">✓</span>
              <span class="badge" aria-hidden="true">⭐⭐⭐</span>
            </template>
          </template>
        </button>

        <BoboMascot
          class="map-mascot"
          :mood="walking ? 'walk' : 'idle'"
          :flip="mascotPos.flip"
          :style="{ left: `${mascotPos.left}px`, top: `${mascotPos.top}px` }"
        />
      </div>
    </div>

    <button
      class="pet-door"
      :aria-label="`寵物小屋，可以用的星星 ${progress.data.wallet} 顆`"
      @click="goPetRoom"
    >
      <span class="door-pic" aria-hidden="true">
        <PetAvatar v-if="myPet" :pet="myPet" :hat="myHat" :outfit="myOutfit" />
        <template v-else>🥚</template>
      </span>
      <span class="door-lbl" aria-hidden="true"
        ><ZhuyinText text="寵物小屋" zy="ㄔㄨㄥˇ ㄨˋ ㄒㄧㄠˇ ㄨ"
      /></span>
      <span class="door-stars" aria-hidden="true">⭐ {{ progress.data.wallet }}</span>
    </button>

    <BoboDialog class="map-dialog" :lines="dialogLines" />
  </section>
</template>

<style scoped>
.map {
  padding-top: 0;
}
.hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: calc(env(safe-area-inset-top) / var(--s, 1) + 14px) 18px 12px;
  font-size: 26px;
  white-space: nowrap;
  z-index: 11;
}
.viol {
  gap: 6px;
  margin: 22px 16px 0;
  padding: 0 8px 0 22px;
  z-index: 10;
}
.viol .ttl {
  text-align: left;
  font-size: 20px;
  font-weight: 800;
  overflow: hidden;
  text-overflow: ellipsis;
}
.scroll {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  position: relative;
  margin-top: 12px;
  /* 底下留一塊給啵啵的對話框，捲到最底時第 1 關不會被蓋住 */
  padding-bottom: 150px;
  background: #c9e08a;
}
.inner {
  position: relative;
  width: 100%;
  background:
    radial-gradient(rgba(255, 255, 255, 0.18) 4px, transparent 4.5px) 0 0 / 34px 34px,
    radial-gradient(rgba(255, 255, 255, 0.18) 4px, transparent 4.5px) 17px 17px / 34px 34px,
    linear-gradient(to top, #c9e08a 0, #dcd0f6 12%, #c8a8f8 58%, #d8c8f8 100%);
}
.road {
  position: absolute;
  inset: 0;
  pointer-events: none;
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.road-edge {
  stroke: var(--surface-hi);
  stroke-opacity: 0.8;
  stroke-width: 40;
}
.road-base {
  stroke: var(--surface);
  stroke-width: 30;
}
.road-dash {
  stroke: var(--line);
  stroke-width: 5;
  stroke-dasharray: 2 14;
}
.road-done {
  stroke: var(--sun);
  stroke-width: 12;
}
.decor {
  position: absolute;
  font-size: 38px;
  animation: sway 3s ease-in-out infinite;
  transform-origin: 50% 100%;
  pointer-events: none;
}
.cloud {
  position: absolute;
  font-size: 64px;
  opacity: 0.9;
  animation: drift 18s linear infinite;
  pointer-events: none;
}
@keyframes sway {
  0%,
  100% {
    transform: rotate(-6deg);
  }
  50% {
    transform: rotate(6deg);
  }
}
@keyframes drift {
  from {
    transform: translateX(-120px);
  }
  to {
    transform: translateX(620px);
  }
}
/* 關卡：灰白圓角方塊；現在這關是 sun 黃 + 白框 + 橘框，鎖住的是灰框 */
.node {
  position: absolute;
  width: 76px;
  height: 76px;
  margin: -38px 0 0 -38px;
  border-radius: var(--radius-card);
  background: var(--surface-2);
  box-shadow: 0 5px 0 rgba(0, 0, 0, 0.1);
  color: var(--text);
  font-size: 34px;
  font-weight: 800;
  display: grid;
  place-items: center;
  z-index: 3;
}
.node.done .chk {
  position: absolute;
  top: -8px;
  right: -8px;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--leaf);
  color: var(--text);
  font-size: 18px;
  line-height: 30px;
  text-align: center;
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.12);
}
.node.current {
  background: var(--sun);
  box-shadow:
    0 0 0 6px var(--surface-hi),
    0 0 0 9px var(--tooltip-border);
  width: 92px;
  height: 92px;
  margin: -46px 0 0 -46px;
  border-radius: 28px;
  font-size: 44px;
  animation: pulse 1.2s ease-in-out infinite;
  z-index: 6;
}
.node.current::before {
  content: '';
  position: absolute;
  inset: -16px;
  border-radius: 40px;
  border: 4px solid var(--surface-hi);
  opacity: 0.8;
  animation: ring 1.2s ease-out infinite;
}
.node.locked {
  background: var(--surface-2);
  box-shadow: inset 0 0 0 3px var(--line);
  font-size: 28px;
}
.node.pop {
  animation: unlock-pop 0.9s cubic-bezier(0.3, 1.6, 0.5, 1);
}
.node.shake {
  animation: shake 0.45s;
}
.badge {
  position: absolute;
  bottom: -20px;
  font-size: 18px;
  letter-spacing: -2px;
  white-space: nowrap;
}
.lock-label {
  position: absolute;
  bottom: -30px;
  padding: 0 12px;
  border-radius: var(--radius-pill);
  background: var(--surface);
  font-size: 18px;
  line-height: 1.4;
  color: var(--text);
}
.map-mascot {
  position: absolute;
  z-index: 4;
  transition:
    left 1.6s ease-in-out,
    top 1.6s ease-in-out;
  pointer-events: none;
}
.pet-door {
  position: absolute;
  right: 14px;
  bottom: calc(env(safe-area-inset-bottom) / var(--s, 1) + 172px);
  z-index: 12;
  width: 136px;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 6px 10px;
  background: var(--surface);
  border: 2px solid var(--surface-hi);
  border-radius: 26px;
  box-shadow:
    0 0 0 4px var(--dialog-border),
    var(--shadow-block);
  transition: transform 0.15s var(--ease-pop);
}
.pet-door:active {
  transform: translateY(3px);
}
.door-pic {
  width: 64px;
  height: 64px;
  display: grid;
  place-items: center;
  font-size: 48px;
  line-height: 1;
}
.door-pic :deep(.pet) {
  width: 64px;
}
.door-lbl {
  white-space: nowrap;
  font-size: 18px;
  line-height: 1.3;
}
.door-stars {
  margin-top: 2px;
  padding: 0 12px;
  border-radius: var(--radius-pill);
  background: var(--sun);
  font-size: 18px;
  font-weight: 800;
  line-height: 1.6;
}
.map .map-dialog {
  position: absolute;
  left: 20px;
  right: 20px;
  bottom: calc(env(safe-area-inset-bottom) / var(--s, 1) + 26px);
  z-index: 12;
}
@keyframes ring {
  from {
    transform: scale(0.9);
    opacity: 0.9;
  }
  to {
    transform: scale(1.2);
    opacity: 0;
  }
}
@keyframes unlock-pop {
  0% {
    transform: scale(0.4) rotate(-30deg);
  }
  60% {
    transform: scale(1.3) rotate(10deg);
  }
  100% {
    transform: scale(1);
  }
}
</style>
