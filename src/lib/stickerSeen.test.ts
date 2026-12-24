import { beforeEach, describe, expect, it } from 'vitest'
import { getBooks } from '@/data/books'
import { hasNewStickers, markSeen, SEEN_KEY, stickerScore } from './stickerSeen'
import { stickerPages } from './stickers'

const book = getBooks()[0]!
const first = book.units[0]!
const n = first.words.length
const pass = { [first.id]: { stars: 3, mistakes: [], plays: 1 } }

describe('貼紙簿紅點', () => {
  beforeEach(() => localStorage.clear())

  it('過關拿到貼紙、貼紙變閃亮，都算有新的', () => {
    expect(stickerScore(stickerPages(book))).toBe(0)
    expect(stickerScore(stickerPages(book, pass))).toBe(n)
    expect(stickerScore(stickerPages(book, pass, {}, [first.words[0]!.id]))).toBe(n + 1)
  })

  it('一張都沒有不亮；有新的才亮，看過就不亮，再拿到又亮', () => {
    expect(hasNewStickers('a', 0)).toBe(false)
    expect(hasNewStickers('a', 5)).toBe(true)
    markSeen('a', 5)
    expect(hasNewStickers('a', 5)).toBe(false)
    expect(hasNewStickers('a', 6)).toBe(true)
    // 每本書分開記
    expect(hasNewStickers('b', 5)).toBe(true)
    markSeen('b', 5)
    expect(hasNewStickers('a', 5)).toBe(false)
  })

  it('還原舊備份後貼紙變少：不亮，之後拿到新的會亮', () => {
    markSeen('a', 20)
    expect(hasNewStickers('a', 5)).toBe(false)
    expect(hasNewStickers('a', 10)).toBe(true)
  })

  it('紀錄壞掉或儲存空間被擋，不會出錯', () => {
    for (const bad of ['oops', '[1]', 'null', '{"a":"x"}']) {
      localStorage.setItem(SEEN_KEY, bad)
      expect(hasNewStickers('a', 1)).toBe(true)
    }
    markSeen('a', 1)
    expect(hasNewStickers('a', 1)).toBe(false)
    const blocked = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    } as unknown as Storage
    expect(() => markSeen('a', 1, blocked)).not.toThrow()
    expect(hasNewStickers('a', 1, blocked)).toBe(true)
  })
})
