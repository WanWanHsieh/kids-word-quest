<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import type { PetState } from '@/lib/progressStorage'
import type { FurnitureItem, PetKind } from '@/types/pet'
import type { Word } from '@/types/content'
import { getRoom, FLOOR_TOP, getItem, getOutfits, PET_H, ROOM_RATIO } from '@/data/petRoom'
import {
  actionFor,
  clampSpot,
  furnitureAt,
  petSpot,
  restSpot,
  type FurnitureSpot,
  type PetAction,
} from '@/lib/petRoom'
import { sfx } from '@/lib/sfx'
import type { DialogLine } from '@/components/BoboDialog.vue'
import PetAvatar from './PetAvatar.vue'
import FurnitureArt from './FurnitureArt.vue'
import GardenArt from './garden/GardenArt.vue'
import PetBubble from './PetBubble.vue'
import type { PetAsk } from '@/lib/petQuiz'

// 小屋：一個比畫面寬、可以左右滑的長房間。家具用手指拖曳換位置；
// 寵物自己在地板上走來走去（只在目前看得到的範圍裡走，才不會走丟），點牠會跳一下、說一句話。
// 寵物也可以拖：拖到家具上放開，牠就在那裡玩（床上睡覺、桌邊吃點心…），點牠或拖走就醒來。
// 點家具也有反應（落地燈開關燈、時鐘噹噹響…）
const props = defineProps<{
  kind: PetKind
  look: PetState
  hop: boolean
  saying: DialogLine | null
  /** 正在說的英文單字（跟 saying 不會同時有） */
  word: Word | null
  /** 寵物考考你：正在問哪個英文字；問的時候寵物停在原地等 */
  asking: PetAsk | null
  /** 用課本句子說 word */
  sentence: boolean
  /** 答對了，寵物跳舞 */
  dancing: boolean
  /** 真的擺出來的家具 id；試擺中還沒買的不能拖 */
  movable: readonly string[]
  /** 參觀別人的小屋：家具只能點，不能搬 */
  visiting?: boolean
  /** 正在播放的家具（電視、音響）、正在餵的魚池 */
  on?: string | null
  /** 固定在這間、不能搬的東西（花園的花圃和魚池） */
  fixtures?: readonly FurnitureSpot[]
}>()
/** 泡泡是整句英文，會碰到左右箭頭：先把箭頭藏起來 */
const wide = computed(
  () => props.sentence || (props.asking?.kind === 'sentence' && props.asking.text !== null),
)
const emit = defineEmits<{
  tapPet: []
  /** 點句子泡泡：再聽一次 */
  hear: []
  /** 拖曳家具放開：新的位置（房間 %） */
  place: [id: string, x: number, y: number]
  /** 目前畫面中間在房間的哪裡（房間寬度 %），新家具擺這附近 */
  view: [x: number]
  /** 點了家具：念它的英文 */
  name: [item: FurnitureItem]
}>()

const reduced =
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

