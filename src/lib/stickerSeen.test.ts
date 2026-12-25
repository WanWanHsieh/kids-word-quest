import { beforeEach, describe, expect, it } from 'vitest'
import { getBooks } from '@/data/books'
import { markSeen, newStickers, SEEN_KEY } from './stickerSeen'
import { stickerPages } from './stickers'

const book = getBooks()[0]!
const [first, second] = [book.units[0]!, book.units[1]!]
const ids = (u: typeof first) => u.words.map((w) => w.id)
const rec = { stars: 3, mistakes: [], plays: 1 }
const none = stickerPages(book)
const one = stickerPages(book, { [first.id]: rec })
const two = stickerPages(book, { [first.id]: rec, [second.id]: rec })
const shinyId = first.words[1]!.id
const oneShiny = stickerPages(book, { [first.id]: rec }, {}, [shinyId])

describe('新貼紙', () => {
  beforeEach(() => localStorage.clear())

  it('沒有貼紙就沒有新的；從沒打開過，拿到的都是新的', () => {
    expect(newStickers('a', none).size).toBe(0)
    expect([...newStickers('a', one)]).toEqual(ids(first))
  })

  it('看過就不算新；再過一關，只有那一關是新的', () => {
    markSeen('a', one)
    expect(newStickers('a', one).size).toBe(0)
    expect([...newStickers('a', two)]).toEqual(ids(second))
  })

  it('看過的貼紙變閃亮，只有那一張是新的', () => {
    markSeen('a', one)
    expect([...newStickers('a', oneShiny)]).toEqual([shinyId])
    markSeen('a', oneShiny)
    expect(newStickers('a', oneShiny).size).toBe(0)
  })

  it('每本書分開記', () => {
    markSeen('a', one)
    expect(newStickers('b', one).size).toBe(first.words.length)
    markSeen('b', one)
    expect(newStickers('a', one).size).toBe(0)
  })

  it('舊紀錄只有張數：一樣多就沒有新的，之後拿到的標得出來', () => {
    localStorage.setItem(SEEN_KEY, JSON.stringify({ a: first.words.length }))
    expect(newStickers('a', one).size).toBe(0)
    expect([...newStickers('a', two)]).toEqual(ids(second))
  })

  it('舊紀錄還沒換過來就又過了一關：後面多的算新的', () => {
    localStorage.setItem(SEEN_KEY, JSON.stringify({ a: first.words.length }))
    expect([...newStickers('a', two)]).toEqual(ids(second))
  })

  it('還原舊備份後貼紙變少：沒有新的，再拿到又算新的', () => {
    markSeen('a', two)
    expect(newStickers('a', one).size).toBe(0)
    expect([...newStickers('a', two)]).toEqual(ids(second))
  })

  it('紀錄壞掉或儲存空間被擋，不會出錯', () => {
    for (const bad of ['oops', '[1]', 'null', '{"a":"x"}', '{"a":[1,null]}']) {
      localStorage.setItem(SEEN_KEY, bad)
      expect(newStickers('a', one).size).toBe(first.words.length)
    }
    markSeen('a', one)
    expect(newStickers('a', one).size).toBe(0)
    const blocked = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    } as unknown as Storage
    expect(() => markSeen('a', one, blocked)).not.toThrow()
    expect(newStickers('a', one, blocked).size).toBe(first.words.length)
  })
})
