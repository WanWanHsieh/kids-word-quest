import { describe, expect, it } from 'vitest'
import { createSeededRng, sample, shuffle } from './random'

describe('shuffle', () => {
  it('回傳新陣列且不改動原陣列', () => {
    const src = [1, 2, 3, 4, 5]
    const out = shuffle(src, createSeededRng(1))
    expect(src).toEqual([1, 2, 3, 4, 5])
    expect(out).not.toBe(src)
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5])
  })

  it('相同種子結果相同，不同種子順序不同', () => {
    const src = [1, 2, 3, 4, 5, 6, 7, 8]
    expect(shuffle(src, createSeededRng(7))).toEqual(shuffle(src, createSeededRng(7)))
    const seen = new Set<string>()
    for (let seed = 1; seed <= 10; seed++) seen.add(shuffle(src, createSeededRng(seed)).join())
    expect(seen.size).toBeGreaterThan(1)
  })

  it('可注入 rng：rng 恆為 0 時結果可預期', () => {
    expect(shuffle([1, 2, 3], () => 0)).toEqual([2, 3, 1])
  })

  it('空陣列與單一元素', () => {
    expect(shuffle([])).toEqual([])
    expect(shuffle([9])).toEqual([9])
  })
})

describe('sample', () => {
  it('抽出 n 個且不重複', () => {
    const out = sample([1, 2, 3, 4, 5, 6], 4, createSeededRng(3))
    expect(out).toHaveLength(4)
    expect(new Set(out).size).toBe(4)
  })

  it('n 超過長度時回傳全部；n ≤ 0 回傳空陣列', () => {
    expect(sample([1, 2, 3], 10)).toHaveLength(3)
    expect(sample([1, 2, 3], 0)).toEqual([])
    expect(sample([1, 2, 3], -1)).toEqual([])
  })

  it('不同種子抽出的內容不全相同', () => {
    const src = [1, 2, 3, 4, 5, 6, 7, 8]
    const seen = new Set<string>()
    for (let seed = 1; seed <= 10; seed++) seen.add(sample(src, 4, createSeededRng(seed)).join())
    expect(seen.size).toBeGreaterThan(1)
  })
})

describe('createSeededRng', () => {
  it('輸出在 [0, 1) 之間且可重現', () => {
    const a = createSeededRng(42)
    const b = createSeededRng(42)
    for (let i = 0; i < 100; i++) {
      const v = a()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
      expect(b()).toBe(v)
    }
  })
})
