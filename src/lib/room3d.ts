import type { FurnitureArtId, FurnitureItem } from '@/types/pet'
import { FLOOR_TOP, ROOM_RATIO } from '@/data/petRoom'

/*
 * 3D 寵物小屋的位置計算（不碰畫面）。
 * 存檔的位置跟平面小屋共用：x 是房間寬度 %，y 是房間高度 %（物品底部）。
 * 3D 裡 x 是左右、z 是前後（越大越靠近鏡頭），牆上的東西 y 變成離地高度。
 */
/** 房間高度的 1% 是幾個單位長度 */
const UNIT = 0.05
export const ROOM_W = ROOM_RATIO * 100 * UNIT
export const ROOM_D = 4.8
export const WALL_H = 3.7
/** 立體的東西看起來比平面小，家具都放大一點 */
const FURN_SCALE = 1.12
/** 存檔 y：最靠牆、最靠前 */
const Y_BACK = FLOOR_TOP + 2
const Y_FRONT = 99
/** 牆上 1% 是多高 */
const WALL_UNIT = WALL_H / FLOOR_TOP

export interface Spot {
  x: number
  z: number
}
/** 地板上佔的範圍（中心＋寬、深） */
export interface Foot extends Spot {
  w: number
  d: number
}

/** 家具前後有多深（牆上的東西用不到） */
const DEPTH: Partial<Record<FurnitureArtId, number>> = {
  bed: 1.5,
  sofa: 1.1,
  table: 0.95,
  desk: 0.8,
  chair: 0.75,
  bookshelf: 0.55,
  kitchen: 0.8,
  lamp: 0.6,
  plant: 0.7,
  bear: 0.65,
  'boss-meadow': 0.55,
  'boss-ocean': 0.55,
  'boss-snow': 0.55,
  'boss-candy': 0.55,
  'boss-space': 0.55,
  vacuum: 0.55,
  'xmas-tree': 1.6,
  rug: 1.7,
  wardrobe: 0.7,
  mirror: 0.5,
  toybox: 0.7,
  fridge: 0.75,
  sink: 0.75,
  dining: 1,
  tv: 0.65,
  piano: 0.85,
  fishtank: 0.65,
  tent: 1.55,
  horse: 0.65,
  oven: 0.8,
  bathtub: 1.35,
  toilet: 0.95,
  washstand: 0.75,
  shower: 1.2,
  washer: 0.8,
  stereo: 0.6,
  slide: 1.1,
  swing: 1.2,
  trampoline: 1.6,
  fireplace: 0.95,
  bunk: 1.45,
  moonlamp: 0.55,
  easel: 0.8,
  globe: 0.65,
  hoop: 0.95,
  popcorn: 0.8,
  icecream: 0.9,
  capsule: 0.75,
  soil: 0.95,
  plot: 0.95,
  pond: 2.3,
}

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v))

export const sizeOf = (item: FurnitureItem): { w: number; d: number; h: number } => ({
  w: item.w * UNIT * FURN_SCALE,
  d: DEPTH[item.art] ?? 0.7,
  h: item.h * UNIT * FURN_SCALE,
})

export const toX = (x: number): number => (x / 100 - 0.5) * ROOM_W
export const fromX = (x: number): number => (x / ROOM_W + 0.5) * 100
export const toZ = (y: number): number =>
  ((clamp(y, Y_BACK, Y_FRONT) - Y_BACK) / (Y_FRONT - Y_BACK) - 0.5) * ROOM_D
export const fromZ = (z: number): number => (z / ROOM_D + 0.5) * (Y_FRONT - Y_BACK) + Y_BACK
/** 牆上物品的底部離地多高 */
export function toWallY(item: FurnitureItem, y: number): number {
  // 最高只到存檔允許的位置（clampSpot 的 h + 1），放手才不會往下彈
  const top = Math.min(WALL_H - sizeOf(item).h - 0.08, (FLOOR_TOP - item.h - 1) * WALL_UNIT)
  return clamp((FLOOR_TOP - y) * WALL_UNIT, 0.3, top)
}
export const fromWallY = (h: number): number => FLOOR_TOP - h / WALL_UNIT

/** 整件都在房間裡 */
export function clampFoot(f: Foot): Foot {
  return {
    ...f,
    x: clamp(f.x, -ROOM_W / 2 + f.w / 2 + 0.05, ROOM_W / 2 - f.w / 2 - 0.05),
    z: clamp(f.z, -ROOM_D / 2 + f.d / 2 + 0.05, ROOM_D / 2 - f.d / 2),
  }
}

