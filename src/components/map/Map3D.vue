<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { MapThemeId, Unit } from '@/types/content'
import { bossSpot, spotAt } from '@/lib/islandLayout'
import type { MapBoss } from '@/lib/boss'
import BossSpot from '@/components/boss/BossSpot.vue'
import { toFramePx, useFrame } from '@/composables/useFrame'
import { prefersReducedMotion } from '@/composables/useBurst'
import { MAP_LOOKS } from '@/lib/mapThemes'
import { ISLAND_LOOKS } from './islandLooks'
import { IslandScene, type PadState, type ScreenSpot } from './islandScene'

/*
 * 3D 小島地圖：底下是 three.js 畫的島，上面疊真正的按鈕（讀螢幕、鍵盤都能用）。
 * 只有在動的時候才重畫，停下來就不耗電。點關卡之後要做什麼由 MapView 決定。
 */
const props = defineProps<{
  theme: MapThemeId
  units: readonly Unit[]
  states: readonly PadState[]
  crowned: readonly boolean[]
  /** 寵物站在第幾關；walking 時會走過去，否則直接換位置 */
  mascotAt: number
  walking: boolean
  shaking: number
  popIndex: number
  rest: boolean
  bosses: readonly MapBoss[]
}>()
const emit = defineEmits<{
  tap: [i: number, ev: Event]
  boss: [rank: number, ev: Event]
  unsupported: []
}>()

const look = computed(() => MAP_LOOKS[props.theme])
/** 天空裡的雪花、泡泡、星星：位置固定，每次都一樣 */
const floats = Array.from({ length: 18 }, (_, k) => ({
  left: `${(k * 37 + 5) % 97}%`,
  '--top': `${(k * 23 + 3) % 58}%`,
  '--size': `${6 + ((k * 5) % 9)}px`,
  animationDelay: `${-((k * 1.7) % 12)}s`,
}))

const frame = useFrame()
const root = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const mascot = ref<HTMLElement | null>(null)
const nodes = ref<HTMLElement[]>([])
const foes = ref<HTMLElement[]>([])

const WALK_MS = 1600
const SHAKE_MS = 450
const POP_MS = 700

let scene: IslandScene | null = null
let raf = 0
let last = 0
/** 鏡頭在山路上的位置、要去的位置 */
let cam = props.mascotAt
let goal = props.mascotAt
let speed = 0
/** 寵物的位置 */
let pet = props.mascotAt
let walk: { from: number; to: number; t: number } | null = null
let shake: { i: number; t: number } | null = null
let pop: { i: number; t: number } | null = null

const clamp = (p: number) => Math.min(props.units.length - 1, Math.max(0, p))

