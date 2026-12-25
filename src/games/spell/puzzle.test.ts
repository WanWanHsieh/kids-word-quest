import { describe, expect, it } from 'vitest'
import { createSeededRng } from '@/lib/random'
import { getBooks } from '@/data/books'
import { buildPuzzle, nextSlot, wordLines } from './puzzle'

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
    for (const unit of getBooks().flatMap((b) => b.units)) {
      for (const w of unit.words) expect(buildPuzzle(w.en).tiles.length).toBeGreaterThan(0)
    }
  })

  it('不管畫面多窄，分行都不會漏字母或弄亂順序', () => {
    for (const w of getBooks().flatMap((b) => b.units.flatMap((u) => u.words))) {
      const { slots } = buildPuzzle(w.en)
      const letters = slots.flatMap((s, i) => (s.char === ' ' ? [] : [i]))
      for (const fit of [6, 9, 14]) {
        const shown = wordLines(slots, fit).flat()
        expect(shown.filter((i) => slots[i]?.char !== ' ')).toEqual(letters)
      }
    }
  })

  it('分行：兩個字各一行；三個字以上把短的字併在一行', () => {
    const lines = (text: string) =>
      wordLines(buildPuzzle(text).slots).map((g) => g.map((i) => text[i]).join(''))
    expect(lines('police officers')).toEqual(['police', 'officers'])
    expect(lines('in the afternoon')).toEqual(['in the', 'afternoon'])
    expect(lines('play with friends')).toEqual(['play with', 'friends'])
    expect(lines('a lot of')).toEqual(['a lot of'])
    expect(lines("I don't care.")).toEqual(["I don't", 'care.'])
  })
})
