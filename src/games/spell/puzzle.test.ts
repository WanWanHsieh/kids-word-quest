import { describe, expect, it } from 'vitest'
import { createSeededRng } from '@/lib/random'
import tep02 from '@/data/books/tep02'
import { buildPuzzle, nextSlot } from './puzzle'

describe('拼字題目', () => {
  it('字母塊就是單字的字母，不多不少', () => {
    const p = buildPuzzle('grandfather', createSeededRng(3))
    expect(p.tiles.map((t) => t.char).sort()).toEqual([...'grandfather'].sort())
  })

  it('空格和連字號先填好，不出字母塊', () => {
    const p = buildPuzzle('yo-yo', createSeededRng(1))
    expect(p.slots.filter((s) => s.fixed).map((s) => s.char)).toEqual(['-'])
    expect(p.tiles).toHaveLength(4)
    expect(buildPuzzle('pencil case').tiles).toHaveLength(10)
  })

  it('大寫照書上的樣子', () => {
    expect(buildPuzzle('Monday').tiles.map((t) => t.char)).toContain('M')
  })

  it('打亂後不會剛好是正確答案', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const p = buildPuzzle('ab', createSeededRng(seed))
      expect(p.tiles.map((t) => t.char).join('')).toBe('ba')
    }
  })

  it('下一格會跳過先填好的格子', () => {
    const { slots } = buildPuzzle('yo-yo')
    expect([0, 1, 2, 3, 4].map((n) => nextSlot(slots, n))).toEqual([0, 1, 3, 4, -1])
  })

  it('課本每個字都拼得出來', () => {
    for (const unit of tep02.units) {
      for (const w of unit.words) expect(buildPuzzle(w.en).tiles.length).toBeGreaterThan(0)
    }
  })
})