function place(el: HTMLElement | null | undefined, s: ScreenSpot): void {
  if (!el) return
  el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`
  el.style.setProperty('--u', `${s.unit.toFixed(1)}px`)
  // 用透明而不是藏起來：鍵盤還是按得到，按到時鏡頭會轉過去
  el.classList.toggle('away', !s.visible)
}

/** 畫一格；回傳還有沒有東西在動 */
function draw(dt: number): boolean {
  if (!scene) return false
  let moving = false
  if (!drag) {
    if (Math.abs(speed) > 0.05) {
      goal = clamp(goal + speed * dt)
      speed *= Math.exp(-dt * 4)
      moving = true
    } else speed = 0
  }
  const gap = goal - cam
  if (Math.abs(gap) > 0.002) {
    cam += gap * (1 - Math.exp(-dt * (drag ? 18 : 6)))
    moving = true
  } else cam = goal

  let hop = 0
  if (walk) {
    walk.t = Math.min(1, walk.t + (dt * 1000) / WALK_MS)
    pet = walk.from + (walk.to - walk.from) * walk.t
    hop = prefersReducedMotion() ? 0 : Math.abs(Math.sin(walk.t * Math.PI * 3)) * 0.55
    if (walk.t >= 1) walk = null
    moving = true
  }
  if (shake) {
    shake.t += (dt * 1000) / SHAKE_MS
    const done = shake.t >= 1
    scene.shakePad(shake.i, done ? 0 : Math.sin(shake.t * Math.PI * 6) * 0.12)
    if (done) shake = null
    moving = true
  }
  if (pop) {
    pop.t = Math.min(1, pop.t + (dt * 1000) / POP_MS)
    scene.popPad(pop.i, 1.16 + Math.sin(pop.t * Math.PI) * 0.4)
    if (pop.t >= 1) pop = null
    moving = true
  }

  scene.render(cam)
  for (let i = 0; i < props.units.length; i++) place(nodes.value[i], scene.padSpot(i))
  props.bosses.forEach((b, i) => {
    const p = bossSpot(scene!.spots, b.after)
    place(foes.value[i], scene!.project(p.angle, p.r, p.y))
  })
  // 站在底座後面，數字才不會被擋住
  const s = spotAt(scene.spots, pet)
  place(mascot.value, scene.project(s.angle, s.r - 0.8, s.y + hop))
  return moving
}

// 跑不順就自動降畫質：只在連續移動時量（省電模式固定 30fps 約 33ms，不算慢）
let slow = 0
let canLower = true
function watchSpeed(ms: number): void {
  slow = ms > 40 ? slow + 1 : Math.max(0, slow - 1)
  if (slow < 12 || !canLower || !scene) return
  slow = 0
  canLower = scene.lowerQuality()
  resize()
}

function tick(now: number): void {
  raf = 0
  const ms = last ? now - last : 16
  if (last) watchSpeed(ms)
  last = now
  if (draw(Math.min(0.05, ms / 1000))) raf = requestAnimationFrame(tick)
  else last = 0
}
function wake(): void {
  if (!raf && scene) raf = requestAnimationFrame(tick)
}

function resize(): void {
  const el = root.value
  if (!el || !scene) return
  scene.resize(
    el.clientWidth,
    el.clientHeight,
    frame.value.scale * Math.min(window.devicePixelRatio || 1, 2),
  )
  draw(0)
}

function syncPads(): void {
  scene?.setPads(
    props.units.map((u, i) => ({ label: u.label, state: props.states[i] ?? 'locked' })),
  )
}

function focusOn(i: number, smooth: boolean): void {
  speed = 0
  goal = clamp(i)
  if (!smooth || prefersReducedMotion()) cam = goal
  wake()
}
defineExpose({ focusOn })

// 滑動：左右或上下都可以，沿著山路往前後看
const PX_PER_STEP = 130
let drag: {
  id: number
  x: number
  y: number
  from: number
  at: number
  axis: 'x' | 'y' | null
} | null = null
let swallowClick = false
function onDown(e: PointerEvent): void {
  if (drag || (e.pointerType === 'mouse' && e.button !== 0)) return
  swallowClick = false
  speed = 0
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: cam, at: e.timeStamp, axis: null }
}
function onMove(e: PointerEvent): void {
  if (!drag || e.pointerId !== drag.id) return
  const dx = toFramePx(e.clientX - drag.x)
  const dy = toFramePx(e.clientY - drag.y)
  if (!drag.axis) {
    // 小孩點的時候手指會滑一點點，這樣還是算點
    if (Math.hypot(dx, dy) < 16) return
    // 方向一開始就定下來，斜著滑才不會來回跳
    drag.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
    root.value?.setPointerCapture(e.pointerId)
  }
  const next = clamp(drag.from + (drag.axis === 'x' ? -dx : dy) / PX_PER_STEP)
  const dt = Math.max(1, e.timeStamp - drag.at) / 1000
  speed = speed * 0.6 + ((next - goal) / dt) * 0.4
  drag.at = e.timeStamp
  goal = next
  wake()
}
function onUp(e: PointerEvent): void {
  if (!drag || e.pointerId !== drag.id) return
  swallowClick = drag.axis !== null && e.type === 'pointerup'
  // 停住一下才放手：不要再往前滑
  if (!drag.axis || e.timeStamp - drag.at > 80) speed = 0
  speed = Math.max(-9, Math.min(9, speed))
  drag = null
  wake()
}
/** 拖完放手時不要當成點關卡 */
function onClickCapture(e: MouseEvent): void {
  if (!swallowClick) return
  swallowClick = false
  e.stopPropagation()
  e.preventDefault()
}
function onWheel(e: WheelEvent): void {
  goal = clamp(goal - Math.sign(e.deltaY) * 0.5)
  wake()
}

watch(
  () => [props.units, props.states],
  () => {
    syncPads()
    wake()
  },
)
watch(() => props.bosses, wake, { flush: 'post' })
watch(
  () => props.mascotAt,
  (to) => {
    if (props.walking) walk = { from: pet, to, t: 0 }
    else {
      walk = null
      pet = to
    }
    wake()
  },
)
watch(
  () => props.shaking,
  (i) => {
    if (i < 0) return
    if (shake) scene?.shakePad(shake.i, 0)
    shake = { i, t: 0 }
    wake()
  },
)
watch(
  () => props.popIndex,
  (i) => {
    if (i < 0) return
    pop = { i, t: 0 }
    wake()
  },
)
watch(frame, resize)

let ro: ResizeObserver | null = null
function onLost(e: Event): void {
  e.preventDefault()
  emit('unsupported')
}
onMounted(() => {
  if (!canvas.value || !root.value) return
  try {
    scene = new IslandScene(canvas.value, ISLAND_LOOKS[props.theme])
    syncPads()
  } catch {
    scene?.dispose()
    scene = null
    emit('unsupported')
    return
  }
  canvas.value.addEventListener('webglcontextlost', onLost)
  ro = new ResizeObserver(resize)
  ro.observe(root.value)
  resize()
  // 字型載好後數字要重畫一次
  void document.fonts?.load('800 84px Nunito').then(() => {
    if (!scene) return
    syncPads()
    wake()
  })
})
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  ro?.disconnect()
  canvas.value?.removeEventListener('webglcontextlost', onLost)
  scene?.dispose()
  scene = null
})
</script>

<template>
  <div
    ref="root"
    class="map3d"
    :style="{ background: look.sky }"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
    @click.capture="onClickCapture"
    @wheel.passive="onWheel"
  >
    <template v-if="look.float === 'cloud'">
      <span v-for="k in 3" :key="k" class="cloud" :class="`c${k}`" aria-hidden="true" />
    </template>
    <!-- 在島的後面飄，不會擋到數字 -->
    <template v-else>
      <i
        v-for="(f, k) in floats"
        :key="k"
        class="float"
        :class="look.float"
        :style="f"
        aria-hidden="true"
      />
    </template>
    <canvas ref="canvas" aria-hidden="true" />
    <button
      v-for="(u, i) in units"
      :key="u.id"
      ref="nodes"
      class="node"
      :class="states[i]"
      :aria-label="`第 ${u.label} 關${states[i] === 'locked' ? '，還沒打開' : ''}${crowned[i] ? '，拿到皇冠' : ''}`"
      @click="emit('tap', i, $event)"
      @focus="($event.target as HTMLElement).matches(':focus-visible') && focusOn(i, true)"
    >
      <span v-if="states[i] === 'locked'" class="lock" aria-hidden="true">🔒</span>
      <span v-else-if="states[i] === 'done'" class="badge" aria-hidden="true"
        >⭐⭐⭐<template v-if="crowned[i]">👑</template></span
      >
      <span v-else-if="rest" class="moon" aria-hidden="true">🌙</span>
    </button>
    <div v-for="b in bosses" :key="`boss-${b.rank}`" ref="foes" class="foe">
      <BossSpot
        :theme="theme"
        :rank="b.rank"
        :beaten="b.beaten"
        @click="emit('boss', b.rank, $event)"
        @focus="($event.target as HTMLElement).matches(':focus-visible') && focusOn(b.after, true)"
      />
    </div>
    <div ref="mascot" class="walker"><slot /></div>
  </div>
</template>

<style scoped>
.map3d {
  position: relative;
  flex: 1;
  min-height: 0;
  margin-top: 12px;
  /* clip：鍵盤選到畫面外的關卡時，瀏覽器才不會把整塊捲走 */
  overflow: hidden;
  overflow: clip;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  cursor: grab;
}
canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.node,
.foe,
.walker {
  position: absolute;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  transition: opacity 0.2s;
}
.node.away,
.foe.away,
.walker.away {
  opacity: 0;
  pointer-events: none;
}
/* 看不見的點擊範圍：比底座大一點，至少 52px */
.node::before {
  content: '';
  position: absolute;
  width: max(52px, calc(var(--u) * 1.5));
  height: max(52px, calc(var(--u) * 1.05));
  transform: translate(-50%, -50%);
  border-radius: 50%;
}
.node:focus-visible {
  outline: none;
}
.node:focus-visible::before {
  outline: 4px solid var(--menu-violet-deep);
}
.node.current::after {
  content: '';
  position: absolute;
  width: calc(var(--u) * 1.75);
  height: calc(var(--u) * 1.05);
  margin: calc(var(--u) * -0.47) 0 0 calc(var(--u) * -0.875);
  border: 5px solid #fff;
  border-radius: 50%;
  pointer-events: none;
  animation: ring 1.4s ease-out infinite;
}
.badge,
.lock,
.moon {
  position: absolute;
  pointer-events: none;
  line-height: 1;
  white-space: nowrap;
}
.badge {
  top: calc(var(--u) * 0.36);
  transform: translateX(-50%);
  font-size: calc(var(--u) * 0.3);
  letter-spacing: -1px;
}
.lock {
  left: calc(var(--u) * 0.3);
  top: calc(var(--u) * -0.5);
  font-size: calc(var(--u) * 0.32);
}
.moon {
  left: calc(var(--u) * 0.4);
  top: calc(var(--u) * -0.5);
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: #3b3f7a;
  box-shadow: 0 0 0 3px var(--surface-hi);
  font-size: 26px;
}
.walker {
  z-index: 1;
  pointer-events: none;
}
/* 魔王站在路的外側，比寵物小一點 */
.foe .boss-spot {
  position: absolute;
  bottom: 0;
  width: calc(var(--u) * 1.25);
  height: calc(var(--u) * 1.33);
  margin-left: calc(var(--u) * -0.625);
}
.foe.away .boss-spot {
  pointer-events: none;
}
/* 目前這關疊在寵物前面，才不會點到寵物 */
.node.current {
  z-index: 2;
}
/* 轉到山背面：看不見就不能點 */
.map3d .walker.away > :slotted(*) {
  visibility: hidden;
}
/* 腳站在那一點上 */
.map3d .walker > :slotted(*) {
  position: absolute;
  left: 0;
  bottom: 0;
  width: calc(var(--u) * 1.75);
  height: calc(var(--u) * 1.9);
  margin-left: calc(var(--u) * -0.875);
}
.cloud {
  position: absolute;
  width: 90px;
  height: 30px;
  border-radius: 30px;
  background: #fff;
  opacity: 0.85;
  animation: drift 40s linear infinite;
}
.cloud::before {
  content: '';
  position: absolute;
  left: 20px;
  bottom: 8px;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: #fff;
}
.c1 {
  top: 12%;
}
.c2 {
  top: 5%;
  scale: 0.7;
  animation-delay: -16s;
}
.c3 {
  top: 24%;
  scale: 0.55;
  animation-delay: -29s;
}
.float {
  position: absolute;
  top: var(--top);
  width: var(--size);
  height: var(--size);
  border-radius: 50%;
  background: #fff;
  pointer-events: none;
}
.float.snow {
  opacity: 0.9;
  animation: fall 12s linear infinite;
}
.float.bubble {
  width: calc(var(--size) * 1.8);
  height: calc(var(--size) * 1.8);
  border: 2px solid rgba(255, 255, 255, 0.9);
  background: rgba(255, 255, 255, 0.3);
  animation: fall 12s linear infinite reverse;
}
.float.star {
  width: calc(var(--size) * 0.45);
  height: calc(var(--size) * 0.45);
  background: #fff6c8;
  animation: twinkle 3s ease-in-out infinite;
}
@keyframes fall {
  from {
    top: -4%;
  }
  to {
    top: 62%;
  }
}
@keyframes twinkle {
  50% {
    opacity: 0.25;
  }
}
@keyframes drift {
  from {
    left: -110px;
  }
  to {
    left: calc(100% + 20px);
  }
}
@keyframes ring {
  from {
    transform: scale(0.85);
    opacity: 1;
  }
  to {
    transform: scale(1.25);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .cloud,
  .float,
  .node.current::after {
    animation: none;
  }
  .c1 {
    left: 8%;
  }
  .c2 {
    left: 70%;
  }
  .c3 {
    left: 40%;
  }
}
</style>
