import type { PetState, PlacedFurniture, ProgressData } from './progressStorage'
import {
  ROOM_IDS,
  type FurnitureItem,
  type ItemCategory,
  type RoomId,
  type ShopItem,
} from '@/types/pet'
import { FLOOR_TOP, getItem, PET_H, ROOM_RATIO, SHOP } from '@/data/petRoom'

/** 過關拿幾顆星：第一次 3 顆，重玩已經過關的單元 1 顆 */
export function clearReward(prevStars: number | undefined): number {
  return (prevStars ?? 0) > 0 ? 1 : 3
}

/** 拿到星星：可用和總共拿過的都加 */
export function addStars(data: ProgressData, n: number): void {
  data.wallet += n
  data.earned += n
}

/** 家長加減星星的快速按鈕 */
export const PARENT_STAR_STEPS = [1, 3, 5] as const
/** 家長自己輸入數量時最多幾位數（999 顆） */
export const STAR_INPUT_DIGITS = 3

/** 家長輸入的數量：只留數字（全形也收），最多 3 位數 */
export function cleanStarInput(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[^0-9]/g, '')
    .slice(0, STAR_INPUT_DIGITS)
}

/**
 * 家長加減星星（2026-12-24）。加：跟過關拿到的一樣，可用和總共都加。
 * 扣：可用星星最少扣到 0；總共拿過的一起收回，但不會少於可用的。
 * 回傳實際變了幾顆（扣到 0 時可能比要扣的少）
 */
export function adjustStars(data: ProgressData, n: number): number {
  if (!Number.isInteger(n) || n === 0) return 0
  if (n > 0) {
    addStars(data, n)
    return n
  }
  const take = Math.min(-n, data.wallet)
  if (take === 0) return 0
  data.wallet -= take
  data.earned = Math.max(data.wallet, data.earned - take)
  return -take
}

/** 還差幾顆星才買得起（買得起是 0） */
export function shortBy(data: ProgressData, item: ShopItem): number {
  return Math.max(0, item.price - data.wallet)
}

/** gift：只能收禮拿到，不能買 */
export type BuyResult = 'bought' | 'owned' | 'short' | 'gift'

/** 買東西：只扣可用星星，總共拿過的不變 */
export function buyItem(data: ProgressData, item: ShopItem): BuyResult {
  if (data.owned.includes(item.id)) return 'owned'
  if (item.giftOnly) return 'gift'
  if (shortBy(data, item) > 0) return 'short'
  data.wallet -= item.price
  data.owned.push(item.id)
  return 'bought'
}

/** 商店的一個分類：只有還沒買、而且有在賣的 */
export function shopItems(data: ProgressData, category: ItemCategory): ShopItem[] {
  return SHOP.filter((i) => i.category === category && !i.giftOnly && !data.owned.includes(i.id))
}

/** 包包的一個分類：已經有的，買的和收到的禮物都在 */
export function bagItems(data: ProgressData, category: ItemCategory): ShopItem[] {
  return SHOP.filter((i) => i.category === category && data.owned.includes(i.id))
}

/** 孵蛋：決定寵物和名字；送的禮物直接擁有並穿上 */
export function hatchPet(
  data: ProgressData,
  kind: string,
  name: string,
  gift?: ShopItem,
): PetState {
  const pet: PetState = {
    kind,
    name: name.trim(),
    hat: null,
    outfits: [],
    background: null,
    furniture: [],
    room: 'living',
    away: {},
  }
  data.pet = pet
  if (gift) {
    if (!data.owned.includes(gift.id)) data.owned.push(gift.id)
    equip(data, gift)
  }
  return data.pet
}

export function isEquipped(pet: PetState | null, item: ShopItem): boolean {
  if (!pet) return false
  switch (item.category) {
    case 'hat':
      return pet.hat === item.id
    case 'outfit':
      return pet.outfits.includes(item.id)
    case 'background':
      return pet.background === item.id
    case 'furniture':
      return pet.furniture.some((f) => f.id === item.id)
  }
}

/** 換到另一間：現在這間的布置收進 away，拿出那一間的（沒布置過就是空的） */
export function goRoom(data: ProgressData, to: RoomId): boolean {
  const pet = data.pet
  if (!pet || pet.room === to) return false
  const next = pet.away[to] ?? { background: null, furniture: [] }
  const { [to]: _gone, ...rest } = pet.away
  pet.away = { ...rest, [pet.room]: { background: pet.background, furniture: pet.furniture } }
  pet.room = to
  pet.background = next.background
  pet.furniture = next.furniture
  return true
}