/** slack：碰到一點點不算（位置存檔時會四捨五入）；找新位置時要完全沒碰到 */
const overlaps = (a: Foot, b: Foot, slack = 0.05): boolean =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 - slack && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - slack

/**
 * 立體的家具不能疊在一起：照順序放，撞到前面的就移到最近的空位。
 * 剛拖過的排最後（moveFurniture），所以是它自己讓開。
 * 房間太滿、有一件放不下時，改從大件開始重排一次。
 * fixed：不能動的（花圃、魚池），大家都要讓它
 */
export function settle(feet: readonly Foot[], fixed: readonly Foot[] = []): Foot[] {
  const first = place(feet, fixed)
  if (first.fits) return first.placed
  const order = feet.map((_, i) => i).sort((a, b) => area(feet[b]!) - area(feet[a]!))
  const again = place(
    order.map((i) => feet[i]!),
    fixed,
  )
  if (!again.fits) return first.placed
  const out: Foot[] = []
  order.forEach((i, k) => (out[i] = again.placed[k]!))
  return out
}
const area = (f: Foot): number => f.w * f.d

function place(feet: readonly Foot[], fixed: readonly Foot[]): { placed: Foot[]; fits: boolean } {
  const placed: Foot[] = [...fixed]
  let fits = true
  for (const raw of feet) {
    const want = clampFoot(raw)
    let best = want
    if (placed.some((p) => overlaps(p, want))) {
      let near = Infinity
      const step = 0.15
      for (let x = -ROOM_W / 2; x <= ROOM_W / 2; x += step) {
        for (let z = -ROOM_D / 2; z <= ROOM_D / 2; z += step) {
          const c = clampFoot({ ...want, x, z })
          const dist = Math.hypot(c.x - want.x, c.z - want.z)
          if (dist < near && !placed.some((p) => overlaps(p, c, 0))) {
            near = dist
            best = c
          }
        }
      }
      if (near === Infinity) fits = false
    }
    placed.push(best)
  }
  return { placed: placed.slice(fixed.length), fits }
}

// ── 寵物走路：繞過家具 ──
const CELL = 0.3
const COLS = Math.floor((ROOM_W - 1) / CELL) + 1
const ROWS = Math.floor((ROOM_D - 0.9) / CELL) + 1
const cellX = (c: number): number => (c - (COLS - 1) / 2) * CELL
const cellZ = (r: number): number => (r - (ROWS - 1) / 2) * CELL

/** 寵物站得下嗎（左右要留半個身體） */
export function isFree(p: Spot, feet: readonly Foot[]): boolean {
  return !feet.some(
    (f) => Math.abs(p.x - f.x) < f.w / 2 + 0.45 && Math.abs(p.z - f.z) < f.d / 2 + 0.32,
  )
}

/** 離這裡最近、站得下的地方；房間塞滿就留在原地 */
export function nearestFree(p: Spot, feet: readonly Foot[]): Spot {
  const want = {
    x: clamp(p.x, cellX(0), cellX(COLS - 1)),
    z: clamp(p.z, cellZ(0), cellZ(ROWS - 1)),
  }
  if (isFree(want, feet)) return want
  let best = want
  let near = Infinity
  for (let i = 0; i < COLS * ROWS; i++) {
    const c = { x: cellX(i % COLS), z: cellZ(Math.floor(i / COLS)) }
    const dist = Math.hypot(c.x - want.x, c.z - want.z)
    if (dist < near && isFree(c, feet)) {
      near = dist
      best = c
    }
  }
  return best
}

function clearLine(a: Spot, b: Spot, feet: readonly Foot[]): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1)
  for (let i = 1; i < n; i++) {
    const t = i / n
    if (!isFree({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, feet)) return false
  }
  return true
}

