import type { ProgressData } from './progressStorage'
import { equip, isEquipped, type Spot } from './petRoom'
import { GIFTS, type Gift } from '@/data/gifts'
import { getItem } from '@/data/petRoom'

/** 現在可以拆的禮物（日期到了、還沒領過）；一次給一份。還沒孵蛋時先不給 */
export function pendingGift(
  data: ProgressData,
  today: string,
  gifts: readonly Gift[] = GIFTS,
): Gift | undefined {
  if (!data.pet) return undefined
  return gifts.find((g) => g.from <= today && !data.gifts.includes(g.id) && !!getItem(g.itemId))
}

/** 收下禮物：不用星星，直接擁有並擺出來（或穿上）。領過的回傳 false */
export function claimGift(data: ProgressData, gift: Gift, at?: Spot): boolean {
  const item = getItem(gift.itemId)
  if (!data.pet || !item || data.gifts.includes(gift.id)) return false
  data.gifts.push(gift.id)
  if (!data.owned.includes(item.id)) data.owned.push(item.id)
  // equip 是切換：已經在用的不要再按一次，不然會被收起來
  if (!isEquipped(data.pet, item)) equip(data, item, at)
  return true
}