/** 這件家具擺在別的哪一間；沒有就是 null */
export function awayRoomOf(pet: PetState | null, id: string): RoomId | null {
  return ROOM_IDS.find((r) => pet?.away[r]?.furniture.some((f) => f.id === id)) ?? null
}

/** 從別間拿走這件家具（每件只有一個，擺到這間就要從那間搬走） */
function takeAway(pet: PetState, id: string): void {
  const from = awayRoomOf(pet, id)
  const room = from && pet.away[from]
  if (room) room.furniture = room.furniture.filter((f) => f.id !== id)
}

/**
 * 家具可以拖到房間任何地方（2026-12-23 使用者要求），只限制整件不超出房間。
 * x、y 是物品底部中央（見 FurnitureItem）
 */
export function clampSpot(item: FurnitureItem, x: number, y: number): { x: number; y: number } {
  const half = item.w / 2 / ROOM_RATIO
  // 存到小數第一位就夠了
  const clamp = (v: number, a: number, b: number): number =>
    Math.round(Math.min(b, Math.max(a, v)) * 10) / 10
  return { x: clamp(x, half, 100 - half), y: clamp(y, item.h + 1, 99) }
}

/** 家具擺出來時放哪裡：at 有給就放那裡（畫面正中間，或試擺時拖到的位置），沒給 y 用預設高度 */
export interface Spot {
  x: number
  y?: number
}
function placeNew(item: FurnitureItem, at?: Spot): PlacedFurniture {
  return { id: item.id, ...clampSpot(item, at?.x ?? item.x, at?.y ?? item.y) }
}

/** 拖曳家具：移到新位置（會限制在能放的地方），並移到同一層最前面 */
export function moveFurniture(data: ProgressData, id: string, x: number, y: number): void {
  const pet = data.pet
  const item = getItem(id)
  if (!pet || item?.category !== 'furniture') return
  if (!pet.furniture.some((f) => f.id === id)) return
  pet.furniture = [...pet.furniture.filter((f) => f.id !== id), { id, ...clampSpot(item, x, y) }]
}

/** 穿上／脫下、擺出來／收起來（切換）；沒買過的不能用。回傳切換後是不是在用 */
export function equip(data: ProgressData, item: ShopItem, at?: Spot): boolean {
  const pet = data.pet
  if (!pet || !data.owned.includes(item.id)) return false
  const on = !isEquipped(pet, item)
  switch (item.category) {
    case 'hat':
      pet.hat = on ? item.id : null
      break
    case 'outfit':
      pet.outfits = wearOutfit(pet.outfits, item, on)
      break
    case 'background':
      pet.background = on ? item.id : null
      break
    case 'furniture':
      if (on) takeAway(pet, item.id)
      pet.furniture = on
        ? [...pet.furniture, placeNew(item, at)]
        : pet.furniture.filter((f) => f.id !== item.id)
      break
  }
  return on
}

/** 穿上（同位置的那件會被換掉）或脫下一件衣服，回傳新的清單 */
function wearOutfit(outfits: readonly string[], item: ShopItem, on: boolean): string[] {
  if (item.category !== 'outfit') return [...outfits]
  if (!on) return outfits.filter((id) => id !== item.id)
  const kept = outfits.filter((id) => {
    const other = getItem(id)
    return other?.category !== 'outfit' || other.slot !== item.slot
  })
  return [...kept, item.id]
}

/** 試穿：把選中的商品疊在目前的樣子上（不存檔） */
export function previewLook(pet: PetState, item: ShopItem | undefined, at?: Spot): PetState {
  if (!item || isEquipped(pet, item)) return pet
  const look = { ...pet, furniture: [...pet.furniture] }
  if (item.category === 'hat') look.hat = item.id
  else if (item.category === 'outfit') look.outfits = wearOutfit(pet.outfits, item, true)
  else if (item.category === 'background') look.background = item.id
  else look.furniture.push(placeNew(item, at))
  return look
}

