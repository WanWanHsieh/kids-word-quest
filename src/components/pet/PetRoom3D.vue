<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { PetState } from '@/lib/progressStorage'
import type { FurnitureItem, PetKind } from '@/types/pet'
import type { Word } from '@/types/content'
import type { DialogLine } from '@/components/BoboDialog.vue'
import { getItem, getOutfits } from '@/data/petRoom'
import { actionFor, type FurnitureSpot, type PetAction } from '@/lib/petRoom'
import {
  clampFoot,
  findPath,
  fromWallY,
  fromX,
  fromZ,
  isFree,
  nearestFree,
  boardSpot,
  playMove,
  playSpot,
  ROOM_D,
  ROOM_W,
  settle,
  sizeOf,
  toWallY,
  toX,
  toZ,
  type Foot,
  type Spot,
} from '@/lib/room3d'
import { sfx } from '@/lib/sfx'
import { toFramePx, useFrame } from '@/composables/useFrame'
import { prefersReducedMotion } from '@/composables/useBurst'
import PetBubble from './PetBubble.vue'
import type { PetAsk } from '@/lib/petQuiz'
import type { Face } from './room3d/petModel'
import { PET_TOP, RoomScene, type Pose } from './room3d/roomScene'

/*
 * 3D 寵物小屋：跟平面的 PetRoomScene 同樣的 props 和事件，存檔也共用，可以互換。
 * 滑空白的地方看房間；拖家具換位置；點家具寵物會過去玩；寵物可以點、可以抱起來放到家具上。
 */
const props = defineProps<{
  kind: PetKind
  look: PetState
  hop: boolean
  saying: DialogLine | null
  word: Word | null
  asking: PetAsk | null
  /** 用課本句子說 word */
  sentence: boolean
  dancing: boolean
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
  place: [id: string, x: number, y: number]
  view: [x: number]
  /** 點了家具：念它的英文 */
  name: [item: FurnitureItem]
  unsupported: []
}>()

const reduced = prefersReducedMotion()
const frame = useFrame()
const root = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const walkerEl = ref<HTMLElement>()
const bubble = ref<InstanceType<typeof PetBubble>>()

const hat = computed(() => {
  const it = getItem(props.look.hat)
  return it?.category === 'hat' ? it : undefined
})
const outfits = computed(() => getOutfits(props.look.outfits))

let scene: RoomScene | null = null
/** 從打開到現在幾秒 */
let time = 0

// ── 家具：存檔位置 → 房間裡的位置 ──
interface Placed {
  item: FurnitureItem
  at: Pose
  foot: Foot
}
const dragId = ref<string | null>(null)
const placed = computed<Placed[]>(() => {
  const list = props.look.furniture.flatMap((f) => {
    const item = getItem(f.id)
    return item?.category === 'furniture' ? [{ item, x: f.x, y: f.y }] : []
  })
  const out = new Map<string, Placed>()
  for (const { item, x, y } of props.fixtures ?? []) {
    const foot = { ...sizeOf(item), x: toX(x), z: toZ(y) }
    out.set(item.id, { item, foot, at: { x: foot.x, y: 0, z: foot.z } })
  }
  const fixed = [...out.values()].map((p) => p.foot)
  // 手上拿著的那件先不佔位置
  const floor = list.filter((f) => f.item.place === 'floor' && f.item.id !== dragId.value)
  const want = floor.map((f) => ({ ...sizeOf(f.item), x: toX(f.x), z: toZ(f.y) }))
  settle(want, fixed).forEach((foot, i) => {
    const { item } = floor[i]!
    out.set(item.id, { item, foot, at: { x: foot.x, y: 0, z: foot.z } })
  })
  list.forEach(({ item, x, y }, i) => {
    if (out.has(item.id)) return
    const foot = clampFoot({ ...sizeOf(item), x: toX(x), z: toZ(y) })
    const wall = item.place === 'wall'
    out.set(item.id, {
      item,
      foot,
      // 牆上疊在一起的，後放的稍微往前一點，才不會閃
      at: {
        x: foot.x,
        y: wall ? toWallY(item, y) : 0,
        z: wall ? -ROOM_D / 2 + 0.01 + i * 0.012 : foot.z,
      },
    })
  })
  return [...out.values()]
})
/** 地板上會擋路的 */
const feet = computed(() =>
  placed.value
    .filter((p) => p.item.place === 'floor' && p.item.id !== dragId.value)
    .map((p) => p.foot),
)
const feetOf = (fixed: boolean): Foot[] =>
  placed.value
    .filter(
      (p) => p.item.place === 'floor' && !!p.item.fixed === fixed && p.item.id !== dragId.value,
    )
    .map((p) => p.foot)
const find = (id: string | null): Placed | undefined => placed.value.find((p) => p.item.id === id)

