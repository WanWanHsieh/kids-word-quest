import { describe, expect, it } from 'vitest'
import { GIFTS, type Gift } from '@/data/gifts'
import { getItem, SHOP } from '@/data/petRoom'
import { claimGift, pendingGift } from './gifts'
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

  it('只送不賣的東西，都真的有一份禮物會送', () => {
    for (const i of SHOP.filter((s) => s.giftOnly))
      expect(GIFTS.some((g) => g.itemId === i.id)).toBe(true)
  })
})
