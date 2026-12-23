import type { Word } from '@/types/content'
import { shuffle, type Rng } from '@/lib/random'

export interface Round {
  answer: Word
  options: Word[]
}

/** 圖的比對鍵：同一張圖的字在選圖時分不出來 */
export function picKey(w: Word): string {
  return JSON.stringify(w.pic)
}

/**
 * 每個單字出一題（順序打亂）；每題 1 個正解＋最多 choices-1 個干擾項。
 * extras 只拿來當干擾項，不出題。
 */
export function buildRounds(
  words: readonly Word[],
  choices = 3,
  rng: Rng = Math.random,
  extras: readonly Word[] = [],
): Round[] {
  const pool = [...words, ...extras]
  return shuffle(words, rng).map((answer) => {
    // 不同關的字可能同一張圖（bus／buses 都是 🚌）：同圖的不能一起當選項
    const used = new Set([picKey(answer)])
    const others: Word[] = []
    for (const w of shuffle(
      pool.filter((w) => w.id !== answer.id),
      rng,
    )) {
      if (others.length >= choices - 1) break
      if (used.has(picKey(w))) continue
      used.add(picKey(w))
      others.push(w)
    }
    return { answer, options: shuffle([answer, ...others], rng) }
  })
}