const room = computed(() => {
  const bg = getItem(props.look.background)
  return bg?.category === 'background' ? bg : getRoom(props.look.room)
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
  sx: number
  sy: number
  /** 手指有沒有真的移動；沒移動就是「點一下」 */
  moved: boolean
}
const drag = ref<Drag | null>(null)
/** 手指移動超過這麼多 px 才算拖曳，不然是點一下 */
const TAP_SLOP = 8
/** 已經播過出場動畫的家具 */
const appeared = reactive(new Set<string>())

const furniture = computed<Shown[]>(() => [
  ...(props.fixtures ?? []),
  ...props.look.furniture.flatMap((f) => {
    const item = getItem(f.id)
    if (item?.category !== 'furniture') return []
    const d = drag.value
    if (d?.id === f.id) return [{ item, x: d.x, y: d.y }]
    // 存檔的位置再限制一次：以後改了房間或家具大小，舊位置也不會跑到牆上或地板外
    return [{ item, ...clampSpot(item, f.x, f.y) }]
  }),
])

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
/**
 * 手指或滑鼠一碰到家具就拿起來。
 * 以前手指要先按住一下，但 iPad 上常常在那之前就被當成捲動，家具完全拿不起來；
 * 現在家具上不能捲房間（touch-action: none），要捲就滑空白的地方。
 */
function onDown(e: PointerEvent, f: Shown): void {
  if (e.button > 0 || drag.value || carrying.value || !props.movable.includes(f.item.id)) return
  e.preventDefault()
  pickUp(e.pointerId, f, e.clientX, e.clientY, e.currentTarget as Element)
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
    sx: cx,
    sy: cy,
    moved: false,
  }
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(tick)
}
function onMove(e: PointerEvent): void {
  const d = drag.value
  if (!d || d.pointerId !== e.pointerId) return
  d.cx = e.clientX
  d.cy = e.clientY
  if (!d.moved && Math.hypot(d.cx - d.sx, d.cy - d.sy) > TAP_SLOP) {
    d.moved = true
    sfx.tap()
  }
  if (d.moved) follow()
}
function follow(): void {
  const d = drag.value
  if (!d) return
  const p = toRoom(d.cx, d.cy)
  const spot = clampSpot(d.item, p.x + d.offX, p.y + d.offY)
  d.x = spot.x
  d.y = spot.y
}
/** 拖到畫面邊邊時，房間自己捲過去（拖家具、拖寵物都是） */
function tick(): void {
  const d = drag.value?.moved ? drag.value : null
  const p = carrying.value?.moved ? carrying.value : null
  const sc = scroller.value
  if (!drag.value && !carrying.value) return
  if (!sc || (!d && !p)) {
    raf = requestAnimationFrame(tick)
    return
  }
  const cx = (d ?? p)!.cx
  const r = sc.getBoundingClientRect()
  const edge = r.width * 0.12
  const step = r.width * 0.02
  if (cx < r.left + edge) sc.scrollLeft -= step
  else if (cx > r.right - edge) sc.scrollLeft += step
  if (d) follow()
  else carry()
  raf = requestAnimationFrame(tick)
}
/** cancelled：系統手勢打斷（pointercancel／沒有 pointerup 就失去 capture），沒移動也不算點一下 */
function onUp(e: PointerEvent, cancelled = false): void {
  const d = drag.value
  if (!d || d.pointerId !== e.pointerId) return
  cancelAnimationFrame(raf)
  drag.value = null
  if (!d.moved) {
    if (!cancelled) {
      poke(d.item)
      emit('name', d.item)
    }
    return
  }
  emit('place', d.id, d.x, d.y)
  sfx.pop()
}

// ── 點家具的反應 ──
/** 參觀時、固定的東西不能拿起來，點一下照樣有反應、念英文 */
function onFurnClick(item: FurnitureItem): void {
  if (!props.visiting && !item.fixed) return
  poke(item)
  emit('name', item)
}
const lampOff = ref(false)
/** 剛被點的家具（播一次小動畫） */
const poked = ref<string | null>(null)
let pokeTimer = 0
function poke(item: FurnitureItem): void {
  if (item.art === 'lamp') {
    lampOff.value = !lampOff.value
    sfx.tap()
  } else if (item.art === 'clock' || item.art === 'xmas-tree') sfx.ding()
  else sfx.pop()
  // 先拿掉再加回去，連點同一件也會重播
  poked.value = null
  clearTimeout(pokeTimer)
  requestAnimationFrame(() => {
    poked.value = item.id
    pokeTimer = window.setTimeout(() => (poked.value = null), 1800)
  })
}
/** 關燈時房間暗下來（落地燈收起來就自動亮回來） */
const dark = computed(() => lampOff.value && furniture.value.some((f) => f.item.art === 'lamp'))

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
  placeBubble()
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
  if (busy.value) return
  if (carrying.value || props.word || props.asking || props.dancing) {
    // 手指還按著（可能只是點一下）、在考試或跳舞：等一下再走，不要讓散步停掉
    walkTimer = window.setTimeout(walk, 500)
    return
  }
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
  clearTimeout(walkTimer)
  if (!reduced) walkTimer = window.setTimeout(walk, 1500 + Math.random() * 2500)
}