/** 每件家具現在畫在哪裡、還有多少動作沒播完 */
interface Live {
  at: Pose
  lift: number
  /** 剛出現、剛放下、被點：1 → 0 */
  bounce: number
  swing: number
}
const live = new Map<string, Live>()

// ── 點家具的反應 ──
const lampOff = ref(false)
const dark = computed(() => lampOff.value && placed.value.some((p) => p.item.art === 'lamp'))
let darkNow = 0
/** 剛被點的家具，動畫播到幾秒 */
const poked = new Map<string, number>()
const playing = (id: string): boolean =>
  !reduced && (busyAt?.id === id || props.on === id || (poked.get(id) ?? 0) > time)
function poke(item: FurnitureItem): void {
  if (item.art === 'lamp') {
    lampOff.value = !lampOff.value
    sfx.tap()
  } else if (item.art === 'clock' || item.art === 'xmas-tree') sfx.ding()
  else sfx.pop()
  const l = live.get(item.id)
  if (l) {
    if (item.art === 'clock' || item.art === 'bunting' || item.art === 'picture') l.swing = 1
    else if (item.art !== 'window') l.bounce = 1
  }
  poked.set(item.id, time + 1.8)
}

// ── 寵物 ──
const WALK_SPEED = 1.5
const JUMP_S = 0.5
/** 說話時停在原地，說完再走 */
const TALK_S = 3.5
const pet = { x: 0, y: 0, z: 1.3, yaw: 0, lie: 0, tilt: 0, sx: 1, sy: 1, lift: 0 }
let path: Spot[] = []
let arrive: (() => void) | null = null
/** 正在讓路：這時說話不用停下來 */
let asideUntil = 0
/** 剛點了家具：接下來那次念英文，不要讓牠停下腳步 */
let keepGoing = false
/** 從幾秒開始用這件家具 */
let busySince = 0
let jump: { from: Pose; to: Pose; t: number; done: () => void } | null = null
let hopT = 0
/** 幾秒的時候自己去散步 */
let strollAt = 1.2
/** 正在家具上做的事；null 是在散步 */
const busy = ref<PetAction | null>(null)
let busyAt: { id: string; x: number; z: number } | null = null
/** 溜滑梯、鞦韆、彈跳床：從哪裡開始動 */
let ride: { art: FurnitureItem['art']; from: Pose } | null = null
const held = ref(false)
/** 抱著寵物時，手指底下那件家具（會放大一點） */
let target: string | null = null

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
/** 身體要轉向哪裡（弧度）；0 是面對鏡頭 */
let heading = 0
/** 最多側 3/4 面，走路也看得到臉 */
const toward = (dx: number, dz: number): number =>
  Math.max(-1, Math.min(1, Math.atan2(dx, Math.abs(dz))))

