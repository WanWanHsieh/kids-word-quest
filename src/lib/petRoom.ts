import type { PetState, PlacedFurniture, ProgressData } from './progressStorage'
import type { FurnitureItem, ShopItem } from '@/types/pet'
import { FLOOR_TOP, getItem, ROOM_RATIO } from '@/data/petRoom'

/** 過關拿幾顆星：第一次 3 顆，重玩已經過關的單元 1 顆 */
export function clearReward(prevStars: number | undefined): number {
  return (prevStars ?? 0) > 0 ? 1 : 3
}

/** 拿到星星：可用和總共拿過的都加 */
export function addStars(data: ProgressData, n: number): void {
  data.wallet += n
  data.earned += n
}

/** 還差幾顆星才買得起（買得起是 0） */
export function shortBy(data: ProgressData, item: ShopItem): number {
  return Math.max(0, item.price - data.wallet)
}

export type BuyResult = 'bought' | 'owned' | 'short'

/** 買東西：只扣可用星星，總共拿過的不變 */
export function buyItem(data: ProgressData, item: ShopItem): BuyResult {
  if (data.owned.includes(item.id)) return 'owned'
  if (shortBy(data, item) > 0) return 'short'
  data.wallet -= item.price
  data.owned.push(item.id)
  return 'bought'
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

/**
 * 把家具的位置限制在能放的地方：牆上的只能在牆上、地上的只能在地板上，
 * 左右不超出房間。x、y 是物品底部中央（見 FurnitureItem）
 */
export function clampSpot(item: FurnitureItem, x: number, y: number): { x: number; y: number } {
  const half = item.w / 2 / ROOM_RATIO
  const [lo, hi] =
    item.place === 'wall'
      ? [item.h + 4, FLOOR_TOP - 2]
      : item.place === 'rug'
        ? [FLOOR_TOP + item.h / 2 + 4, 99]
        : [FLOOR_TOP + 6, 98]
  // 存到小數第一位就夠了
  const clamp = (v: number, a: number, b: number): number =>
    Math.round(Math.min(b, Math.max(a, v)) * 10) / 10
  return { x: clamp(x, half, 100 - half), y: clamp(y, lo, hi) }
}

/** 家具第一次擺出來的位置；at 有給 x 時放在那附近（例如畫面正中間） */
function placeNew(item: FurnitureItem, at?: { x: number }): PlacedFurniture {
  return { id: item.id, ...clampSpot(item, at?.x ?? item.x, item.y) }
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
export function equip(data: ProgressData, item: ShopItem, at?: { x: number }): boolean {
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
export function previewLook(
  pet: PetState,
  item: ShopItem | undefined,
  at?: { x: number },
): PetState {
  if (!item || isEquipped(pet, item)) return pet
  const look = { ...pet, furniture: [...pet.furniture] }
  if (item.category === 'hat') look.hat = item.id
  else if (item.category === 'outfit') look.outfits = wearOutfit(pet.outfits, item, true)
  else if (item.category === 'background') look.background = item.id
  else look.furniture.push(placeNew(item, at))
  return look
}