// ── 拖寵物 ──
interface Carry {
  pointerId: number
  sx: number
  sy: number
  cx: number
  cy: number
  offX: number
  offY: number
  moved: boolean
}
const carrying = ref<Carry | null>(null)
/** 寵物正在家具上做的事；null 是在散步 */
const busy = ref<PetAction | null>(null)
/** 在哪件家具上做事（家具被搬走或收起來，寵物就醒來） */
const busyAt = ref<{ id: string; x: number; y: number } | null>(null)
function wake(): void {
  busy.value = null
  busyAt.value = null
  rest()
}
watch(furniture, (list) => {
  if (!busyAt.value) return
  const at = busyAt.value
  const f = list.find((x) => x.item.id === at.id)
  if (!f || f.x !== at.x || f.y !== at.y) wake()
})
// 考試中被放到床上睡覺，答對了要先醒來才跳舞
watch(
  () => props.dancing,
  (on) => {
    if (on && busy.value) wake()
  },
)
let jumpTimer = 0
/** 拖寵物時，手指底下那件家具（亮框） */
const target = ref<string | null>(null)
/** 拖到沒有動作的家具上：自己跳一下 */
const jumping = ref(false)
/** 剛拖完放開時，跟著來的 click 不算「點一下」 */
let ignoreClickUntil = 0
const ICON: Record<PetAction, string> = {
  sleep: '💤',
  sit: '🎵',
  roll: '✨',
  eat: '🍪',
  read: '📖',
  hug: '❤️',
  water: '💧',
  study: '✏️',
  cook: '🍳',
  vacuum: '✨',
  cheer: '🎁',
  dress: '👗',
  admire: '✨',
  play: '⚽',
  snack: '🍎',
  wash: '💦',
  cake: '🍰',
  watch: '📺',
  music: '🎵',
  fish: '🐟',
  camp: '⭐',
  ride: '🎠',
  bake: '🍞',
  bath: '🛁',
  potty: '🧻',
  shower: '🚿',
  laundry: '👕',
  slide: '💨',
  swing: '🎵',
  bounce: '⭐',
  warm: '🔥',
  nap: '💤',
  paint: '🎨',
  globe: '🌏',
  shoot: '🏀',
  popcorn: '🍿',
  icecream: '🍦',
  hop: '',
}
const mood = computed(() => {
  if (props.hop || jumping.value) return 'hop'
  if (busy.value === 'sleep' || busy.value === 'nap') return 'sleep'
  if (busy.value === 'roll') return 'roll'
  return busy.value ? 'happy' : 'idle'
})

function onPetDown(e: PointerEvent): void {
  if (e.button > 0 || drag.value || carrying.value) return
  try {
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
  } catch {
    return
  }
  // 走路中被抓：從牠現在真的在的地方算，不要跳到要走去的地方
  const w = (e.currentTarget as Element).closest('.walker')?.getBoundingClientRect()
  const foot = w ? toRoom(w.left + w.width / 2, w.bottom) : { x: pet.x, y: pet.y }
  const p = toRoom(e.clientX, e.clientY)
  carrying.value = {
    pointerId: e.pointerId,
    sx: e.clientX,
    sy: e.clientY,
    cx: e.clientX,
    cy: e.clientY,
    offX: foot.x - p.x,
    offY: foot.y - p.y,
    moved: false,
  }
}
function onPetMove(e: PointerEvent): void {
  const c = carrying.value
  if (!c || c.pointerId !== e.pointerId) return
  c.cx = e.clientX
  c.cy = e.clientY
  if (!c.moved && Math.hypot(c.cx - c.sx, c.cy - c.sy) > TAP_SLOP) {
    // 拿起來：不管原本在睡覺還是在走，都先停下來
    c.moved = true
    clearTimeout(walkTimer)
    busy.value = null
    busyAt.value = null
    pet.walking = false
    pet.ms = 0
    sfx.tap()
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(tick)
  }
  if (c.moved) carry()
}
function carry(): void {
  const c = carrying.value
  if (!c) return
  const p = toRoom(c.cx, c.cy)
  const half = (PET_H * (160 / 170)) / 2 / ROOM_RATIO
  const nx = Math.min(100 - half, Math.max(half, p.x + c.offX))
  if (Math.abs(nx - pet.x) > 0.3) pet.face = nx > pet.x ? 1 : -1
  pet.x = nx
  pet.y = Math.min(99, Math.max(PET_H + 2, p.y + c.offY))
  target.value = furnitureAt(furniture.value, p.x, p.y)?.item.id ?? null
  placeBubble()
}
function onPetUp(e: PointerEvent): void {
  const c = carrying.value
  if (!c || c.pointerId !== e.pointerId) return
  carrying.value = null
  if (!c.moved) return // 點一下：交給 click（滑鼠、手指、鍵盤都會觸發）
  cancelAnimationFrame(raf)
  ignoreClickUntil = performance.now() + 400
  const f = furniture.value.find((x) => x.item.id === target.value)
  target.value = null
  sfx.pop()
  pet.ms = 250
  if (!f) {
    Object.assign(pet, petSpot(pet.x, pet.y))
    rest()
    return
  }
  // 站旁邊的家具會挑看得到的那一邊
  const spot = restSpot(f, viewRange())
  if (Math.abs(f.x - spot.x) > 1) pet.face = f.x > spot.x ? 1 : -1
  Object.assign(pet, spot)
  const act = actionFor(f.item)
  if (act === 'sleep' || act === 'slide') pet.face = 1 // 躺下時頭朝左邊的枕頭；滑道往右
  if (act === 'hop') {
    jumping.value = false
    clearTimeout(jumpTimer)
    requestAnimationFrame(() => {
      jumping.value = true
      jumpTimer = window.setTimeout(() => (jumping.value = false), 700)
    })
    rest()
  } else {
    busy.value = act
    busyAt.value = { id: f.item.id, x: f.x, y: f.y }
  }
}
function onPetClick(): void {
  if (performance.now() < ignoreClickUntil) return
  if (busy.value) wake() // 醒來，說完話再去散步
  emit('tapPet')
}
/** 說話時停在原地（比較好讀），說完再去散步 */
const TALK_MS = 3500
function standStill(): void {
  const r = walkerEl.value?.getBoundingClientRect()
  if (r) Object.assign(pet, toRoom(r.left + r.width / 2, r.bottom))
  pet.ms = 0
  pet.walking = false
  clearTimeout(walkTimer)
  if (!reduced) walkTimer = window.setTimeout(walk, TALK_MS)
}