/** 在家具上面，不是站旁邊 */
const SIT = new Set<PetAction>([
  'sleep',
  'sit',
  'roll',
  'ride',
  'bath',
  'potty',
  'shower',
  'slide',
  'swing',
  'bounce',
])
/** 搖搖馬現在歪幾度，寵物跟著一起 */
const rocking = (): number => (reduced ? 0 : Math.sin(time * 2.6) * 0.11)
function rest(): void {
  heading = 0
  strollAt = time + 1.5 + Math.random() * 2.5
}
function halt(): void {
  path = []
  arrive = null
}
function walkTo(to: Spot, then?: () => void): void {
  path = findPath(pet, to, feet.value)
  arrive = then ?? rest
  if (reduced) {
    const end = path[path.length - 1]!
    Object.assign(pet, end)
    path = []
    finish()
  }
  wake()
}
/** 新家具出現在牠身後會被擋住：走到旁邊，讓人看得到 */
function stepAside(f: Foot): void {
  if (busy.value || held.value || jump || Math.abs(pet.x - f.x) > f.w / 2 + 0.5) return
  if (pet.z < f.z || pet.z > f.z + f.d / 2 + 1.8) return
  const front: Foot = { ...f, z: f.z + 0.9, d: f.d + 1.8, w: f.w + 0.4 }
  asideUntil = time + 3
  walkTo(nearestFree(pet, [...feet.value, front]))
}
function finish(): void {
  const f = arrive
  arrive = null
  f?.()
}
function jumpTo(to: Pose, done: () => void): void {
  halt()
  if (reduced) {
    Object.assign(pet, to)
    done()
    return
  }
  jump = { from: { x: pet.x, y: pet.y, z: pet.z }, to, t: 0, done }
  heading = Math.max(-1, Math.min(1, (to.x - pet.x) * 1.2))
  wake()
}
/** 從家具上下來（或停下走到一半的路），再做下一件事 */
function getUp(then: () => void): void {
  halt()
  busy.value = null
  busyAt = null
  if (pet.y > 0.1 || jump) {
    jump = null
    const f = nearestFree({ x: pet.x, z: pet.z + 0.9 }, feet.value)
    jumpTo({ x: f.x, y: 0, z: f.z }, then)
  } else {
    pet.y = 0
    then()
  }
}
function view(): [number, number] {
  const half = scene?.halfView ?? 2
  return [cam - half + 0.5, cam + half - 0.5]
}
function begin(p: Placed): void {
  // 跳上去的那半秒，家具被搬走或收起來了
  const now = find(p.item.id)
  if (!now || now.at.x !== p.at.x || now.at.z !== p.at.z) return getUp(rest)
  const act = actionFor(p.item)
  // 站旁邊的側身看著家具，臉還是看得到
  heading =
    Math.abs(p.foot.x - pet.x) > 0.35 && !SIT.has(act) ? Math.sign(p.foot.x - pet.x) * 0.75 : 0
  busy.value = act
  busySince = time
  busyAt = { id: p.item.id, x: p.at.x, z: p.at.z }
  ride = { art: p.item.art, from: { x: pet.x, y: pet.y, z: pet.z } }
  const l = live.get(p.item.id)
  if (l && p.item.place !== 'rug') l.bounce = 1
  sfx.pop()
  wake()
}
/** 寵物去用這件家具；carried：直接從手上放上去，不用走 */
function use(p: Placed, carried = false): void {
  // 家具有一半在畫面外：鏡頭滑過去，看得到牠在做什麼
  if (!drag) {
    const room = Math.max(0, (scene?.halfView ?? 2) - 1.5)
    goal = clampCam(Math.min(p.foot.x + room, Math.max(p.foot.x - room, goal)))
    speed = 0
  }
  const spot = playSpot(p.item.art, p.foot, feet.value, view())
  const sit = () => {
    // 走過去的時候家具被搬走或收起來了
    const now = find(p.item.id)
    if (!now || now.at.x !== p.at.x || now.at.z !== p.at.z) return rest()
    if (spot.seat) jumpTo(spot.seat, () => begin(p))
    else begin(p)
  }
  if (!carried) {
    getUp(() => walkTo(spot.seat ? boardSpot(p.foot, pet, feet.value) : spot.floor, sit))
  } else if (spot.seat) sit()
  else jumpTo({ x: spot.floor.x, y: 0, z: spot.floor.z }, () => begin(p))
}
/** 房間滑走了、牠不在畫面裡：快點跟過來（正在說話就等說完） */
function lost(): boolean {
  const [lo, hi] = view()
  return !props.word && !props.saying && !drag && (pet.x < lo - 0.6 || pet.x > hi + 0.6)
}
function stroll(): void {
  const [lo, hi] = view()
  for (let i = 0; i < 12; i++) {
    const x = Math.min(hi, Math.max(lo, pet.x + (Math.random() - 0.5) * 5))
    const z = -ROOM_D / 2 + 0.8 + Math.random() * (ROOM_D - 1.1)
    if (Math.abs(x) < ROOM_W / 2 - 0.6 && isFree({ x, z }, feet.value)) return walkTo({ x, z })
  }
  rest()
}
/** 一格一格更新寵物；回傳牠是不是正在動 */
function movePet(dt: number): boolean {
  let moving = false
  let hopY = 0
  let stride: number | null = null
  pet.tilt = 0
  pet.sx = 1
  pet.sy = reduced ? 1 : 1 + Math.sin(time * (busy.value === 'sleep' ? 1.7 : 2.4)) * 0.013
  const move =
    busy.value && ride && !reduced && !jump ? playMove(ride.art, time, time - busySince) : null
  if (move && ride) {
    pet.x = ride.from.x + move.x
    pet.y = ride.from.y + move.y
    pet.z = ride.from.z + move.z
    heading = move.yaw
    moving = true
  } else if (jump) {
    jump.t = Math.min(1, jump.t + dt / JUMP_S)
    const { from, to, t } = jump
    pet.x = from.x + (to.x - from.x) * t
    pet.z = from.z + (to.z - from.z) * t
    pet.y = from.y + (to.y - from.y) * t
    hopY = Math.sin(t * Math.PI) * 0.6
    if (t >= 1) {
      const { done } = jump
      jump = null
      done()
    }
    moving = true
  } else if (path.length && !held.value) {
    const to = path[0]!
    const dx = to.x - pet.x
    const dz = to.z - pet.z
    const left = Math.hypot(dx, dz)
    const step = WALK_SPEED * dt
    if (left > 0.05) heading = toward(dx, dz)
    if (left <= step) {
      pet.x = to.x
      pet.z = to.z
      path.shift()
      if (!path.length) finish()
    } else {
      pet.x += (dx / left) * step
      pet.z += (dz / left) * step
    }
    stride = time * 9
    hopY = Math.abs(Math.sin(stride)) * 0.05
    pet.tilt = Math.sin(stride) * 0.05
    moving = true
  } else if (busy.value === 'roll') {
    pet.tilt = Math.sin(time * 3.9) * 0.45
    moving = true
  } else if (busy.value === 'vacuum') {
    moving = true
  } else if (busy.value === 'ride') {
    pet.tilt = rocking()
    moving = true
  } else if (busy.value === 'nap') {
    pet.tilt = Math.sin(time * 1.3) * 0.07
    moving = true
  } else if (busy.value && busy.value !== 'sleep') {
    hopY = Math.abs(Math.sin(time * 3.9)) * 0.05
    moving = true
  } else if (!busy.value && !held.value && !reduced && time > strollAt) {
    if (props.asking || props.dancing || props.word || props.saying) rest()
    else stroll()
  } else if (!busy.value && !held.value && strollAt > time + 0.8 && lost()) {
    strollAt = time + 0.8
  }
  if (reduced) hopY = pet.tilt = 0
  else {
    if (props.dancing) {
      const s = Math.sin(time * 7.5)
      pet.tilt = s * 0.14
      hopY = (1 - Math.abs(s)) * 0.15
      moving = true
    }
    if (hopT > 0) {
      hopT = Math.max(0, hopT - dt / 0.6)
      hopY += Math.sin(hopT * Math.PI) * 0.35
      moving = true
    }
    if (held.value) pet.tilt = Math.sin(time * 8) * 0.08
  }
  // 慢慢轉過去；跳舞時轉圈圈
  if (held.value || props.word || props.saying || props.asking) {
    if (!path.length && !busy.value) heading = 0
  }
  // 音響放歌會跳很久：偶爾才轉一圈
  if (props.dancing && !reduced && (!props.on || time % 6 < 1.26)) {
    pet.yaw += dt * 5
    heading = 0
  } else {
    const turn = Math.atan2(Math.sin(heading - pet.yaw), Math.cos(heading - pet.yaw))
    if (Math.abs(turn) > 0.01) moving = true
    pet.yaw += turn * (reduced ? 1 : Math.min(1, dt * 9))
  }
  const lying = busy.value === 'sleep' ? 1 : 0
  if (Math.abs(lying - pet.lie) > 0.005) moving = true
  pet.lie += (lying - pet.lie) * (reduced ? 1 : Math.min(1, dt * 10))
  const lift = held.value ? 0.35 : 0
  if (Math.abs(pet.lift - lift) > 0.005) moving = true
  pet.lift += (lift - pet.lift) * Math.min(1, dt * 14)
  const push = busy.value === 'vacuum' && !reduced ? Math.sin(time * 2.9) * 0.16 : 0
  // 照鏡子：每四秒轉一圈給自己看
  const turn = busy.value === 'admire' && !reduced ? Math.min(1, ((time - busySince) % 4) / 0.9) : 0
  scene?.posePet(
    {
      ...pet,
      yaw: pet.yaw + (1 - Math.cos(turn * Math.PI)) * Math.PI,
      face: faceNow(),
      step: stride,
      wave:
        !reduced &&
        (props.dancing ||
          hopT > 0 ||
          ['cheer', 'slide', 'bounce', 'shoot'].includes(busy.value ?? '')),
      x: pet.x + push,
      y: pet.y + hopY + pet.lift,
      grounded: pet.y < 0.1 || held.value,
    },
    reduced ? 0 : time,
  )
  return moving || held.value
}
function faceNow(): Face {
  if (busy.value === 'sleep' || busy.value === 'nap') return 'sleep'
  if (busy.value || props.dancing || held.value) return 'happy'
  // 每四秒多眨一次眼
  return !reduced && time % 4.4 > 4.28 ? 'sleep' : 'open'
}
function moveFurniture(dt: number): boolean {
  let moving = false
  const ease = reduced ? 1 : Math.min(1, dt * 14)
  for (const p of placed.value) {
    const l = live.get(p.item.id)
    if (!l) continue
    const mine = drag?.kind === 'furniture' && drag.id === p.item.id && drag.moved ? drag : null
    const to = mine?.at ?? p.at
    for (const k of ['x', 'y', 'z'] as const) {
      const gap = to[k] - l.at[k]
      if (Math.abs(gap) > 0.002) {
        l.at[k] += gap * ease
        moving = true
      } else l.at[k] = to[k]
    }
    const lift = mine ? 0.28 : 0
    if (Math.abs(lift - l.lift) > 0.003) moving = true
    l.lift += (lift - l.lift) * ease
    if (l.bounce > 0 || l.swing > 0) {
      l.bounce = reduced ? 0 : Math.max(0, l.bounce - dt * 2.2)
      l.swing = reduced ? 0 : Math.max(0, l.swing - dt * 1.1)
      moving = true
    }
    const s = Math.sin(l.bounce * Math.PI * 2) * 0.07 * l.bounce
    const big = target === p.item.id ? 1.06 : 1
    const push =
      busy.value === 'vacuum' && busyAt?.id === p.item.id && !reduced
        ? Math.sin(time * 2.9) * 0.16
        : 0
    const wall = p.item.place === 'wall'
    scene?.poseFurniture(
      p.item.id,
      {
        x: l.at.x + push,
        y: l.at.y + (wall ? 0 : l.lift),
        z: l.at.z + (wall ? l.lift * 0.5 : 0),
      },
      { x: big * (1 + s), y: big * (1 - s), z: big * (1 + s) },
      Math.sin(l.swing * Math.PI * 4) * 0.14 * l.swing +
        (mine && !reduced ? Math.sin(time * 9) * 0.02 : 0) +
        (busy.value === 'ride' && busyAt?.id === p.item.id ? rocking() : 0),
    )
  }
  return moving
}

