import { describe, expect, it } from 'vitest'
import { getBooks } from '@/data/books'
import { countStickers, keepShiny, SHINY_STEPS, startPage, stickerPages } from './stickers'

const book = getBooks()[0]!
const [first, second] = [book.units[0]!, book.units[1]!]
const total = book.units.reduce((n, u) => n + u.words.length, 0)
const pass = { stars: 3, mistakes: [], plays: 1 }

describe('貼紙簿', () => {
  it('沒過關時一張都沒有，從第一頁開始', () => {
    const pages = stickerPages(book)
    expect(countStickers(pages)).toEqual({ got: 0, total })
    expect(startPage(pages)).toBe(0)
  })

  it('過關就拿到那一關全部的貼紙，答錯過的字也有', () => {
    const pages = stickerPages(book, {
      [first.id]: pass,
      [second.id]: { ...pass, mistakes: [second.words[0]!.id] },
    })
    expect(countStickers(pages).got).toBe(first.words.length + second.words.length)
    expect(startPage(pages)).toBe(1)
    expect(pages[2]!.stickers.every((s) => !s.got)).toBe(true)
  })

  it(`複習答對 ${SHINY_STEPS} 次變閃亮，次數最多算到這裡`, () => {
    const [a, b, c] = first.words.map((w) => w.id) as [string, string, string]
    const s = stickerPages(
      book,
      { [first.id]: pass },
      {
        [a]: { step: SHINY_STEPS - 1, due: '2027-01-01' },
        [b]: { step: SHINY_STEPS, due: '2027-01-01' },
        [c]: { step: 5, due: '' },
      },
    )[0]!.stickers
    expect(s.slice(0, 4).map((x) => x.shiny)).toEqual([false, true, true, false])
    expect(s[2]!.practiced).toBe(SHINY_STEPS)
  })

  it('拿過閃亮的字，答錯從頭算也還是閃亮；沒拿過的照次數算', () => {
    const [a, b] = first.words.map((w) => w.id) as [string, string]
    const shiny: string[] = []
    keepShiny({ [a]: { step: SHINY_STEPS, due: '2027-01-01' }, [b]: { step: 2, due: '' } }, shiny)
    const reset = { [a]: { step: 0, due: '2027-01-02' }, [b]: { step: 0, due: '2027-01-02' } }
    keepShiny(reset, shiny)
    expect(shiny).toEqual([a])
    const s = stickerPages(book, { [first.id]: pass }, reset, shiny)[0]!.stickers
    expect(s[0]).toMatchObject({ shiny: true, practiced: SHINY_STEPS })
    expect(s[1]).toMatchObject({ shiny: false, practiced: 0 })
  })

  it('沒過關的字就算有排程也不算', () => {
    const id = first.words[0]!.id
    const s = stickerPages(book, {}, { [id]: { step: 5, due: '' } })[0]!.stickers[0]!
    expect(s).toMatchObject({ got: false, shiny: false, practiced: 0 })
  })
})
