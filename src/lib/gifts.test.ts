import { describe, expect, it } from 'vitest'
import { GIFT_NOTES, GIFT_SENDERS, GIFTS, type Gift } from '@/data/gifts'
import { getBooks } from '@/data/books'
import { getItem, SHOP } from '@/data/petRoom'
import { bookDollId } from './boss'
import { claimGift, parcelGift, pendingGift, sendParcel, sendState, takeBackParcel } from './gifts'
import { hatchPet } from './petRoom'
import { emptyProgress, migrate, type ProgressData } from './progressStorage'
import { countHan } from './zhuyin'

const TREE: Gift = {
  id: 'g1',
  from: '2026-12-25',
  itemId: 'furn-xmas-tree',
  title: { text: '', zy: '' },
  message: { text: '', zy: '' },
}
const HAT: Gift = { ...TREE, id: 'g2', from: '2027-01-01', itemId: 'hat-crown' }

function withPet(): ProgressData {
  const d = emptyProgress()
  hatchPet(d, 'cat', '咪咪')
  return d
}

describe('收禮物', () => {
  it('日期到了才有；晚幾天也領得到；還沒孵蛋時沒有', () => {
    const d = withPet()
    expect(pendingGift(d, '2026-12-24', [TREE])).toBeUndefined()
    expect(pendingGift(d, '2026-12-25', [TREE])).toBe(TREE)
    expect(pendingGift(d, '2027-03-01', [TREE])).toBe(TREE)
    expect(pendingGift(emptyProgress(), '2026-12-25', [TREE])).toBeUndefined()
  })

  it('收下：不花星星，擁有並擺在指定的地方；只能領一次', () => {
    const d = withPet()
    expect(claimGift(d, TREE, { x: 40 })).toBe(true)
    expect(d.wallet).toBe(0)
    expect(d.owned).toEqual(['furn-xmas-tree'])
    expect(d.pet?.furniture).toMatchObject([{ id: 'furn-xmas-tree', x: 40 }])
    expect(claimGift(d, TREE)).toBe(false)
    expect(d.pet?.furniture).toHaveLength(1)
    expect(pendingGift(d, '2026-12-26', [TREE])).toBeUndefined()
  })

  it('好幾份時一份一份拆；帽子直接戴上', () => {
    const d = withPet()
    const all = [TREE, HAT]
    claimGift(d, pendingGift(d, '2027-01-01', all)!)
    expect(pendingGift(d, '2027-01-01', all)).toBe(HAT)
    claimGift(d, HAT)
    expect(d.pet?.hat).toBe('hat-crown')
  })

  it('已經有而且在用的東西，收下後不會反而被收起來', () => {
    const d = withPet()
    d.owned.push('hat-crown')
    d.pet!.hat = 'hat-crown'
    expect(claimGift(d, HAT)).toBe(true)
    expect(d.pet?.hat).toBe('hat-crown')
    expect(d.owned).toEqual(['hat-crown'])
  })

  it('舊存檔沒有領過的紀錄當空的；領過的存檔讀回來還在', () => {
    expect(migrate({ version: 6, wallet: 5, earned: 9 })).toMatchObject({
      gifts: [],
      wallet: 5,
      earned: 9,
    })
    const d = withPet()
    claimGift(d, TREE)
    expect(migrate(JSON.parse(JSON.stringify(d)))).toEqual(d)
  })
})