// ── 寵物跟家具玩（2026-12-23 使用者要求）──
/** 寵物被拖到家具上時做的事；沒列到的家具開心跳一下 */
export type PetAction =
  | 'sleep'
  | 'sit'
  | 'roll'
  | 'eat'
  | 'read'
  | 'hug'
  | 'water'
  | 'study'
  | 'cook'
  | 'vacuum'
  | 'cheer'
  | 'dress'
  | 'admire'
  | 'play'
  | 'snack'
  | 'wash'
  | 'cake'
  | 'watch'
  | 'music'
  | 'fish'
  | 'camp'
  | 'ride'
  | 'bake'
  | 'bath'
  | 'potty'
  | 'shower'
  | 'laundry'
  | 'slide'
  | 'swing'
  | 'bounce'
  | 'warm'
  | 'nap'
  | 'paint'
  | 'globe'
  | 'shoot'
  | 'popcorn'
  | 'icecream'
  | 'hop'
const FURNITURE_ACTION: Partial<Record<FurnitureItem['art'], PetAction>> = {
  bed: 'sleep',
  sofa: 'sit',
  rug: 'roll',
  table: 'eat',
  bookshelf: 'read',
  bear: 'hug',
  plant: 'water',
  chair: 'sit',
  desk: 'study',
  kitchen: 'cook',
  vacuum: 'vacuum',
  'xmas-tree': 'cheer',
  wardrobe: 'dress',
  mirror: 'admire',
  toybox: 'play',
  fridge: 'snack',
  sink: 'wash',
  dining: 'cake',
  tv: 'watch',
  piano: 'music',
  fishtank: 'fish',
  tent: 'camp',
  horse: 'ride',
  oven: 'bake',
  bathtub: 'bath',
  toilet: 'potty',
  washstand: 'wash',
  shower: 'shower',
  washer: 'laundry',
  slide: 'slide',
  swing: 'swing',
  trampoline: 'bounce',
  fireplace: 'warm',
  bunk: 'sleep',
  moonlamp: 'nap',
  easel: 'paint',
  globe: 'globe',
  hoop: 'shoot',
  popcorn: 'popcorn',
  icecream: 'icecream',
  capsule: 'cheer',
  plot: 'water',
  pond: 'fish',
}
export function actionFor(item: FurnitureItem): PetAction {
  return FURNITURE_ACTION[item.art] ?? 'hop'
}

export interface FurnitureSpot {
  item: FurnitureItem
  x: number
  y: number
}

/** 家具在房間裡佔的範圍（房間 %）；地毯的 y 是中間，其他是底部 */
function box(f: FurnitureSpot): { l: number; r: number; t: number; b: number } {
  const hw = f.item.w / 2 / ROOM_RATIO
  const rug = f.item.place === 'rug'
  return {
    l: f.x - hw,
    r: f.x + hw,
    t: rug ? f.y - f.item.h / 2 : f.y - f.item.h,
    b: rug ? f.y + f.item.h / 2 : f.y,
  }
}

/** 手指底下是哪件家具：疊在一起時拿畫在最前面的（越下面越前面，地毯最後） */
export function furnitureAt(
  list: readonly FurnitureSpot[],
  x: number,
  y: number,
): FurnitureSpot | null {
  let best: FurnitureSpot | null = null
  let bestDepth = -1
  for (const f of list) {
    const b = box(f)
    if (x < b.l || x > b.r || y < b.t || y > b.b) continue
    const d = f.item.place === 'rug' ? 0 : 1 + f.y
    if (d > bestDepth) {
      best = f
      bestDepth = d
    }
  }
  return best
}

/** 寵物腳底能站的範圍：地板上、整隻在房間裡 */
export function petSpot(x: number, y: number): { x: number; y: number } {
  const half = (PET_H * (160 / 170)) / 2 / ROOM_RATIO
  return {
    x: Math.min(100 - half, Math.max(half, x)),
    y: Math.min(99, Math.max(FLOOR_TOP + PET_H * 0.6, y)),
  }
}

/**
 * 跟著家具：家具可以擺在任何高度（例如床推到牆邊），寵物就跟著過去，
 * 只限制整隻在房間裡，不要硬拉回地板（不然會睡到床外面的地上）
 */
function nearSpot(x: number, y: number): { x: number; y: number } {
  const s = petSpot(x, y)
  return { x: s.x, y: Math.min(99, Math.max(PET_H + 2, y)) }
}

/**
 * 站在家具旁邊的：預設站哪一邊（-1 左、1 右）、離家具中心多遠（hw＝家具半寬）、腳往下多少
 */
