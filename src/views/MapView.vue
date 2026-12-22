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
  <section v-if="book" class="screen map">
    <div class="hud">
      <div class="chip">
        ⭐ <b>{{ progress.totalStars(book.id) }}</b>
      </div>
      <div class="hud-btns">
        <FullscreenButton />
        <button
          class="iconbtn"
          :aria-label="progress.data.muted ? '打開音效' : '關掉音效'"
          @click="progress.toggleMuted()"
        >
          {{ progress.data.muted ? '🔕' : '🔔' }}
        </button>
      </div>
    </div>

    <div ref="scroller" class="scroll">
      <div class="inner" :style="{ height: `${height}px` }">
        <svg class="road" :width="width" :height="height" aria-hidden="true">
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
            🔒<span class="lock-label">{{ u.label }}</span>
          </template>
          <template v-else>
            {{ u.label }}
            <span v-if="states[i] === 'done'" class="badge">⭐⭐⭐</span>
            <span v-else-if="!walking" class="go"><ZhuyinText text="出發！" zy="ㄔㄨ ㄈㄚ" /></span>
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
  </section>
</template>

<style scoped>
.map {
  background: #8ec5ff;
}
.hud {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(env(safe-area-inset-top) / var(--s, 1));
  display: flex;
  justify-content: space-between;
  padding: 10px 12px;
  z-index: 10;
  pointer-events: none;
}
.hud > * {
  pointer-events: auto;
}
.hud-btns {
  display: flex;
  gap: 10px;
}
.scroll {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  position: relative;
}
.inner {
  position: relative;
  width: 100%;
  background: linear-gradient(
    to top,
    #7be495 0,
    #b8f2a0 10%,
    #a8f0ff 26%,
    #8ec5ff 55%,
    #c7a8ff 82%,
    #ffb6e1 100%
  );
}
.road {
  position: absolute;
  inset: 0;
  pointer-events: none;
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.road-base {
  stroke: #fff;
  stroke-opacity: 0.7;
  stroke-width: 30;
}
.road-dash {
  stroke: #7a5cfa;
  stroke-opacity: 0.35;
  stroke-width: 6;
  stroke-dasharray: 2 16;
}
.road-done {
  stroke: var(--yellow);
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
.node {
  position: absolute;
  width: 76px;
  height: 76px;
  margin: -38px 0 0 -38px;
  border-radius: 50%;
  font-size: 34px;
  font-weight: 900;
  display: grid;
  place-items: center;
  z-index: 3;
}
.node.done {
  background: radial-gradient(circle at 35% 30%, #fff2a0, #ffc928);
  box-shadow: 0 7px 0 #d99a00;
  color: #7a4a00;
}
.node.current {
  background: radial-gradient(circle at 35% 30%, #8cffb8, #27c86a);
  box-shadow: 0 8px 0 var(--green-d);
  color: #fff;
  width: 92px;
  height: 92px;
  margin: -46px 0 0 -46px;
  font-size: 44px;
  animation: pulse 1.2s ease-in-out infinite;
  z-index: 6;
}
.node.current::before {
  content: '';
  position: absolute;
  inset: -14px;
  border-radius: 50%;
  border: 5px solid #fff;
  opacity: 0.8;
  animation: ring 1.2s ease-out infinite;
}
.node.locked {
  background: #b9aee0;
  box-shadow: 0 6px 0 #8c7fc0;
  color: #fff;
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
  bottom: -18px;
  font-size: 18px;
  letter-spacing: -2px;
  white-space: nowrap;
}
.lock-label {
  position: absolute;
  bottom: -26px;
  font-size: 20px;
  color: #fff;
  text-shadow: 0 2px 0 #8c7fc0;
}
.go {
  position: absolute;
  left: 50%;
  translate: -50% 0;
  top: -84px;
  font-size: 26px;
  font-weight: 900;
  color: var(--ink);
  background: #fff;
  border-radius: 22px;
  padding: 4px 16px;
  white-space: nowrap;
  animation: hop 1s ease-in-out infinite;
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.15);
}
.go::after {
  content: '';
  position: absolute;
  bottom: -9px;
  left: 50%;
  margin-left: -9px;
  border: 9px solid transparent;
  border-top-color: #fff;
  border-bottom: 0;
}
.map-mascot {
  position: absolute;
  z-index: 4;
  transition:
    left 1.6s ease-in-out,
    top 1.6s ease-in-out;
  pointer-events: none;
}
@keyframes ring {
  from {
    transform: scale(0.85);
    opacity: 0.9;
  }
  to {
    transform: scale(1.3);
    opacity: 0;
  }
}
@keyframes hop {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-10px);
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