describe('家長送禮物', () => {
  const crown = { itemId: 'hat-crown', note: 'birthday', from: 'mom' }

  it('不花星星；拆開才擁有並戴上，只能拆一次', () => {
    const d = withPet()
    d.wallet = 5
    expect(sendParcel(d, crown)).toBe(true)
    expect(d.owned).not.toContain('hat-crown')
    const g = pendingGift(d, '2026-12-26', [])!
    expect(g).toMatchObject({ title: { text: '生日快樂！' }, sign: { text: '媽媽送的' } })
    expect(claimGift(d, g)).toBe(true)
    expect(d).toMatchObject({ wallet: 5, owned: ['hat-crown'], parcels: [], gifts: [] })
    expect(d.pet?.hat).toBe('hat-crown')
    expect(claimGift(d, g)).toBe(false)
    expect(d.pet?.hat).toBe('hat-crown')
  })

  it('已經有的、送了還沒拆的、只送不賣的不能送；收回後可以再送', () => {
    const d = withPet()
    const item = getItem('hat-crown')!
    sendParcel(d, crown)
    expect(sendState(d, item)).toBe('sent')
    expect(sendParcel(d, crown)).toBe(false)
    takeBackParcel(d, 'hat-crown')
    expect(sendState(d, item)).toBe('ok')
    d.owned.push('hat-crown')
    expect(sendParcel(d, crown)).toBe(false)
    expect(sendParcel(d, { ...crown, itemId: 'furn-xmas-tree' })).toBe(false)
    expect(sendParcel(d, { ...crown, itemId: 'nope' })).toBe(false)
    expect(d.parcels).toEqual([])
  })

  it('節日禮物先拆，再照順序拆家長送的；還沒孵蛋時先留著', () => {
    const d = emptyProgress()
    expect(sendState(d, getItem('hat-ribbon')!)).toBe('no')
    sendParcel(d, crown)
    sendParcel(d, { itemId: 'hat-ribbon', note: 'great', from: null })
    expect(d.parcels).toHaveLength(1)
    expect(pendingGift(d, '2026-12-26', [TREE])).toBeUndefined()
    hatchPet(d, 'cat', '咪咪')
    expect(pendingGift(d, '2026-12-26', [TREE])).toBe(TREE)
    claimGift(d, TREE)
    expect(pendingGift(d, '2026-12-26', [TREE])?.itemId).toBe('hat-crown')
  })

  it('每樣商品配每種卡片，注音數量都對得上', () => {
    const notes = GIFT_NOTES.map((n) => n.id)
    const froms = [...GIFT_SENDERS.map((s) => s.id), null]
    for (const i of SHOP)
      for (const note of notes)
        for (const from of froms) {
          const g = parcelGift({ itemId: i.id, note, from })!
          for (const l of [g.title, g.message, ...(g.sign ? [g.sign] : [])])
            expect(l.zy.trim().split(/\s+/)).toHaveLength(countHan(l.text))
        }
  })

  it('存檔讀回來還在；舊存檔是空的；壞資料整理好', () => {
    const d = withPet()
    sendParcel(d, crown)
    expect(migrate(JSON.parse(JSON.stringify(d)))).toEqual(d)
    expect(migrate({ version: 9 }).parcels).toEqual([])
    const bad = [
      crown,
      crown,
      { itemId: 'nope' },
      null,
      { itemId: 'hat-ribbon', note: 1, from: 'x' },
    ]
    expect(migrate({ version: 10, parcels: bad }).parcels).toEqual([
      crown,
      { itemId: 'hat-ribbon', note: 'great', from: null },
    ])
  })
})

describe('禮物清單', () => {
  it('id 不重複、日期格式對、東西存在、注音數量對得上', () => {
    expect(new Set(GIFTS.map((g) => g.id)).size).toBe(GIFTS.length)
    for (const g of GIFTS) {
      expect(g.from).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(getItem(g.itemId)).toBeDefined()
      for (const l of [g.title, g.message, ...(g.sign ? [g.sign] : [])])
        expect(l.zy.trim().split(/\s+/)).toHaveLength(countHan(l.text))
    }
  })

  it('只送不賣的東西，都真的有禮物或魔王會送', () => {
    for (const i of SHOP.filter((s) => s.giftOnly))
      expect([...GIFTS.map((g) => g.itemId), ...getBooks().map(bookDollId)]).toContain(i.id)
  })
})
