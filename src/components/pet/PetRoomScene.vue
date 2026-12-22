<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import type { PetState } from '@/lib/progressStorage'
import type { FurnitureItem, PetKind } from '@/types/pet'
import { DEFAULT_ROOM, FLOOR_TOP, getItem, getOutfits, PET_H, ROOM_RATIO } from '@/data/petRoom'
import { clampSpot } from '@/lib/petRoom'
import { sfx } from '@/lib/sfx'
import type { DialogLine } from '@/components/BoboDialog.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'
import PetAvatar from './PetAvatar.vue'
import FurnitureArt from './FurnitureArt.vue'

// 小屋：一個比畫面寬、可以左右滑的長房間。家具用手指拖曳換位置；
// 寵物自己在地板上走來走去（只在目前看得到的範圍裡走，才不會走丟），點牠會跳一下、說一句話
const props = defineProps<{
  kind: PetKind
  look: PetState
  hop: boolean
  saying: DialogLine | null
  /** 真的擺出來的家具 id；試擺中還沒買的不能拖 */
  movable: readonly string[]
}>()
const emit = defineEmits<{
  tapPet: []
  /** 拖曳家具放開：新的位置（房間 %） */
  place: [id: string, x: number, y: number]
  /** 目前畫面中間在房間的哪裡（房間寬度 %），新家具擺這附近 */
  view: [x: number]
}>()

const reduced =
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

const room = computed(() => {
  const bg = getItem(props.look.background)
  return bg?.category === 'background' ? bg : DEFAULT_ROOM
})
const hat = computed(() => {
  const it = getItem(props.look.hat)
  return it?.category === 'hat' ? it : undefined
})
const outfits = computed(() => getOutfits(props.look.outfits))

// ── 家具與拖曳 ──
interface Shown {
  item: FurnitureItem
  x: number
  y: number
}
interface Drag {
  pointerId: number
  id: string
  item: FurnitureItem
  offX: number
  offY: number
  x: number
  y: number
  cx: number
  cy: number
}
const drag = ref<Drag | null>(null)

const furniture = computed<Shown[]>(() =>
  props.look.furniture.flatMap((f) => {
    const item = getItem(f.id)
    if (item?.category !== 'furniture') return []
    const d = drag.value
    if (d?.id === f.id) return [{ item, x: d.x, y: d.y }]
    // 存檔的位置再限制一次：以後改了房間或家具大小，舊位置也不會跑到牆上或地板外
    return [{ item, ...clampSpot(item, f.x, f.y) }]
  }),
)

/** 越下面的畫在越前面；地毯永遠貼地 */
function depth(y: number, place: FurnitureItem['place']): number {
  if (place === 'rug') return 1
  return 10 + Math.round(y * 10)
}

/** 寵物永遠在家具前面，不會被擋住（拖曳中的家具除外） */
const PET_Z = 3000

const scroller = ref<HTMLElement>()
const roomEl = ref<HTMLElement>()

/** 螢幕座標 → 房間 %（用實際畫出來的大小換算，畫面怎麼放大縮小都準） */
function toRoom(cx: number, cy: number): { x: number; y: number } {
  const r = roomEl.value?.getBoundingClientRect()
  if (!r || !r.width) return { x: 50, y: 50 }
  return { x: ((cx - r.left) / r.width) * 100, y: ((cy - r.top) / r.height) * 100 }
}

let raf = 0
/** 用手指時要先按住一下才拿起來，這樣在大件家具上滑也能捲動房間；滑鼠直接拿 */
const HOLD_MS = 220
let hold: { pointerId: number; f: Shown; x: number; y: number; timer: number } | null = null

function onDown(e: PointerEvent, f: Shown): void {
  if (e.button > 0 || drag.value || hold || !props.movable.includes(f.item.id)) return
  if (e.pointerType === 'mouse') {
    e.preventDefault()
    pickUp(e.pointerId, f, e.clientX, e.clientY, e.currentTarget as Element)
    return
  }
  const el = e.currentTarget as Element
  const h = { pointerId: e.pointerId, f, x: e.clientX, y: e.clientY, timer: 0 }
  h.timer = window.setTimeout(() => {
    hold = null
    pickUp(h.pointerId, h.f, h.x, h.y, el)
  }, HOLD_MS)
  hold = h
}
function pickUp(pointerId: number, f: Shown, cx: number, cy: number, el: Element): void {
  try {
    el.setPointerCapture(pointerId)
  } catch {
    return // 手指已經放開了
  }
  const p = toRoom(cx, cy)
  drag.value = {
    pointerId,
    id: f.item.id,
    item: f.item,
    offX: f.x - p.x,
    offY: f.y - p.y,
    x: f.x,
    y: f.y,
    cx,
    cy,
  }
  sfx.tap()
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(tick)
}
function cancelHold(): void {
  if (hold) clearTimeout(hold.timer)
  hold = null
}
function onMove(e: PointerEvent): void {
  if (hold?.pointerId === e.pointerId) {
    // 還沒拿起來就滑動了：當成要捲房間
    if (Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 10) cancelHold()
    return
  }
  const d = drag.value
  if (!d || d.pointerId !== e.pointerId) return
  d.cx = e.clientX
  d.cy = e.clientY
  follow()
}
function follow(): void {
  const d = drag.value
  if (!d) return
  const p = toRoom(d.cx, d.cy)
  const spot = clampSpot(d.item, p.x + d.offX, p.y + d.offY)
  d.x = spot.x
  d.y = spot.y
}
/** 拖到畫面邊邊時，房間自己捲過去 */
function tick(): void {
  const d = drag.value
  const sc = scroller.value
  if (!d || !sc) return
  const r = sc.getBoundingClientRect()
  const edge = r.width * 0.12
  const step = r.width * 0.02
  if (d.cx < r.left + edge) sc.scrollLeft -= step
  else if (d.cx > r.right - edge) sc.scrollLeft += step
  follow()
  raf = requestAnimationFrame(tick)
}
function onUp(e: PointerEvent): void {
  if (hold?.pointerId === e.pointerId) cancelHold()
  const d = drag.value
  if (!d || d.pointerId !== e.pointerId) return
  cancelAnimationFrame(raf)
  emit('place', d.id, d.x, d.y)
  sfx.pop()
  drag.value = null
}

