import type { Parcel, ProgressData } from './progressStorage'
import { equip, isEquipped, type Spot } from './petRoom'
import { GIFT_NOTES, GIFT_SENDERS, GIFTS, type Gift } from '@/data/gifts'
import { getItem, GIFT_ITEM_ID } from '@/data/petRoom'
import type { ShopItem } from '@/types/pet'

/** 這樣東西能不能送：ok 可以；owned 已經有了；sent 送了還沒拆；no 不能送 */
export type SendState = 'ok' | 'owned' | 'sent' | 'no'

export function sendState(data: ProgressData, item: ShopItem): SendState {
  if (item.giftOnly) return 'no'
  if (data.owned.includes(item.id)) return 'owned'
  if (data.parcels.some((p) => p.itemId === item.id)) return 'sent'
  // 孵蛋時本來就會送的那件，先不要重複送
  if (!data.pet && item.id === GIFT_ITEM_ID) return 'no'
  return 'ok'
}

/** 家長送禮物：不花星星，孩子在小屋拆開後才擁有 */
export function sendParcel(data: ProgressData, parcel: Parcel): boolean {
  const item = getItem(parcel.itemId)
  if (!item || sendState(data, item) !== 'ok') return false
  data.parcels.push({ ...parcel })
  return true
}

/** 收回還沒拆的 */
export function takeBackParcel(data: ProgressData, itemId: string): void {
  data.parcels = data.parcels.filter((p) => p.itemId !== itemId)
}

const PARCEL = 'parcel:'

/** 家長送的禮物變成一張卡片，跟節日禮物用同一個畫面拆 */
export function parcelGift(p: Parcel): Gift | undefined {
  const item = getItem(p.itemId)
  if (!item) return undefined
  const note = GIFT_NOTES.find((n) => n.id === p.note) ?? GIFT_NOTES[0]!
  const from = GIFT_SENDERS.find((s) => s.id === p.from)
  return {
    id: PARCEL + p.itemId,
    from: '',
    itemId: p.itemId,
    title: { text: note.text, zy: note.zy },
    message: { text: `送你${item.name}`, zy: `ㄙㄨㄥˋ ㄋㄧˇ ${item.zy}` },
    ...(from && { sign: { text: `${from.text}送的`, zy: `${from.zy} ㄙㄨㄥˋ ˙ㄉㄜ` } }),
  }
}

/** 現在可以拆的禮物：先給日期到了的，再給家長送的；一次給一份。還沒孵蛋時先不給 */
export function pendingGift(
  data: ProgressData,
  today: string,
  gifts: readonly Gift[] = GIFTS,
): Gift | undefined {
  if (!data.pet) return undefined
  return (
    gifts.find((g) => g.from <= today && !data.gifts.includes(g.id) && !!getItem(g.itemId)) ??
    data.parcels.map(parcelGift).find((g) => !!g)
  )
}

/** 收下禮物：不用星星，直接擁有並擺出來（或穿上）。領過的回傳 false */
export function claimGift(data: ProgressData, gift: Gift, at?: Spot): boolean {
  const item = getItem(gift.itemId)
  if (!data.pet || !item) return false
  if (gift.id.startsWith(PARCEL)) {
    if (!data.parcels.some((p) => p.itemId === item.id)) return false
    takeBackParcel(data, item.id)
  } else {
    if (data.gifts.includes(gift.id)) return false
    data.gifts.push(gift.id)
  }
  if (!data.owned.includes(item.id)) data.owned.push(item.id)
  // equip 是切換：已經在用的不要再按一次，不然會被收起來
  if (!isEquipped(data.pet, item)) equip(data, item, at)
  return true
}
