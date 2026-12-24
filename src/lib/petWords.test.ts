import { describe, expect, it } from 'vitest'
import { getBooks } from '@/data/books'
import { petWords } from './petWords'
import { createSeededRng } from './random'

const TODAY = '2026-12-24'
const ids = (d: Parameters<typeof petWords>[1]) =>
  petWords(getBooks(), d, TODAY, createSeededRng(1)).map((w) => w.id)

describe('寵物說英文', () => {
  it('還沒過關時沒有字可以說', () => {
    expect(ids({ books: {}, schedule: {} })).toEqual([])
  })

  it('只說過關學過的字，每個字一次', () => {
    const out = ids({
      books: { tep02: { 'day-1': { stars: 3, mistakes: [], plays: 1 } } },
      schedule: {},
    })
    expect([...out].sort()).toEqual(['five', 'four', 'one', 'three', 'two'])
  })

  it('答錯過和今天該複習的先說', () => {
    const out = ids({
      books: { tep02: { 'day-1': { stars: 3, mistakes: ['three'], plays: 1 } } },
      schedule: { tep02: { five: { step: 1, due: TODAY }, one: { step: 1, due: '2027-01-01' } } },
    })
    expect(out.slice(0, 2).sort()).toEqual(['five', 'three'])
    expect(out).toHaveLength(5)
  })
})