/** 從 from 走到 to 附近要經過的點（不含起點）；真的走不到就直接過去 */
export function findPath(from: Spot, to: Spot, feet: readonly Foot[]): Spot[] {
  const end = nearestFree(to, feet)
  const start = nearestFree(from, feet)
  const lead = isFree(from, feet) ? [] : [start]
  if (clearLine(start, end, feet)) return [...lead, end]
  const index = (p: Spot): number =>
    clamp(Math.round(p.x / CELL + (COLS - 1) / 2), 0, COLS - 1) +
    clamp(Math.round(p.z / CELL + (ROWS - 1) / 2), 0, ROWS - 1) * COLS
  const spot = (i: number): Spot => ({ x: cellX(i % COLS), z: cellZ(Math.floor(i / COLS)) })
  const free = Array.from({ length: COLS * ROWS }, (_, i) => isFree(spot(i), feet))
  const s = index(nearestCell(start, free, spot))
  const goal = index(nearestCell(end, free, spot))
  const prev = new Map<number, number>([[s, -1]])
  const queue = [s]
  for (let q = 0; q < queue.length && !prev.has(goal); q++) {
    const i = queue[q]!
    const c = i % COLS
    const r = Math.floor(i / COLS)
    for (const [dc, dr] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      if (c + dc < 0 || c + dc >= COLS || r + dr < 0 || r + dr >= ROWS) continue
      const n = i + dc + dr * COLS
      if (!free[n] || prev.has(n)) continue
      prev.set(n, i)
      queue.push(n)
    }
  }
  if (!prev.has(goal)) return [...lead, end]
  const cells: Spot[] = [end]
  for (let i = goal; i !== -1; i = prev.get(i)!) cells.unshift(spot(i))
  // 一格一格走很呆板：看得到的地方就直接走過去
  const path: Spot[] = []
  let at = start
  for (let i = 0; i < cells.length;) {
    let far = i
    for (let j = cells.length - 1; j > i; j--) {
      if (clearLine(at, cells[j]!, feet)) {
        far = j
        break
      }
    }
    at = cells[far]!
    path.push(at)
    i = far + 1
  }
  return [...lead, ...path]
}
function nearestCell(p: Spot, free: readonly boolean[], spot: (i: number) => Spot): Spot {
  let best = p
  let near = Infinity
  free.forEach((ok, i) => {
    if (!ok) return
    const c = spot(i)
    const dist = Math.hypot(c.x - p.x, c.z - p.z)
    if (dist < near) {
      near = dist
      best = c
    }
  })
  return best
}

// ── 寵物用家具 ──
/** 坐上去的：離家具中心多遠、多高 */
const SEAT: Partial<Record<FurnitureArtId, { x: number; y: number; z: number }>> = {
  bed: { x: 0.35, y: 1.02, z: 0.05 },
  sofa: { x: 0, y: 0.6, z: 0.24 },
  chair: { x: 0, y: 0.55, z: 0.2 },
  rug: { x: 0, y: 0.05, z: 0.1 },
  horse: { x: -0.12, y: 0.66, z: 0.04 },
  bathtub: { x: 0, y: 0.3, z: 0 },
  toilet: { x: 0, y: 0.58, z: 0.14 },
  shower: { x: 0, y: 0.14, z: 0.1 },
  bunk: { x: 0.35, y: 0.99, z: 0.15 },
  slide: { x: 0.02, y: 0.86, z: 0.08 },
  swing: { x: 0, y: 0.5, z: 0.08 },
  trampoline: { x: 0, y: 0.52, z: 0 },
}
/** 站旁邊的預設站哪邊（-1 左、1 右） */
const SIDE: Partial<Record<FurnitureArtId, -1 | 1>> = {
  bear: 1,
  plant: 1,
  'xmas-tree': 1,
}

/** 站斜前方，不站旁邊：比較高，站旁邊會被它的門或隔壁的家具擋住 */
const IN_FRONT = new Set<FurnitureArtId>([
  'wardrobe',
  'mirror',
  'fridge',
  'sink',
  'tv',
  'piano',
  'oven',
  'tent',
  'washstand',
  'washer',
  'fireplace',
  'hoop',
  'popcorn',
  'icecream',
  'capsule',
  'plot',
])

