import { describe, expect, it } from 'vitest'
import { getBooks } from '@/data/books'
import type { Word } from '@/types/content'
import { buildPetQuiz, buildSentenceQuiz } from './petQuiz'
import { markWord } from './petSentence'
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

describe('考考你的句子題', () => {
  const find = (en: string): Word =>
    getBooks()
      .flatMap((b) => b.units.flatMap((u) => u.words))
      .find((w) => w.en === en)!

  it('不考剛剛說過的那一句', () => {
    const heard = [find('door'), find('window'), find('eraser')]
    for (let seed = 1; seed <= 20; seed++) {
      const q = buildSentenceQuiz(heard, heard[0]!.id, createSeededRng(seed))!
      expect(q.options).toHaveLength(3)
      expect([heard[1]!.id, heard[2]!.id]).toContain(q.answer.id)
    }
  })

  it('句子提到另一張圖的字就不考（Eric likes cake and pizza.）', () => {
    const heard = [find('cake'), find('pizza'), find('door')]
    for (let seed = 1; seed <= 20; seed++) {
      const q = buildSentenceQuiz(heard, null, createSeededRng(seed))
      expect(q?.answer.en).not.toBe('cake')
    }
  })

  it('沒有適合的句子、字不夠時不出題', () => {
    const heard = [find('door'), find('window'), find('eraser')]
    expect(buildSentenceQuiz(heard.slice(0, 2), null)).toBeNull()
    expect(
      buildSentenceQuiz(
        heard.map((w) => ({ ...w, exZh: undefined })),
        null,
      ),
    ).toBeNull()
  })

  it('每一關的字隨便挑 3 個，答案都只有一個', () => {
    const rng = createSeededRng(7)
    for (const u of getBooks().flatMap((b) => b.units)) {
      for (let i = 0; i + 3 <= u.words.length; i++) {
        const q = buildSentenceQuiz(u.words.slice(i, i + 3), null, rng)
        if (!q) continue
        const hits = q.options.filter((o) => markWord({ ...o, ex: q.answer.ex })[1])
        expect(hits.map((w) => w.id)).toEqual([q.answer.id])
      }
    }
  })
})
