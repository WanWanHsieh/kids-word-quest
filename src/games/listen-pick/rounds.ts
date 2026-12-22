import type { Word } from '@/types/content'
import { sample, shuffle, type Rng } from '@/lib/random'

export interface Round {
  answer: Word
  options: Word[]
}

/** 每個單字出一題（順序打亂）；每題 1 個正解＋最多 choices-1 個干擾項 */
export function buildRounds(words: readonly Word[], choices = 3, rng: Rng = Math.random): Round[] {
  return shuffle(words, rng).map((answer) => {
    const others = sample(
      words.filter((w) => w.id !== answer.id),
      choices - 1,
      rng,
    )
    return { answer, options: shuffle([answer, ...others], rng) }
  })
}