// ── 左右捲動 ──
const atStart = ref(true)
const atEnd = ref(false)
let centerRatio = 0.5
function onScroll(): void {
  const sc = scroller.value
  if (!sc || !sc.scrollWidth) return
  atStart.value = sc.scrollLeft < 4
  atEnd.value = sc.scrollLeft > sc.scrollWidth - sc.clientWidth - 4
  centerRatio = (sc.scrollLeft + sc.clientWidth / 2) / sc.scrollWidth
  emit('view', centerRatio * 100)
}
function nudge(dir: -1 | 1): void {
  sfx.tap()
  const sc = scroller.value
  sc?.scrollBy({ left: dir * sc.clientWidth * 0.6, behavior: reduced ? 'auto' : 'smooth' })
}
/** 房間變大變小（商店打開、轉向）時，畫面中間保持在同一個地方 */
function keepCenter(): void {
  const sc = scroller.value
  if (!sc) return
  sc.scrollLeft = centerRatio * sc.scrollWidth - sc.clientWidth / 2
  onScroll()
}

// ── 寵物走路 ──
const pet = reactive({ x: 50, y: 90, face: 1, ms: 0, walking: false })
let walkTimer = 0
/** 目前畫面看得到的範圍（房間寬度 %），寵物只在這裡面走 */
function viewRange(): [number, number] {
  const sc = scroller.value
  if (!sc || !sc.scrollWidth) return [10, 90]
  const half = (PET_H * 0.5) / ROOM_RATIO
  const lo = (sc.scrollLeft / sc.scrollWidth) * 100 + half + 2
  const hi = ((sc.scrollLeft + sc.clientWidth) / sc.scrollWidth) * 100 - half - 2
  return lo < hi ? [lo, hi] : [(lo + hi) / 2, (lo + hi) / 2]
}
function walk(): void {
  const [lo, hi] = viewRange()
  const span = Math.min(hi - lo, 30)
  const x = Math.min(hi, Math.max(lo, pet.x + (Math.random() - 0.5) * 2 * span))
  const y = FLOOR_TOP + 22 + Math.random() * (97 - FLOOR_TOP - 22)
  // 換算成「房間高度」的距離，每秒走 16
  const dist = Math.hypot((x - pet.x) * ROOM_RATIO, y - pet.y)
  if (Math.abs(x - pet.x) > 0.5) pet.face = x > pet.x ? 1 : -1
  pet.ms = Math.max(400, (dist / 16) * 1000)
  pet.walking = dist > 1
  pet.x = x
  pet.y = y
  walkTimer = window.setTimeout(rest, pet.ms)
}
function rest(): void {
  pet.walking = false
  walkTimer = window.setTimeout(walk, 1500 + Math.random() * 2500)
}

let ro: ResizeObserver | undefined
onMounted(() => {
  const sc = scroller.value
  if (sc) {
    sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2
    onScroll()
    ro = new ResizeObserver(keepCenter)
    ro.observe(sc)
    // 拿起家具後，手指再怎麼滑都不要捲房間
    sc.addEventListener('touchmove', blockScroll, { passive: false })
  }
  if (!reduced) walkTimer = window.setTimeout(walk, 1200)
})
function blockScroll(e: TouchEvent): void {
  if (drag.value) e.preventDefault()
}
onBeforeUnmount(() => {
  cancelHold()
  scroller.value?.removeEventListener('touchmove', blockScroll)
  clearTimeout(walkTimer)
  cancelAnimationFrame(raf)
  ro?.disconnect()
})
</script>

