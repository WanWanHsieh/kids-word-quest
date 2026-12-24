import { describe, expect, it } from 'vitest'
import { getBooks } from '@/data/books'
import { buildPetQuiz } from './petQuiz'
import { createSeededRng } from './random'

const words = getBooks()[0]!.units[0]!.words

describe('寵物考考你', () => {
  it('用剛聽過的 3 個字出題，答案在選項裡、選項不重複', () => {
    const heard = words.slice(0, 3)
    for (let seed = 1; seed <= 20; seed++) {
      const q = buildPetQuiz(heard, createSeededRng(seed))!
      expect(q.options.map((w) => w.id).sort()).toEqual(heard.map((w) => w.id).sort())
      expect(q.options).toContain(q.answer)
    }
  })

  it('聽過的字不夠就不出題', () => {
    expect(buildPetQuiz([])).toBeNull()
    expect(buildPetQuiz(words.slice(0, 2))).toBeNull()
    expect(buildPetQuiz([words[0]!, words[1]!, words[0]!])).toBeNull()
  })

  it('有兩個字是同一張圖就不出題（看圖分不出來）', () => {
    const twin = { ...words[1]!, id: 'twin', en: 'twin' }
    expect(buildPetQuiz([words[0]!, words[1]!, twin])).toBeNull()
  })
})