// ── 說話的泡泡 ──
const walkerEl = ref<HTMLElement>()
const bubble = ref<InstanceType<typeof PetBubble>>()
/**
 * 泡泡移多少 px，長的單字才不會被切掉：
 * x：寵物靠近畫面左右邊時往中間移；y：寵物在很高的地方時往下移
 */
const bubbleShift = reactive({ x: 0, y: 0 })
function placeBubble(): void {
  const [b, sc, rm] = [bubble.value?.el, scroller.value, roomEl.value]
  if (!b || !sc || !rm) return
  const at = (pet.x / 100) * rm.offsetWidth - sc.scrollLeft
  const half = b.offsetWidth / 2 + 8
  bubbleShift.x = Math.max(half, Math.min(sc.clientWidth - half, at)) - at
  const top = ((pet.y - PET_H) / 100) * rm.offsetHeight - b.offsetHeight
  bubbleShift.y = Math.max(0, 6 - top)
}
watch(
  () => [props.word, props.saying, props.asking, props.sentence],
  ([w, line, q]) => {
    if ((w || line || q) && !busy.value && !carrying.value?.moved) standStill()
    placeBubble()
  },
  { flush: 'post' },
)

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
  if (drag.value || carrying.value) e.preventDefault()
}
onBeforeUnmount(() => {
  scroller.value?.removeEventListener('touchmove', blockScroll)
  clearTimeout(walkTimer)
  clearTimeout(pokeTimer)
  clearTimeout(jumpTimer)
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
          :class="{
            lifted: drag?.moved && drag.id === f.item.id,
            target: target === f.item.id,
            poke: poked === f.item.id,
            [`art-${f.item.art}`]: true,
            'in-use': busyAt?.id === f.item.id,
            // 球從寵物站的那一邊丟
            flip: busy === 'shoot' && busyAt?.id === f.item.id && pet.face === -1,
            rug: f.item.place === 'rug',
            fixed: visiting || f.item.fixed,
            planted: f.item.fixed,
            fresh: !appeared.has(f.item.id),
          }"
          role="img"
          :aria-label="visiting || f.item.fixed ? f.item.name : `${f.item.name}，可以拖`"
          :style="{
            left: `${f.x}%`,
            top: `${f.y}%`,
            width: `${f.item.w / ROOM_RATIO}%`,
            height: `${f.item.h}%`,
            zIndex: drag?.id === f.item.id ? 5000 : depth(f.y, f.item.place),
          }"
          @pointerdown="onDown($event, f)"
          @click="onFurnClick(f.item)"
          @pointermove="onMove"
          @pointerup="onUp"
          @pointercancel="onUp($event, true)"
          @lostpointercapture="onUp($event, true)"
          @animationend="appeared.add(f.item.id)"
        >
          <GardenArt
            v-if="f.item.fixed"
            :item="f.item"
            :active="busyAt?.id === f.item.id || on === f.item.id || poked === f.item.id"
          />
          <FurnitureArt
            v-else
            :art="f.item.art"
            :active="busyAt?.id === f.item.id || on === f.item.id || poked === f.item.id"
          />
          <span
            v-if="poked === f.item.id && f.item.art === 'window'"
            class="cloud"
            aria-hidden="true"
            >☁️</span
          >
        </div>

        <div v-if="dark" class="night" aria-hidden="true" />

        <div
          ref="walkerEl"
          class="walker"
          :class="{
            walking: pet.walking,
            carried: carrying?.moved,
            vacuuming: busy === 'vacuum',
            riding: busy === 'ride',
            bathing: busy === 'bath',
            sliding: busy === 'slide',
            swinging: busy === 'swing',
            bouncing: busy === 'bounce',
            dancing,
          }"
          :style="{
            left: `${pet.x}%`,
            top: `${pet.y}%`,
            height: `${PET_H}%`,
            zIndex: PET_Z,
            transitionDuration: `${pet.ms}ms`,
          }"
        >
          <span
            v-if="busy && ICON[busy]"
            :key="busy"
            class="doing"
            :class="{ 'by-head': busy === 'sleep' }"
            aria-hidden="true"
            >{{ ICON[busy] }}</span
          >
          <PetBubble
            ref="bubble"
            :saying="saying"
            :word="word"
            :asking="asking"
            :sentence="sentence"
            @hear="emit('hear')"
            :style="{ marginLeft: `${bubbleShift.x}px`, marginBottom: `${-bubbleShift.y}px` }"
          />
          <button
            class="pet-btn"
            type="button"
            :aria-label="`${look.name}，點一下`"
            :style="{ transform: `scaleX(${pet.face})` }"
            @pointerdown="onPetDown"
            @pointermove="onPetMove"
            @pointerup="onPetUp"
            @pointercancel="onPetUp"
            @lostpointercapture="onPetUp"
            @click="onPetClick"
          >
            <!-- 睡覺時整隻轉 90 度躺下，頭靠枕頭 -->
            <div class="pose" :class="{ lying: busy === 'sleep' }">
              <PetAvatar :pet="kind" :hat="hat" :outfits="outfits" :mood="mood" />
            </div>
          </button>
        </div>
      </div>
    </div>

    <button
      v-show="!atStart && !wide"
      class="nudge left"
      type="button"
      aria-label="往左看"
      @click="nudge(-1)"
    >
      ‹
    </button>
    <button
      v-show="!atEnd && !wide"
      class="nudge right"
      type="button"
      aria-label="往右看"
      @click="nudge(1)"
    >
      ›
    </button>
  </div>
