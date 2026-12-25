import { describe, expect, it } from 'vitest'
import type { Book } from '@/types/content'
import { validateBook } from '@/lib/validateBook'
import { buildBooks, getBooks } from '.'
import tep02 from './tep02'
import tep03 from './tep03'
import tep04 from './tep04'

const tinyBook = (id: string): Book => ({
  id,
  title: id,
  cover: '📘',
  units: [
    {
      id: 'u1',
      label: '1',
      words: [
        {
          id: 'cat',
          en: 'cat',
          kk: 'kæt',
          zh: '貓',
          zy: 'ㄇㄠ',
          ex: "It's a cat.",
          pic: { kind: 'emoji', char: '🐱' },
        },
      ],
    },
  ],
})

describe('書的資料', () => {
  it('所有登記的書都通過檢查', () => {
    for (const book of getBooks()) expect(validateBook(book)).toEqual([])
  })

  it.each([tep02, tep03, tep04])('$title 有 20 關、每關 5 個字，沒有 Day 11', (book) => {
    expect(book.units).toHaveLength(20)
    expect(book.units.every((u) => u.words.length === 5)).toBe(true)
    expect(book.units.map((u) => u.label)).not.toContain('11')
  })

  it('注音組數和漢字數不符時會被抓出來', () => {
    const bad = tinyBook('bad')
    const word = bad.units[0]!.words[0]!
    const broken: Book = {
      ...bad,
      units: [{ ...bad.units[0]!, words: [{ ...word, zh: '小貓' }] }],
    }
    expect(validateBook(broken).join()).toContain('注音組數')
  })
})

describe('圖片檢查', () => {
  it('同一關兩個字用同一張圖、或數字圖不合理，會被抓出來', () => {
    const b = tinyBook('pics')
    const cat = b.units[0]!.words[0]!
    const bad: Book = {
      ...b,
      units: [
        {
          ...b.units[0]!,
          words: [cat, { ...cat, id: 'cat2' }, { ...cat, id: 'n', pic: { kind: 'count', n: 2.5 } }],
        },
      ],
    }
    const errs = validateBook(bad).join()
    expect(errs).toContain('同一張圖')
    expect(errs).toContain('數字圖')
  })
})

describe('書的登記（擴充）', () => {
  it('多登記一本書，書架就多一本', () => {
    const books = buildBooks([tep02, tinyBook('extra')])
    expect(books.map((b) => b.id)).toEqual(['tep02', 'extra'])
  })

  it('id 重複或資料有誤的書不上架，其他書照常', () => {
    const books = buildBooks([tep02, tinyBook('tep02'), { ...tinyBook('empty'), units: [] }])
    expect(books.map((b) => b.id)).toEqual(['tep02'])
  })
})