export interface PlaySpot {
  /** 先走到地板上的這裡 */
  floor: Spot
  /** 再跳上去；站旁邊的沒有 */
  seat?: { x: number; y: number; z: number }
}
/** 寵物要用這件家具時站哪裡；others 是地板上所有家具（含自己） */
export function playSpot(
  art: FurnitureArtId,
  foot: Foot,
  others: readonly Foot[],
  view?: readonly [number, number],
): PlaySpot {
  const seat = SEAT[art]
  if (seat) {
    const at = { x: foot.x + seat.x, y: seat.y, z: foot.z + seat.z }
    const front = art === 'rug' ? at.z : foot.z + foot.d / 2 + 0.4
    return { floor: nearestFree({ x: at.x, z: front }, others), seat: at }
  }
  const side = SIDE[art] ?? -1
  const front = IN_FRONT.has(art)
  const at = [side, -side].map((s) => ({
    x: foot.x + s * (foot.w / 2 + (front ? 0.25 : 0.55)),
    z: foot.z + (front ? foot.d / 2 + 0.5 : Math.min(0.25, foot.d / 4)),
  }))
  // 站得下、而且目前看得到的那邊優先
  const cost = (p: Spot): number => {
    const free = nearestFree(p, others)
    const out = view ? Math.max(0, view[0] - p.x, p.x - view[1]) : 0
    return Math.hypot(free.x - p.x, free.z - p.z) + out
  }
  const [a, b] = at as [Spot, Spot]
  return { floor: nearestFree(cost(b) < cost(a) - 0.05 ? b : a, others) }
}

/** 鞦韆現在盪到幾度（弧度）、吊點離座板多遠：繩子和寵物用同一個算法才會一起動 */
export const SWING_LEN = 2
export const swingAngle = (time: number): number => Math.sin(time * 2.5) * 0.32
/** 彈跳床上跳多高 */
export const bounceHeight = (time: number): number => Math.abs(Math.sin(time * 3.6)) * 0.72

/** 投籃：球現在在哪裡（籃球架的座標）。丟上去 → 進框掉下來 → 彈回寵物手上 */
export function shotAt(time: number): [number, number, number] {
  const t = (time * 0.55) % 1
  if (t < 0.45) {
    const p = t / 0.45
    return [-0.6 * (1 - p), 1 + 0.85 * p + Math.sin(p * Math.PI) * 0.65, 0.9 - 0.74 * p]
  }
  if (t < 0.65) {
    const p = (t - 0.45) / 0.2
    return [0, 1.85 - 1.68 * p * p, 0.16]
  }
  const p = (t - 0.65) / 0.35
  return [-0.6 * p, 0.17 + 0.83 * p + Math.sin(p * Math.PI) * 0.35, 0.16 + 0.74 * p]
}

/**
 * 會帶著寵物到處動的家具：從坐的位置（SEAT）移開多少、面向哪裡。
 * time：場景的時間；since：開始玩幾秒了（剛開始慢慢動起來）
 */
export function playMove(
  art: FurnitureArtId,
  time: number,
  since: number,
): { x: number; y: number; z: number; yaw: number } | null {
  const soft = 1 - Math.exp(-since * 8)
  if (art === 'swing') {
    const a = swingAngle(time) * soft
    return { x: 0, y: SWING_LEN * (1 - Math.cos(a)), z: SWING_LEN * Math.sin(a), yaw: 0 }
  }
  if (art === 'trampoline') return { x: 0, y: bounceHeight(time) * soft, z: 0, yaw: 0 }
  if (art !== 'slide') return null
  // 上面坐好 → 溜下來 → 停一下 → 跳回上面
  const end = { x: 0.98, y: -0.6 }
  const t = since % 3.4
  if (t < 0.6) return { x: 0, y: 0, z: 0, yaw: 0.8 }
  if (t < 1.6) {
    const p = (t - 0.6) ** 2
    return { x: end.x * p, y: end.y * p, z: 0, yaw: 0.8 }
  }
  if (t < 2.2) return { ...end, z: 0, yaw: 0 }
  const p = Math.min(1, (t - 2.2) / 0.8)
  return {
    x: end.x * (1 - p),
    y: end.y * (1 - p) + Math.sin(p * Math.PI) * 0.5,
    z: 0,
    yaw: p < 1 ? -0.8 : 0.8,
  }
}

/** 要坐上去、躺上去的家具：從左、右、前面挑走起來最近的一邊跳上去，不用繞一大圈 */
export function boardSpot(foot: Foot, from: Spot, others: readonly Foot[]): Spot {
  const side = foot.w / 2 + 0.55
  const spots = [
    { x: foot.x, z: foot.z + foot.d / 2 + 0.4 },
    { x: foot.x - side, z: foot.z + 0.1 },
    { x: foot.x + side, z: foot.z + 0.1 },
  ].map((p) => nearestFree(p, others))
  const walk = (to: Spot): number => {
    let at = from
    let sum = 0
    for (const p of findPath(from, to, others)) {
      sum += Math.hypot(p.x - at.x, p.z - at.z)
      at = p
    }
    return sum
  }
  return spots.reduce((a, b) => (walk(b) < walk(a) - 0.2 ? b : a))
}