</template>

<style scoped>
.scene {
  position: relative;
  /* 寵物、家具的 z-index 很大，關在小屋裡面，不要蓋到外面的禮物盒和卡片 */
  isolation: isolate;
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
.furn.fixed {
  touch-action: auto;
  cursor: pointer;
}
/* 前排花圃的空白處不能擋住後排：只有畫出來的地方點得到 */
.furn.planted {
  pointer-events: none;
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
  /* 碰到就拿起來，瀏覽器不要把手勢拿去捲動 */
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  cursor: grab;
}
/* 只有第一次出現時蹦出來；放下、換順序都不再播（不然放下時會彈一下） */
.furn.fresh {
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
.furn.target {
  filter: drop-shadow(0 0 3px #fff) drop-shadow(0 0 3px #fff)
    drop-shadow(0 0 10px rgba(124, 92, 214, 0.7));
}
.furn.target :deep(svg) {
  transform: scale(1.05);
  transform-origin: 50% 100%;
  transition: transform 0.15s;
}
.furn.poke :deep(svg) {
  animation: jiggle 0.5s var(--ease-pop);
  transform-origin: 50% 100%;
}
.furn.poke.art-clock :deep(svg) {
  animation: swing 0.9s ease-in-out;
  transform-origin: 50% 0%;
}
.furn.poke.art-bunting :deep(svg) {
  animation: flutter 1s ease-in-out;
  transform-origin: 50% 0%;
}
.furn.poke.art-window :deep(svg) {
  animation: none;
}
.cloud {
  position: absolute;
  top: 12%;
  left: 8%;
  font-size: 22px;
  pointer-events: none;
  animation: drift 1.7s ease-in-out forwards;
}
@keyframes jiggle {
  0%,
  100% {
    transform: scale(1, 1);
  }
  30% {
    transform: scale(1.1, 0.9);
  }
  60% {
    transform: scale(0.95, 1.06);
  }
}
@keyframes swing {
  0%,
  100% {
    transform: rotate(0deg);
  }
  20% {
    transform: rotate(10deg);
  }
  45% {
    transform: rotate(-8deg);
  }
  70% {
    transform: rotate(4deg);
  }
}
@keyframes flutter {
  0%,
  100% {
    transform: skewX(0deg) scaleY(1);
  }
  25% {
    transform: skewX(8deg) scaleY(1.1);
  }
  60% {
    transform: skewX(-6deg) scaleY(0.95);
  }
}
@keyframes drift {
  0% {
    opacity: 0;
    transform: translateX(0);
  }
  20%,
  80% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translateX(260%);
  }
}
.night {
  position: absolute;
  inset: 0;
  z-index: 2900;
  background: rgba(40, 28, 84, 0.4);
  pointer-events: none;
  animation: fade-in 0.4s ease-out;
}
@keyframes fade-in {
  from {
    opacity: 0;
  }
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
.walker.dancing .pet-btn :deep(svg) {
  animation: dance 0.42s ease-in-out infinite alternate;
  transform-origin: 50% 100%;
}
@keyframes dance {
  0% {
    transform: rotate(-11deg) translateY(0);
  }
  50% {
    transform: rotate(0) translateY(-9%);
  }
  100% {
    transform: rotate(11deg) translateY(0);
  }
}
.walker.carried {
  filter: drop-shadow(0 10px 8px rgba(43, 27, 94, 0.25));
}
.doing {
  position: absolute;
  right: -4%;
  top: -6%;
  z-index: 2;
  font-size: 28px;
  line-height: 1;
  pointer-events: none;
  animation: float-up 1.6s ease-in-out infinite;
}
@keyframes float-up {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-8px);
  }
}
.pose {
  transition: transform 0.3s var(--ease-pop);
}
/* 吸地板：寵物和吸塵器一起左右推。
   用 translate 屬性（不是 transform）：寵物面向左時 pet-btn 有 scaleX(-1)，translate 不會被鏡像，兩個才同方向 */
/* 跟搖搖馬一起搖（FurnitureArt 的 rock） */
.walker.riding .pet-btn {
  transform-origin: 50% 130%;
  animation: ride 1.2s ease-in-out infinite alternate;
}
@keyframes ride {
  from {
    transform: rotate(-5deg);
  }
  to {
    transform: rotate(5deg);
  }
}
.walker.vacuuming .pet-btn,
.furn.in-use.art-vacuum :deep(svg) {
  animation: push 1.1s ease-in-out infinite alternate;
}
@keyframes push {
  from {
    translate: -12% 0;
  }
  to {
    translate: 12% 0;
  }
}
/* 溜滑梯：溜下來、停一下、跳回上面。盪鞦韆、彈跳床跟 FurnitureArt 的 sway、mat 同步 */
@media (prefers-reduced-motion: no-preference) {
  .walker.sliding .pet-btn {
    animation: slide-down 3.4s linear infinite;
  }
  .walker.swinging .pet-btn {
    transform-origin: 50% -11%;
    animation: sway 1.2s ease-in-out infinite alternate;
  }
  .walker.bouncing .pet-btn {
    animation: bounce 0.45s cubic-bezier(0.3, 0.7, 0.6, 1) infinite alternate;
  }
}
@keyframes slide-down {
  0%,
  17% {
    translate: 0 0;
    animation-timing-function: ease-in;
  }
  47%,
  65% {
    translate: 57% 46%;
  }
  77% {
    translate: 28% -8%;
  }
  88%,
  100% {
    translate: 0 0;
  }
}
@keyframes sway {
  from {
    transform: rotate(-9deg);
  }
  to {
    transform: rotate(9deg);
  }
}
@keyframes bounce {
  from {
    translate: 0 0;
  }
  to {
    translate: 0 -48%;
  }
}
.furn.flip :deep(svg) {
  transform: scaleX(-1);
}
/* 泡澡：下半身在浴缸裡，不要畫出來；帽子可能超出上面，要留空間 */
.walker.bathing .pose {
  clip-path: inset(-60% -40% 38%);
}
.pose.lying {
  transform: translate(4%, 40%) rotate(-90deg) scale(0.82);
}
/* 躺著睡時頭在左下，💤 跟著放在頭上 */
.doing.by-head {
  right: auto;
  left: 0;
  top: 38%;
}
.pet-btn {
  touch-action: none;
  -webkit-touch-callout: none;
  user-select: none;
  -webkit-user-select: none;
  cursor: grab;
  display: block;
  width: 100%;
  height: 100%;
  transition: transform 0.2s;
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
  .furn.fresh,
  .furn.poke :deep(svg),
  .doing,
  .cloud {
    animation: none;
  }
}
</style>
