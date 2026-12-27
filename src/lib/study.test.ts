import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { getBooks } from '@/data/books'
import { useProgressStore } from '@/stores/progress'
import { emptyProgress, migrate } from './progressStorage'
import { addDays, dayKey } from './review'
import {
  bookProgress,
  HARD_MAX,
  hardWords,
  KEEP_DAYS,
  lastWeek,
  noteDay,
  noteMisses,
} from './study'

const book = getBooks()[0]!
const unit = book.units[0]!
const ids = unit.words.map((w) => w.id)
const T = '2027-01-03'

function played(mistakes: string[] = []) {
  const d = emptyProgress()
  d.books[book.id] = { [unit.id]: { stars: 3, mistakes, plays: 1 } }
  return d
}

describe('練習日', () => {
  it('同一天只記一次，只留最近的，未來的日期清掉', () => {
    const d = emptyProgress()
    for (let i = 40; i > 0; i--) noteDay(d, addDays(T, -i))
    d.days.push('2099-01-01')
    noteDay(d, T)
    noteDay(d, T)
    expect(d.days).toHaveLength(KEEP_DAYS)
    expect(d.days[KEEP_DAYS - 1]).toBe(T)
  })
  it('最近 7 天，最後一個是今天（星期日）', () => {
    const w = lastWeek([T, '2026-12-28', '2026-12-27'], T)
    expect(w.map((d) => d.weekday)).toEqual([1, 2, 3, 4, 5, 6, 0])
    expect(w.map((d) => d.practiced)).toEqual([true, false, false, false, false, false, true])
  })
})

describe('可以陪著練的字', () => {
  it('錯最多次的在前面；開始計次以前的錯字也列出來', () => {
    const d = played([ids[0]!, ids[1]!])
    noteMisses(d, book.id, [ids[2]!, ids[2]!])
    noteMisses(d, book.id, [ids[2]!, ids[1]!])
    expect(hardWords([book], d).map((w) => [w.word.id, w.times])).toEqual([
      [ids[2], 2],
      [ids[1], 1],
      [ids[0], 0],
    ])
  })
  it('複習連續答對 3 次就離開；又答錯會回來', () => {
    const d = played()
    noteMisses(d, book.id, [ids[0]!])
    d.schedule[book.id] = { [ids[0]!]: { step: 2, due: T } }
    expect(hardWords([book], d)).toHaveLength(1)
    d.schedule[book.id]![ids[0]!]!.step = 3
    expect(hardWords([book], d)).toEqual([])
    d.books[book.id]![unit.id]!.mistakes = [ids[0]!]
    expect(hardWords([book], d)).toHaveLength(1)
  })
  it('最多列 HARD_MAX 個；沒玩過是空的', () => {
    const d = emptyProgress()
    expect(hardWords(getBooks(), d)).toEqual([])
    d.books[book.id] = Object.fromEntries(
      book.units.map((u) => [u.id, { stars: 3, mistakes: u.words.map((w) => w.id), plays: 1 }]),
    )
    expect(hardWords(getBooks(), d)).toHaveLength(HARD_MAX)
  })
})

it('每本書的進度只列過過關的書，記住的字跟閃亮貼紙一樣', () => {
  const d = played()
  d.shiny[book.id] = [ids[0]!, 'not-a-word']
  expect(bookProgress(getBooks(), d)).toEqual([
    { book, cleared: 1, total: book.units.length, known: 1 },
  ])
})

describe('存檔', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })
  it('過關、拼字大挑戰、複習、魔王關、考考你都會記', () => {
    const p = useProgressStore()
    const w = ids[0]!
    p.completeUnit(book.id, unit.id, [w])
    expect(p.data.days).toEqual([dayKey()])
    p.completeChallenge(book.id, unit.id, [w])
    p.completeReview(book.id, [w], [w])
    for (const u of book.units.slice(1, 5)) p.completeUnit(book.id, u.id, [])
    p.beatBoss(book.id, 0, [w])
    expect(p.data.misses).toEqual({ [book.id]: { [w]: 4 } })
    p.data.days = []
    p.noteQuiz()
    expect(p.data.days).toEqual([dayKey()])
  })
  it('舊存檔用今日任務補一天；壞掉的丟掉', () => {
    const daily = { day: T, tasks: ['play'], done: ['play'], got: [], quiz: 0, stamps: 0 }
    expect(migrate({ version: 13, daily }).days).toEqual([T])
    expect(migrate({ version: 13, daily: { ...daily, done: [] } }).days).toEqual([])
    const bad = migrate(
      JSON.parse(
        '{"version":14,"days":["2027-01-03","x",3,"2027-01-01"],"misses":{"__proto__":{"a":1},"b":{"w":2,"v":-1,"u":"3"},"c":4}}',
      ),
    )
    expect(bad.days).toEqual(['2027-01-01', T])
    expect(bad.misses).toEqual({ b: { w: 2 } })
  })
})