// ── 左右看房間 ──
let cam = 0
let goal = 0
let speed = 0
const atStart = ref(false)
const atEnd = ref(false)
let told = -1
const camLimit = (): number => Math.max(0, ROOM_W / 2 + 0.3 - (scene?.halfView ?? 0))
const clampCam = (x: number): number => Math.min(camLimit(), Math.max(-camLimit(), x))
function movePan(dt: number): boolean {
  if (!drag && Math.abs(speed) > 0.05) {
    goal += speed * dt
    speed *= Math.exp(-dt * 4)
  } else if (!drag) speed = 0
  // 拿著東西靠近畫面邊邊，房間自己捲過去
  if (drag?.moved && drag.kind !== 'pan' && root.value) {
    const w = root.value.clientWidth
    if (drag.px < w * 0.12) goal -= 3 * dt
    else if (drag.px > w * 0.88) goal += 3 * dt
  }
  goal = clampCam(goal)
  const gap = goal - cam
  const moving = Math.abs(gap) > 0.002
  cam = moving ? cam + gap * (reduced ? 1 : 1 - Math.exp(-dt * (drag ? 20 : 7))) : goal
  atStart.value = cam < -camLimit() + 0.05
  atEnd.value = cam > camLimit() - 0.05
  const now = Math.round(fromX(cam))
  if (now !== told) {
    told = now
    emit('view', now)
  }
  return moving
}
function nudge(dir: -1 | 1): void {
  sfx.tap()
  speed = 0
  goal = clampCam(goal + dir * (scene?.halfView ?? 2) * 1.2)
  wake()
}

