import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { getBooks } from '@/data/books'
import { getItem } from '@/data/petRoom'
import { picKey } from '@/games/listen-pick/rounds'
import { useProgressStore } from '@/stores/progress'
import { useParentStore } from '@/stores/parent'
import { migrate, type UnitRecord } from './progressStorage'
import { createSeededRng } from './random'
import {
  bookDollId,
  BOSS_HP,
  BOSS_STARS,
  bossAsk,
  bossCount,
  bossReady,
  bossUnits,
  bossWords,
} from './boss'

const book = getBooks()[0]!
const cleared = (n: number): Record<string, UnitRecord> =>
  Object.fromEntries(
    book.units.slice(0, n).map((u) => [u.id, { stars: 3, mistakes: [], plays: 1 }]),
  )

describe('魔王關規則', () => {
  it('每 5 關一隻；5 關都過才出現', () => {
    expect(bossCount(book)).toBe(4)
    expect(bossReady(book, cleared(4), 0)).toBe(false)
    expect(bossReady(book, cleared(5), 0)).toBe(true)
    expect(bossReady(book, cleared(5), 1)).toBe(false)
    expect([-1, 4, 0.5, NaN].map((n) => bossReady(book, cleared(20), n))).toEqual(
      Array(4).fill(false),
    )
  })

  it('每本書都有娃娃，而且每本不一樣', () => {
    const ids = getBooks().map(bookDollId)
    expect(ids.filter((id) => !getItem(id)?.giftOnly)).toEqual([])
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('答錯過的字先考，不重複，每關都考到', () => {
    const units = bossUnits(book, 0)
    const rec = cleared(5)
    const wrong = units[2]!.words.slice(0, 2).map((w) => w.id)
    rec[units[2]!.id]!.mistakes = wrong
    const words = bossWords(units, rec, createSeededRng(3))
    expect(words).toHaveLength(BOSS_HP)
    expect(new Set(words.map((w) => w.en)).size).toBe(BOSS_HP)
    expect(words.map((w) => w.id)).toEqual(expect.arrayContaining(wrong))
    expect(units.every((u) => u.words.some((w) => words.includes(w)))).toBe(true)
  })

  it('每一本、每一隻、每個字：3 個選項，圖和英文都不重複', () => {
    const bad: string[] = []
    for (const b of getBooks()) {
      for (let n = 0; n < bossCount(b); n++) {
        const units = bossUnits(b, n)
        if (bossWords(units, {}, createSeededRng(n)).length !== BOSS_HP) bad.push(`${b.id} ${n}`)
        for (const w of units.flatMap((u) => u.words)) {
          const { options } = bossAsk(w, units, 'read', createSeededRng(n))
          const ok =
            options.includes(w) &&
            options.length === 3 &&
            new Set(options.map(picKey)).size === 3 &&
            new Set(options.map((o) => o.en.toLowerCase())).size === 3
          if (!ok) bad.push(`${b.id} ${w.id}`)
        }
      }
    }
    expect(bad).toEqual([])
  })
})

describe('打贏魔王', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })
  const store = () => {
    const p = useProgressStore()
    p.data.books[book.id] = cleared(20)
    return p
  }

  it('第一次 5 顆，重打不給；答錯的字進複習；算今日任務，不算新關卡', () => {
    const p = store()
    const w = book.units[1]!.words[0]!.id
    expect(p.beatBoss(book.id, 0, [w])).toEqual({ stars: BOSS_STARS, doll: null })
    expect(p.beatBoss(book.id, 0, [])).toEqual({ stars: 0, doll: null })
    expect(p.data.wallet).toBe(BOSS_STARS)
    expect(p.recordsOf(book.id)[book.units[1]!.id]!.mistakes).toEqual([w])
    expect(p.today().done).toContain('play')
    expect(useParentStore().data.cleared).toBe(0)
  })

  it('還沒過完 5 關不算', () => {
    const p = useProgressStore()
    expect(p.beatBoss(book.id, 0, [])).toEqual({ stars: 0, doll: null })
    expect(p.data.wallet).toBe(0)
  })

  it('整本打贏送娃娃，只送一次', () => {
    const p = store()
    const got = [2, 0, 3, 1, 1].map((n) => p.beatBoss(book.id, n, []).doll?.id ?? null)
    expect(got).toEqual([null, null, null, bookDollId(book), null])
    expect(p.data.owned.filter((id) => id === bookDollId(book))).toHaveLength(1)
  })

  it('存檔：舊的沒有魔王，壞掉的丟掉', () => {
    expect(migrate({ version: 12 }).bosses).toEqual({})
    expect(migrate({ version: 13, bosses: { a: [0, 0, 2, -1, 'x'], b: 3 } }).bosses).toEqual({
      a: [0, 2],
    })
  })
})
