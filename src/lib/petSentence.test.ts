import { describe, expect, it } from 'vitest'
import { getBooks } from '@/data/books'
import { markWord, pickSentence } from './petSentence'

const words = getBooks().flatMap((b) => b.units.flatMap((u) => u.words))

describe('寵物說課本句子', () => {
  it('從聽過的字裡挑一句有中文的', () => {
    const three = words.slice(0, 3)
    for (const r of [0, 0.5, 0.99]) expect(three).toContain(pickSentence(three, () => r))
  })

  it('沒有中文翻譯的不挑；都沒有就不說', () => {
    const [a, b] = words as [(typeof words)[0], (typeof words)[0]]
    const bare = { ...a, exZh: undefined }
    expect(pickSentence([bare, b], () => 0)).toBe(b)
    expect(pickSentence([bare])).toBeNull()
    expect(pickSentence([])).toBeNull()
  })

  it('找出句子裡的那個單字', () => {
    expect(markWord({ en: 'clock', ex: 'This is a clock.' })).toEqual(['This is a ', 'clock', '.'])
    expect(markWord({ en: 'two', ex: 'Two cats.' })).toEqual(['', 'Two', ' cats.'])
    // 不會標到別的字中間
    expect(markWord({ en: 'is', ex: 'This is big.' })).toEqual(['This ', 'is', ' big.'])
    // 單複數、動詞變化
    expect(markWord({ en: 'bus drivers', ex: 'He is a bus driver.' })[1]).toBe('bus driver')
    expect(markWord({ en: 'cry', ex: 'My brother cries a lot.' })[1]).toBe('cries')
    expect(markWord({ en: 'cat', ex: 'A dog.' })).toEqual(['A dog.', '', ''])
  })

  it('每個課本例句切開再接起來都一樣', () => {
    for (const w of words) expect(markWord(w).join('')).toBe(w.ex)
  })

  it('課本例句都標得到單字', () => {
    expect(words.filter((w) => !markWord(w)[1]).map((w) => `${w.en}：${w.ex}`)).toEqual([])
  })

  it('去 e 加 ing、寫成數字的也標得到，不會標到更大的數字中間', () => {
    expect(markWord({ en: 'write a story', ex: "He's writing a story." })[1]).toBe(
      'writing a story',
    )
    const eighty = { en: 'eighty', pic: { kind: 'numeral', n: 80 } } as const
    expect(markWord({ ...eighty, ex: 'The puppet is $80.' })).toEqual([
      'The puppet is $',
      '80',
      '.',
    ])
    expect(markWord({ ...eighty, ex: 'It is $1800.' })[1]).toBe('')
  })
})