// ── 畫 ──
let raf = 0
let last = 0
/** 沒有東西在動時（只剩呼吸、燈泡），一秒畫 15 次就好，比較省電 */
const CALM_MS = 64
function draw(dt: number): boolean {
  if (!scene) return false
  time += dt
  const panning = movePan(dt)
  if (drag?.moved && drag.kind !== 'pan') follow()
  const a = moveFurniture(dt)
  const b = movePet(dt)
  const want = dark.value ? 1 : 0
  const fading = Math.abs(want - darkNow) > 0.01
  darkNow = fading ? darkNow + (want - darkNow) * (reduced ? 1 : Math.min(1, dt * 5)) : want
  scene.animate(playing, time, darkNow)
  scene.light(darkNow, reduced ? 0 : time, playing('furn-xmas-tree'))
  scene.render(cam, a || b)
  placeWalker()
  const effects = placed.value.some((p) => playing(p.item.id))
  return panning || a || b || fading || effects || !!drag?.moved
}
let slow = 0
let canLower = true
function watchSpeed(ms: number): void {
  slow = ms > 40 ? slow + 1 : Math.max(0, slow - 1)
  if (slow < 12 || !canLower || !scene) return
  slow = 0
  canLower = scene.lowerQuality()
  resize()
}
let active = true
function tick(now: number): void {
  raf = requestAnimationFrame(tick)
  const ms = last ? now - last : 16
  if (!active && ms < CALM_MS) return
  if (active && last) watchSpeed(ms)
  last = now
  active = draw(Math.min(0.07, ms / 1000))
  if (reduced && !active) {
    cancelAnimationFrame(raf)
    raf = last = 0
  }
}
function wake(): void {
  active = true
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
  wake()
}
/** 寵物身上的按鈕和泡泡跟著牠；靠近畫面邊邊時泡泡往中間移，字才不會被切掉 */
function placeWalker(): void {
  const el = walkerEl.value
  if (!el || !scene || !root.value) return
  // 躺著時身體在腳的左邊
  const s = scene.project({
    x: pet.x - 0.5 * pet.lie,
    y: pet.y + pet.lift - 0.5 * pet.lie,
    z: pet.z,
  })
  const h = (PET_TOP - 0.4 * pet.lie) * s.unit
  el.style.width = `${(1.15 * s.unit).toFixed(1)}px`
  el.style.height = `${h.toFixed(1)}px`
  el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -100%)`
  const b = bubble.value?.el
  if (!b) return
  const half = b.offsetWidth / 2 + 8
  const x = Math.max(half, Math.min(root.value.clientWidth - half, s.x)) - s.x
  const y = Math.max(0, 6 - (s.y - h - b.offsetHeight))
  b.style.marginLeft = `${x.toFixed(1)}px`
  b.style.marginBottom = `${(-y).toFixed(1)}px`
}

// ── 手指 ──
/** 小孩點的時候手指會滑一點點，超過這麼多才算拖 */
const SLOP = 12
interface Drag {
  pointer: number
  kind: 'furniture' | 'pet' | 'pan'
  id: string
  item?: FurnitureItem
  /** 按下、現在的位置（畫面內 px） */
  sx: number
  sy: number
  px: number
  py: number
  /** 物品底部離手指多遠 */
  offX: number
  offY: number
  camFrom: number
  t: number
  moved: boolean
  at?: Pose
}
let drag: Drag | null = null
/** 剛拖完放開時，跟著來的 click 不算「點一下」 */
let ignoreClickUntil = 0
function local(e: PointerEvent): { x: number; y: number } {
  const r = root.value!.getBoundingClientRect()
  return { x: toFramePx(e.clientX - r.left), y: toFramePx(e.clientY - r.top) }
}
function start(e: PointerEvent, kind: Drag['kind'], id = '', base?: Pose, item?: FurnitureItem) {
  const p = local(e)
  const b = base && scene ? scene.project(base) : p
  drag = {
    pointer: e.pointerId,
    kind,
    id,
    item,
    sx: p.x,
    sy: p.y,
    px: p.x,
    py: p.y,
    offX: b.x - p.x,
    offY: b.y - p.y,
    camFrom: goal,
    t: e.timeStamp,
    moved: false,
  }
  speed = 0
  try {
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
  } catch {
    drag = null
  }
}
function onDown(e: PointerEvent): void {
  if (e.button > 0 || drag || !scene) return
  const p = local(e)
  const hit = scene.pick(p.x, p.y)
  const f = hit.kind === 'furniture' ? find(hit.id) : undefined
  if (f && (props.visiting || f.item.fixed || props.movable.includes(f.item.id)))
    start(e, 'furniture', f.item.id, f.at, f.item)
  else start(e, 'pan')
}
function onPetDown(e: PointerEvent): void {
  if (e.button > 0 || drag) return
  start(e, 'pet', '', { x: pet.x, y: pet.y, z: pet.z })
}
function onMove(e: PointerEvent): void {
  if (!drag || drag.pointer !== e.pointerId || !scene) return
  const p = local(e)
  drag.px = p.x
  drag.py = p.y
  if (!drag.moved) {
    if (Math.hypot(p.x - drag.sx, p.y - drag.sy) < SLOP) return
    drag.moved = true
    // 參觀時、或手指從花圃上滑過去，就是在捲房間
    if (drag.kind === 'furniture' && (props.visiting || drag.item?.fixed)) drag.kind = 'pan'
    if (drag.kind === 'furniture') {
      sfx.tap()
      keepSpots()
      dragId.value = drag.id
    } else if (drag.kind === 'pet') {
      sfx.tap()
      halt()
      jump = null
      busy.value = null
      busyAt = null
      pet.y = 0
      held.value = true
    }
  }
  if (drag.kind === 'pan' && root.value) {
    const next = clampCam(
      drag.camFrom - ((p.x - drag.sx) / root.value.clientWidth) * scene.halfView * 2,
    )
    speed = speed * 0.6 + ((next - goal) / (Math.max(1, e.timeStamp - drag.t) / 1000)) * 0.4
    drag.t = e.timeStamp
    goal = next
  }
  wake()
}
/**
 * 平面小屋擺的位置可能疊在一起，立體時是被擠開的。拿走其中一件時別的不能彈回去，
 * 所以第一次拖之前，把現在看到的位置存起來
 */
function keepSpots(): void {
  for (const p of placed.value) {
    const f = props.look.furniture.find((q) => q.id === p.item.id)
    if (!f || p.item.place !== 'floor') continue
    if (Math.abs(toX(f.x) - p.foot.x) < 0.03 && Math.abs(toZ(f.y) - p.foot.z) < 0.03) continue
    emit('place', p.item.id, fromX(p.foot.x), fromZ(p.foot.z))
  }
}
/** 手上的東西跟著手指（房間自己捲動時也要跟） */
function follow(): void {
  if (!drag || !scene) return
  const x = drag.px + drag.offX
  const y = drag.py + drag.offY
  if (drag.kind === 'pet') {
    const s = scene.onFloor(x, y)
    const c = clampFoot({ x: s.x, z: s.z, w: 1, d: 0.4 })
    pet.x = c.x
    pet.z = c.z
    const hit = scene.pick(drag.px, drag.py)
    target = hit.kind === 'furniture' ? hit.id : null
    return
  }
  const { item } = drag
  if (!item) return
  if (item.place === 'wall') {
    const w = scene.onWall(x, y)
    const { x: cx } = clampFoot({ ...sizeOf(item), x: w.x, z: 0 })
    drag.at = { x: cx, y: toWallY(item, fromWallY(w.y)), z: -ROOM_D / 2 + 0.2 }
  } else {
    const s = scene.onFloor(x, y)
    const c = clampFoot({ ...sizeOf(item), x: s.x, z: s.z })
    drag.at = { x: c.x, y: 0, z: c.z }
  }
}
function onUp(e: PointerEvent): void {
  const d = drag
  if (!d || d.pointer !== e.pointerId) return
  // 系統手勢打斷的不算點一下
  const cancelled = e.type !== 'pointerup'
  if (d.moved && d.kind !== 'pan') follow()
  drag = null
  wake()
  if (d.kind === 'pet') {
    if (d.moved) dropPet()
    return // 點一下：交給 click（滑鼠、手指、鍵盤都會觸發）
  }
  if (d.kind === 'pan') {
    if (d.moved) {
      // 停住一下才放手：不要再往前滑
      speed = e.timeStamp - d.t > 80 ? 0 : Math.max(-9, Math.min(9, speed))
    } else if (!cancelled && scene?.pick(d.px, d.py).kind === 'floor') {
      const to = scene.onFloor(d.px, d.py)
      if (!props.asking && !props.dancing) getUp(() => walkTo(to))
    }
    return
  }
  const f = find(d.id)
  if (!d.moved || !d.at) {
    dragId.value = null
    if (cancelled || !f) return
    poke(f.item)
    const act = actionFor(f.item)
    if (props.asking) return
    // 正在跳舞就不走過去；還是要說點了什麼，才能再點一次音響關掉
    if (!props.dancing && act !== 'hop' && busyAt?.id !== d.id) {
      use(f)
      keepGoing = true
    }
    emit('name', f.item)
    return
  }
  dropFurniture(d.item!, d.at)
}
function dropFurniture(item: FurnitureItem, at: Pose): void {
  let y = fromWallY(at.y)
  let { x } = at
  if (item.place !== 'wall') {
    let foot: Foot = { ...sizeOf(item), x: at.x, z: at.z }
    // 撞到別的家具就放在旁邊的空位，存的也是那個位置
    if (item.place === 'floor') foot = settle([...feetOf(false), foot], feetOf(true)).pop()!
    x = foot.x
    y = fromZ(foot.z)
  }
  dragId.value = null
  const l = live.get(item.id)
  if (l) l.bounce = 1
  emit('place', item.id, fromX(x), y)
  sfx.pop()
}
function dropPet(): void {
  held.value = false
  ignoreClickUntil = performance.now() + 400
  const f = find(target)
  target = null
  sfx.pop()
  if (f && actionFor(f.item) !== 'hop') return use(f, true)
  if (f) hopT = 1
  const s = nearestFree(pet, feet.value)
  jumpTo({ x: s.x, y: 0, z: s.z }, rest)
}
function onPetClick(): void {
  if (performance.now() < ignoreClickUntil) return
  if (busy.value) getUp(rest) // 醒來，說完話再去散步
  emit('tapPet')
}

// ── 外面的變化 ──
/** 沒換背景時用那間房間本來的牆和地板 */
const shell = computed(() => props.look.background ?? `room-${props.look.room}`)
// 換房間：牠跟著過去，站到中間。要排在 placed 的監看前面，新家具才不會當成「放到牠身上」
let entering = false
watch(
  () => props.look.room,
  () => {
    halt()
    drag = jump = null
    dragId.value = busyAt = target = null
    busy.value = null
    held.value = lampOff.value = false
    speed = goal = cam = 0
    Object.assign(
      pet,
      { x: 0, y: 0, z: 1.3, lie: 0, lift: 0 },
      nearestFree({ x: 0, z: 1.3 }, feet.value),
    )
    hopT = 1
    entering = true
    void nextTick(() => (entering = false))
    rest()
    wake()
  },
)
const pieces = () =>
  placed.value.map(({ item }) => ({ id: item.id, art: item.art, look: item.look }))
watch(placed, (list) => {
  const fresh = new Set(scene?.setFurniture(pieces()))
  for (const id of live.keys()) if (!find(id)) live.delete(id)
  const isNew = list.find(
    (p) => fresh.has(p.item.id) && p.item.place === 'floor' && !live.has(p.item.id),
  )
  for (const p of list) {
    if (fresh.has(p.item.id)) live.set(p.item.id, { at: { ...p.at }, lift: 0, bounce: 1, swing: 0 })
  }
  if (busyAt) {
    // 家具被搬走或收起來，寵物就下來
    const f = find(busyAt.id)
    if (!f || dragId.value === busyAt.id || f.at.x !== busyAt.x || f.at.z !== busyAt.z) getUp(rest)
  } else if (!held.value && !jump && !path.length && !isFree(pet, feet.value)) {
    // 家具放到寵物身上：牠自己讓開
    walkTo(pet)
  }
  if (isNew && !entering) stepAside(isNew.foot)
  wake()
})
watch(shell, (id) => {
  scene?.setRoom(id)
  wake()
})
watch([dark, () => props.on], wake)
watch(
  () => props.hop,
  (on) => {
    if (!on) return
    hopT = 1
    wake()
  },
)
watch(
  () => props.dancing,
  (on) => {
    if (on && busy.value) getUp(rest)
    wake()
  },
)
watch(
  () => [props.word, props.saying, props.asking, props.sentence],
  (now) => {
    if (now.some(Boolean) && !busy.value && !held.value) {
      if (time > asideUntil && !keepGoing) halt()
      strollAt = time + TALK_S
    }
    keepGoing = false
    placeWalker()
    wake()
  },
  { flush: 'post' },
)

// 比對 id：試穿時左右滑也會產生新的清單，內容一樣就不用重做
const wearing = computed(() =>
  [props.kind, hat.value?.id, ...outfits.value.map((o) => o.id)].join(' '),
)
watch(wearing, () => {
  scene?.setPet(props.kind, hat.value, outfits.value)
  wake()
})
watch(frame, resize)

let ro: ResizeObserver | undefined
function onLost(e: Event): void {
  e.preventDefault()
  emit('unsupported')
}
onMounted(() => {
  if (!canvas.value || !root.value) return
  try {
    scene = new RoomScene(canvas.value)
    scene.setRoom(shell.value)
    scene.setFurniture(pieces())
    scene.setPet(props.kind, hat.value, outfits.value)
  } catch {
    scene?.dispose()
    scene = null
    emit('unsupported')
    return
  }
  for (const p of placed.value) {
    live.set(p.item.id, { at: { ...p.at }, lift: 0, bounce: 0, swing: 0 })
  }
  Object.assign(pet, nearestFree(pet, feet.value))
  canvas.value.addEventListener('webglcontextlost', onLost)
  ro = new ResizeObserver(resize)
  ro.observe(root.value)
  resize()
})
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  ro?.disconnect()
  canvas.value?.removeEventListener('webglcontextlost', onLost)
  scene?.dispose()
  scene = null
})

const label = computed(() => {
  const names = placed.value.map((p) => p.item.name)
  return names.length ? `小屋，擺了${names.join('、')}${props.visiting ? '' : '，可以拖'}` : '小屋'
})
</script>

<template>
  <div ref="root" class="scene">
    <canvas
      ref="canvas"
      role="img"
      :aria-label="label"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
      @lostpointercapture="onUp"
    />
    <div ref="walkerEl" class="walker">
      <span v-if="busy && ICON[busy]" :key="busy" class="doing" aria-hidden="true">{{
        ICON[busy]
      }}</span>
      <PetBubble
        ref="bubble"
        :saying="saying"
        :word="word"
        :asking="asking"
        :sentence="sentence"
        @hear="emit('hear')"
      />
      <button
        class="pet-btn"
        type="button"
        :aria-label="`${look.name}，點一下`"
        @pointerdown="onPetDown"
        @pointermove="onMove"
        @pointerup="onUp"
        @pointercancel="onUp"
        @lostpointercapture="onUp"
        @click="onPetClick"
      />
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
  isolation: isolate;
  overflow: hidden;
  /* clip：用鍵盤選到畫面外的寵物時，瀏覽器不會偷偷捲動 */
  overflow: clip;
  border-radius: var(--radius-card);
  border: 3px solid var(--surface-hi);
  box-shadow:
    0 0 0 4px var(--dialog-border),
    var(--shadow-block);
}
canvas {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  cursor: grab;
}
canvas:active {
  cursor: grabbing;
}
.walker {
  position: absolute;
  left: 0;
  top: 0;
  pointer-events: none;
}
.pet-btn {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 40%;
  background: none;
  pointer-events: auto;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  cursor: grab;
}
.doing {
  position: absolute;
  right: -4%;
  top: -4%;
  z-index: 2;
  font-size: 28px;
  line-height: 1;
  animation: float-up 1.6s ease-in-out infinite;
}
@keyframes float-up {
  50% {
    transform: translateY(-8px);
  }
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
  .doing {
    animation: none;
  }
}
</style>
