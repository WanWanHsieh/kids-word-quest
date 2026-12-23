import { describe, expect, it } from 'vitest'
import { getBook } from '@/data/books'
import { PHONICS_BY_BOOK, getPhonics } from './index'
import { joinLetters, parsePhonics } from './parse'

describe('自然發音拆法', () => {
  it('解析簡寫：不發音的字母、兩個字的詞', () => {
    expect(parsePhonics('f:f i:eye v:v e:-')).toEqual([
      [
        { letters: 'f', sound: 'f' },
        { letters: 'i', sound: 'eye' },
        { letters: 'v', sound: 'v' },
        { letters: 'e', sound: null },
      ],
    ])
    expect(joinLetters(parsePhonics('p:p e:eh n:n cil:sl | c:k a:ay s:s e:-'))).toBe('pencil case')
    expect(parsePhonics('sight')).toBe('sight')
  })

  it('沒有的音或格式錯誤會報錯', () => {
    expect(() => parsePhonics('c:zz')).toThrow('沒有這個音')
    expect(() => parsePhonics('c')).toThrow('格式錯誤')
    expect(() => parsePhonics('c:k:x')).toThrow('格式錯誤')
  })

  it('每本書標過的字：單字存在、字母接回去就是那個字、音都在音表裡', () => {
    const wrong: string[] = []
    for (const [bookId, table] of Object.entries(PHONICS_BY_BOOK)) {
      const book = getBook(bookId)
      if (!book) {
        wrong.push(`沒有這本書 ${bookId}`)
        continue
      }
      const words = new Map(book.units.flatMap((u) => u.words).map((w) => [w.id, w]))
      for (const id of Object.keys(table)) {
        const w = words.get(id)
        const ph = getPhonics(bookId, id)
        if (!w) wrong.push(`沒有這個字 ${bookId}/${id}`)
        else if (ph !== 'sight' && joinLetters(ph!) !== w.en.toLowerCase())
          wrong.push(`字母接不回去 ${id}：${joinLetters(ph!)}`)
      }
    }
    expect(wrong).toEqual([])
  })
})
