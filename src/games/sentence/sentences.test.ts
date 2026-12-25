import { describe, expect, it } from 'vitest'
import { getBooks } from '@/data/books'
import { createSeededRng } from '@/lib/random'
import type { Word } from '@/types/content'
import {
  bareWord,
  buildSentenceRounds,
  GOOD_LENGTH,
  SENTENCES_PER_UNIT,
  splitSentence,
} from './sentences'

const w = (id: string, ex: string): Word => ({
  id,
  en: id,
  kk: id,
  zh: '字',
  zy: 'ㄗˋ',
  ex,
  pic: { kind: 'emoji', char: '⭐' },
})

describe('句子排排看', () => {
  it('標點跟著前面的字；念單張字卡時去掉標點，撇號留著', () => {
    expect(splitSentence("It's eleven o'clock.")).toEqual(["It's", 'eleven', "o'clock."])
    expect(["It's", "o'clock.", 'Yes,', 'six?', 'yo-yo?'].map(bareWord)).toEqual([
      "It's",
      "o'clock",
      'Yes',
      'six',
      'yo-yo',
    ])
  })

  it('每本書每一關都排得出來，字卡湊得出答案、一開始不會剛好排好', () => {
    for (const unit of getBooks().flatMap((b) => b.units)) {
      for (let seed = 1; seed <= 20; seed++) {
        const rounds = buildSentenceRounds(unit.words, SENTENCES_PER_UNIT, createSeededRng(seed))
        expect(rounds).toHaveLength(Math.min(SENTENCES_PER_UNIT, unit.words.length))
        for (const r of rounds) {
          expect(r.answer.join(' ')).toBe(r.word.ex)
          const left = r.tiles.map((t) => t.text)
          for (const a of r.answer) {
            expect(left).toContain(a)
            left.splice(left.indexOf(a), 1)
          }
          // 只有短句會多一張，而且不是句子裡的字
          expect(left.length).toBe(r.answer.length < GOOD_LENGTH ? 1 : 0)
          const inside = r.answer.map((a) => bareWord(a).toLowerCase())
          for (const d of left) expect(inside).not.toContain(d.toLowerCase())
          expect(r.answer.every((a, i) => r.tiles[i]!.text === a)).toBe(false)
        }
      }
    }
  })

  it('先挑長的句子，由短到長出題；不夠才用短句', () => {
    const words = [
      w('a', 'They are hot.'),
      w('b', "I'm sad."),
      w('c', 'You have a comic book.'),
      w('d', 'I want a puzzle.'),
      w('e', "I'm cold."),
    ]
    const pick = (list: Word[]) =>
      buildSentenceRounds(list, 3, createSeededRng(3)).map((r) => r.answer.length)
    expect(pick(words)).toEqual([3, 4, 5])
    expect(pick([words[1]!, words[4]!, words[2]!])).toEqual([2, 2, 5])
  })

  it('超過 7 個字的句子最後才用', () => {
    const words = [
      w('a', 'What food do you like to eat for breakfast?'),
      w('b', 'We eat dinner.'),
      w('c', 'I like cats.'),
      w('d', "Let's eat!"),
    ]
    for (let seed = 1; seed <= 20; seed++) {
      const lens = buildSentenceRounds(words, 3, createSeededRng(seed)).map((r) => r.answer.length)
      expect(lens).toEqual([2, 3, 3])
    }
  })

  it('一樣的句子只出一次；只有一個字的句子不出', () => {
    const rounds = buildSentenceRounds([
      w('a', "It's a cat."),
      w('b', "It's a cat."),
      w('c', 'Yes!'),
    ])
    expect(rounds).toHaveLength(1)
  })
})
