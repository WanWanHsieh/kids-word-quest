import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { getBooks } from '@/data/books'
import { picKey } from '@/games/listen-pick/rounds'
import { useProgressStore } from '@/stores/progress'
import { dealCards, PAIR_COUNT, PAIR_STARS, pairWords } from './pairs'
import { migrate, type UnitRecord } from './progressStorage'
import { dayKey, learnedWords } from './review'
import { createSeededRng } from './random'

const REC: UnitRecord = { stars: 3, mistakes: [], plays: 1 }

describe('出牌', () => {
  it('每一關都湊得滿，圖和英文不重複，先用這關的字，補的都學過', () => {
    for (const book of getBooks()) {
      const all = Object.fromEntries(book.units.map((u) => [u.id, REC]))
      const learned = learnedWords(book, all).map((w) => w.id)
      for (const u of book.units) {
        const words = pairWords(book, u, all, createSeededRng(3))
        expect(words).toHaveLength(PAIR_COUNT)
        expect(new Set(words.map(picKey)).size).toBe(PAIR_COUNT)
        expect(new Set(words.map((w) => w.en.toLowerCase())).size).toBe(PAIR_COUNT)
        expect(words.every((w) => learned.includes(w.id))).toBe(true)
        const own = new Set(u.words.map(picKey)).size
        const mine = words.filter((w) => u.words.some((x) => x.id === w.id))
        expect(mine.length).toBeGreaterThanOrEqual(Math.min(PAIR_COUNT, own) - 1)
      }
    }
  })
  it('只過第一關時，用那一關有的字；沒過的關不會拿來補', () => {
    for (const book of getBooks()) {
      const u = book.units[0]!
      const words = pairWords(book, u, { [u.id]: REC })
      expect(words.length).toBeGreaterThanOrEqual(3)
      expect(words.every((w) => u.words.some((x) => x.id === w.id))).toBe(true)
    }
  })
  it('每個字一張圖、一張英文', () => {
    const words = getBooks()[0]!.units[0]!.words.slice(0, 4)
    const cards = dealCards(words)
    expect(new Set(cards.map((c) => c.key)).size).toBe(8)
    expect(cards.filter((c) => c.side === 'pic')).toHaveLength(4)
  })
})

describe('完成', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })
  it('過關才算；第一次給星星，重玩這關或重玩翻牌都不再給', () => {
    const p = useProgressStore()
    const book = getBooks()[0]!
    const id = book.units[0]!.id
    expect(p.completePairs(book.id, id)).toBe(0)
    expect(p.data.days).toEqual([])
    p.completeUnit(book.id, id, [])
    p.data.days = []
    expect(p.completePairs(book.id, id)).toBe(PAIR_STARS)
    expect(p.data.days).toEqual([dayKey()])
    expect(p.data.misses).toEqual({})
    p.completeUnit(book.id, id, [])
    expect(p.completePairs(book.id, id)).toBe(0)
    expect(migrate(JSON.parse(JSON.stringify(p.data))).books[book.id]![id]!.paired).toBe(true)
  })
})