<template>
  <div class="scene">
    <div ref="scroller" class="scroller" @scroll.passive="onScroll">
      <div ref="roomEl" class="room" :style="{ aspectRatio: `${ROOM_RATIO}` }">
        <div class="wall" :style="{ background: room.wall, height: `${FLOOR_TOP}%` }" />
        <div class="floor" :style="{ background: room.floor, top: `${FLOOR_TOP}%` }" />

        <div
          v-for="f in furniture"
          :key="f.item.id"
          class="furn"
          :class="{ lifted: drag?.id === f.item.id, rug: f.item.place === 'rug' }"
          role="img"
          :aria-label="`${f.item.name}，可以拖`"
          :style="{
            left: `${f.x}%`,
            top: `${f.y}%`,
            width: `${f.item.w / ROOM_RATIO}%`,
            height: `${f.item.h}%`,
            zIndex: drag?.id === f.item.id ? 5000 : depth(f.y, f.item.place),
          }"
          @pointerdown="onDown($event, f)"
          @pointermove="onMove"
          @pointerup="onUp"
          @pointercancel="onUp"
          @lostpointercapture="onUp"
        >
          <FurnitureArt :art="f.item.art" />
        </div>

        <div
          class="walker"
          :class="{ walking: pet.walking }"
          :style="{
            left: `${pet.x}%`,
            top: `${pet.y}%`,
            height: `${PET_H}%`,
            zIndex: PET_Z,
            transitionDuration: `${pet.ms}ms`,
          }"
        >
          <div v-if="saying" :key="saying.text" class="bubble" aria-live="polite">
            <ZhuyinText :text="saying.text" :zy="saying.zy" />
          </div>
          <button
            class="pet-btn"
            type="button"
            :aria-label="`${look.name}，點一下`"
            :style="{ transform: `scaleX(${pet.face})` }"
            @click="$emit('tapPet')"
          >
            <PetAvatar :pet="kind" :hat="hat" :outfits="outfits" :mood="hop ? 'hop' : 'idle'" />
          </button>
        </div>
      </div>
    </div>

    <button
      v-show="!atStart"
      class="nudge left"
      type="button"
      aria-label="往左看"
      @click="nudge(-1)"
    >
      ‹
    </button>
    <button v-show="!atEnd" class="nudge right" type="button" aria-label="往右看" @click="nudge(1)">
      ›
    </button>
  </div>
</template>

<style scoped>
.scene {
  position: relative;
  overflow: hidden;
  border-radius: var(--radius-card);
  border: 3px solid var(--surface-hi);
  box-shadow:
    0 0 0 4px var(--dialog-border),
    var(--shadow-block);
}
.scroller {
  height: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  overscroll-behavior-x: contain;
}
.scroller::-webkit-scrollbar {
  display: none;
}
.room {
  position: relative;
  height: 100%;
}
.wall {
  position: absolute;
  inset: 0 0 auto 0;
}
.floor {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  box-shadow: inset 0 6px 0 rgba(0, 0, 0, 0.06);
}
.furn {
  position: absolute;
  transform: translate(-50%, -100%);
  /* 在家具上左右滑還是能捲房間；按住一下才會拿起來 */
  touch-action: pan-x;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  cursor: grab;
  animation: pop-in 0.3s var(--ease-pop);
}
.furn.rug {
  transform: translate(-50%, -50%);
}
.furn.lifted {
  cursor: grabbing;
  filter: drop-shadow(0 10px 8px rgba(43, 27, 94, 0.25));
  animation: none;
}
.furn.lifted :deep(svg) {
  transform: scale(1.06) translateY(-3%);
  transform-origin: 50% 100%;
}
.walker {
  position: absolute;
  aspect-ratio: 160 / 170;
  transform: translate(-50%, -100%);
  transition-property: left, top;
  transition-timing-function: ease-in-out;
}
.walker.walking .pet-btn :deep(svg) {
  animation: waddle 0.36s ease-in-out infinite alternate;
  transform-origin: 50% 100%;
}
@keyframes waddle {
  from {
    transform: rotate(-4deg) translateY(0);
  }
  to {
    transform: rotate(4deg) translateY(-3%);
  }
}
.pet-btn {
  display: block;
  width: 100%;
  height: 100%;
  transition: transform 0.2s;
}
.bubble {
  position: absolute;
  left: 50%;
  bottom: 100%;
  transform: translateX(-50%);
  z-index: 3;
  padding: 4px 18px;
  border-radius: var(--radius-pill);
  background: var(--surface);
  border: 2px solid var(--surface-hi);
  box-shadow: 0 0 0 3px var(--dialog-border);
  font-size: 22px;
  white-space: nowrap;
  animation: pop-in 0.25s var(--ease-pop);
}
.nudge {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 2;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--surface);
  border: 3px solid var(--surface-hi);
  box-shadow: 0 0 0 3px var(--dialog-border);
  color: var(--text);
  font-size: 30px;
  line-height: 1;
  opacity: 0.92;
}
.nudge.left {
  left: 8px;
}
.nudge.right {
  right: 8px;
}
@media (prefers-reduced-motion: reduce) {
  .walker,
  .walker.walking .pet-btn :deep(svg) {
    transition: none;
    animation: none;
  }
}
</style>
