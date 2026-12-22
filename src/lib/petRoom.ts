import type { PetState, ProgressData } from './progressStorage'
import type { ShopItem } from '@/types/pet'
import { getItem } from '@/data/petRoom'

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
      return pet.furniture.includes(item.id)
  }
}

/** 穿上／脫下、擺出來／收起來（切換）；沒買過的不能用。回傳切換後是不是在用 */
export function equip(data: ProgressData, item: ShopItem): boolean {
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
        ? [...pet.furniture, item.id]
        : pet.furniture.filter((id) => id !== item.id)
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
export function previewLook(pet: PetState, item: ShopItem | undefined): PetState {
  if (!item || isEquipped(pet, item)) return pet
  const look = { ...pet, furniture: [...pet.furniture] }
  if (item.category === 'hat') look.hat = item.id
  else if (item.category === 'outfit') look.outfits = wearOutfit(pet.outfits, item, true)
  else if (item.category === 'background') look.background = item.id
  else look.furniture.push(item.id)
  return look
}
