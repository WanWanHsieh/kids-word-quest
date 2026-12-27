import { describe, expect, it } from 'vitest'
import { FISHES, PLOTS, POND, SEEDS, WATER_DAYS } from '@/data/garden'
import { buyFish, gardenSpots, plantSeed, waterPlot } from './garden'
import { hatchPet } from './petRoom'
import { emptyProgress, migrate, type ProgressData } from './progressStorage'
import { clampFoot, settle, sizeOf, toX, toZ, type Foot } from './room3d'

function fresh(wallet = 30): ProgressData {
  const d = emptyProgress()
  d.wallet = d.earned = wallet
  hatchPet(d, 'cat', '咪咪')
  return d
}
const looks = (d: ProgressData, today: string | null = '2027-01-01') =>
  gardenSpots(d.pet?.garden, today).map((s) => s.item.look ?? '')

describe('花圃', () => {
  it('買種子種下去：扣可用星星，總共拿過的不變；不夠就不能種', () => {
    const d = fresh(4)
    expect(plantSeed(d, 0, 'sunflower')).toBe('bought')
    expect([d.wallet, d.earned]).toEqual([0, 4])
    expect(plantSeed(d, 1, 'tulip')).toBe('short')
    expect(d.pet?.garden?.plots[1]).toBeNull()
  })

  it('一天只能澆一次，澆三天長好，長好就不用再澆', () => {
    const d = fresh()
    plantSeed(d, 2, 'rose')
    expect(looks(d)[2]).toBe('rose 0 dry')
    expect(waterPlot(d, 2, '2027-01-01')?.water).toBe(1)
    expect(waterPlot(d, 2, '2027-01-01')).toBeNull()
    expect(looks(d)[2]).toBe('rose 1')
    // 中間忘記幾天也不會枯
    expect(looks(d, '2027-01-09')[2]).toBe('rose 1 dry')
    waterPlot(d, 2, '2027-01-09')
    expect(waterPlot(d, 2, '2027-01-10')?.water).toBe(WATER_DAYS)
    expect(waterPlot(d, 2, '2027-01-11')).toBeNull()
    expect(looks(d, '2027-01-11')[2]).toBe('rose 3')
  })

  it('平板日期被調到以後又調回來，還是可以澆', () => {
    const d = fresh()
    plantSeed(d, 0, 'tulip')
    waterPlot(d, 0, '2030-01-01')
    expect(waterPlot(d, 0, '2027-01-02')?.water).toBe(2)
  })

  it('還在長的不能換掉，也不扣星星；長好的可以改種', () => {
    const d = fresh()
    plantSeed(d, 0, 'tulip')
    expect(plantSeed(d, 0, 'rose')).toBe('owned')
    expect(d.wallet).toBe(27)
    for (const day of ['01', '02', '03']) waterPlot(d, 0, `2027-01-${day}`)
    expect(plantSeed(d, 0, 'rose')).toBe('bought')
    expect(d.pet?.garden?.plots[0]).toEqual({ seed: 'rose', water: 0, last: '' })
  })

  it('沒有這格、沒有這種種子：不扣星星', () => {
    const d = fresh()
    expect(plantSeed(d, 6, 'rose')).toBe('owned')
    expect(plantSeed(d, 0, 'cactus')).toBe('owned')
    expect(waterPlot(d, 0, '2027-01-01')).toBeNull()
    expect(d.wallet).toBe(30)
  })
})

describe('魚池', () => {
  it('每種魚買一次；星星不夠買不到', () => {
    const d = fresh(12)
    expect(buyFish(d, 'goldfish')).toBe('bought')
    expect(buyFish(d, 'goldfish')).toBe('owned')
    expect(buyFish(d, 'koi')).toBe('short')
    expect(d.wallet).toBe(7)
    expect(looks(d)[PLOTS.length]).toBe('goldfish')
  })
})

describe('存檔', () => {
  it('存起來再讀回來都一樣', () => {
    const d = fresh()
    plantSeed(d, 5, 'pumpkin')
    waterPlot(d, 5, '2027-01-01')
    buyFish(d, 'koi')
    expect(migrate(JSON.parse(JSON.stringify(d)))).toEqual(d)
  })

  it('以前的進度沒有花園：其他都保留，花園是空的', () => {
    const old = { ...fresh(9), version: 10, owned: ['furn-bear'] }
    const d = migrate(old)
    expect(d.pet?.garden).toBeUndefined()
    expect([d.wallet, d.owned]).toEqual([9, ['furn-bear']])
    expect(gardenSpots(undefined, '2027-01-01')).toHaveLength(PLOTS.length + 1)
  })

  it('壞掉的內容丟掉，好的留著', () => {
    const d = fresh()
    const garden = {
      plots: [{ seed: 'rose', water: 99, last: 'x' }, { seed: 'nope' }, 7],
      fish: ['koi', 'koi', 'shark'],
    }
    expect(migrate({ ...d, pet: { ...d.pet, garden } }).pet?.garden).toEqual({
      plots: [{ seed: 'rose', water: 3, last: '' }, null, null, null, null, null],
      fish: ['koi'],
    })
  })
})

describe('清單和位置', () => {
  it('每樣都有注音，價錢 3～15 顆，id 可以放進參觀連結', () => {
    for (const it of [...SEEDS, ...FISHES]) {
      expect(it.zy.split(' ')).toHaveLength(it.name.length)
      expect(it.price).toBeGreaterThanOrEqual(3)
      expect(it.price).toBeLessThanOrEqual(15)
      expect(it.id).toMatch(/^[a-z0-9-]+$/)
    }
  })

  it('固定的東西互相不碰到，家具會讓開它們', () => {
    const fixed: Foot[] = [...PLOTS, POND].map((p) => ({ ...sizeOf(p), x: toX(p.x), z: toZ(p.y) }))
    const hit = (a: Foot, b: Foot) =>
      Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 0.05 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - 0.05
    fixed.forEach((a, i) => {
      expect(clampFoot(a)).toEqual(a)
      expect(fixed.some((b, j) => i !== j && hit(a, b))).toBe(false)
    })
    const [sofa] = settle([{ x: toX(POND.x), z: 0.5, w: 2, d: 1 }], fixed)
    expect(fixed.some((b) => hit(sofa!, b))).toBe(false)
  })
})