const BESIDE: Partial<
  Record<FurnitureItem['art'], { side: -1 | 1; gap: (hw: number) => number; dy: number }>
> = {
  table: { side: -1, gap: (hw) => hw * 0.7, dy: 2 },
  desk: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  kitchen: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  vacuum: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  wardrobe: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  mirror: { side: -1, gap: (hw) => hw + 4, dy: 1 },
  toybox: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  fridge: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  sink: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  dining: { side: -1, gap: (hw) => hw * 0.9, dy: 2 },
  tv: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  piano: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  fishtank: { side: 1, gap: (hw) => hw + 4.5, dy: 1 },
  tent: { side: -1, gap: (hw) => hw + 3, dy: 1 },
  oven: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  washstand: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  washer: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  fireplace: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  moonlamp: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  easel: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  globe: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  hoop: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  popcorn: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  icecream: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  capsule: { side: -1, gap: (hw) => hw + 4.5, dy: 1 },
  bear: { side: 1, gap: (hw) => hw + 4, dy: 1 },
  'xmas-tree': { side: 1, gap: (hw) => hw, dy: 3 },
  plant: { side: 1, gap: (hw) => hw + 4, dy: 1 },
  plot: { side: 1, gap: (hw) => hw + 3, dy: 2 },
  pond: { side: -1, gap: (hw) => hw + 3, dy: 2 },
}

/**
 * 站旁邊：先看預設那一邊；那邊會碰到房間邊緣（被擠過去擋住家具），
 * 或另一邊比較靠近目前畫面（view：看得到的範圍，房間 %），就站另一邊
 */
function besideSpot(f: FurnitureSpot, view?: readonly [number, number]): { x: number; y: number } {
  const b = BESIDE[f.item.art]!
  const gap = b.gap(f.item.w / 2 / ROOM_RATIO)
  const at = (dir: number) => {
    const raw = f.x + dir * gap
    const s = nearSpot(raw, f.y + b.dy)
    return { s, squeezed: Math.abs(s.x - raw) > 0.01 }
  }
  const main = at(b.side)
  const other = at(-b.side)
  const outside = (v: number): number => (view ? Math.max(0, view[0] - v, v - view[1]) : 0)
  if (other.squeezed) return main.s
  if (main.squeezed || outside(other.s.x) < outside(main.s.x)) return other.s
  return main.s
}

/** 寵物在這件家具玩的時候站哪裡（腳底，房間 %）；view 是目前看得到的範圍（房間 %） */
export function restSpot(
  f: FurnitureSpot,
  view?: readonly [number, number],
): { x: number; y: number } {
  if (BESIDE[f.item.art]) return besideSpot(f, view)
  const hw = f.item.w / 2 / ROOM_RATIO
  const { h } = f.item
  switch (f.item.art) {
    case 'bed':
      return nearSpot(f.x - hw * 0.15, f.y - h * 0.3) // 躺在床墊上，頭靠左邊的枕頭
    case 'sofa':
      return nearSpot(f.x, f.y - h * 0.25) // 坐在坐墊上
    case 'rug':
      return nearSpot(f.x, f.y + h * 0.2)
    case 'chair':
      return nearSpot(f.x, f.y - h * 0.2) // 坐在椅墊上
    case 'bathtub':
      return nearSpot(f.x, f.y - h * 0.11) // 泡在浴缸裡（下半身由 PetRoomScene 藏起來）
    case 'toilet':
      return nearSpot(f.x, f.y - h * 0.2)
    case 'shower':
      return nearSpot(f.x, f.y - h * 0.05) // 站在底盤上，水龍頭下面
    case 'bunk':
      return nearSpot(f.x - hw * 0.15, f.y - h * 0.22) // 睡下鋪
    case 'slide':
      return nearSpot(f.x - hw * 0.13, f.y - h * 0.47) // 滑道最上面，往右滑下來
    case 'swing':
      return nearSpot(f.x, f.y - h * 0.22) // 坐在座板上
    case 'trampoline':
      return nearSpot(f.x, f.y - h * 0.5)
    case 'horse':
      return nearSpot(f.x - hw * 0.6, f.y - h * 0.4) // 騎在坐墊上
    default:
      return petSpot(f.x, f.y + 2) // 牆上的東西：站在下面
  }
}
