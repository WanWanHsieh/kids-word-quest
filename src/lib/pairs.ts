import type { Book, Unit, Word } from '@/types/content'
import type { UnitRecord } from './progressStorage'
import { picKey } from '@/games/listen-pick/rounds'
import { learnedWords } from './review'
import { shuffle, type Rng } from './random'

/*
 * 翻牌配對（2026-12-27）：過關的格子才能玩。圖片牌配英文牌，不計時、不扣分。
 * 翻錯多半是忘了位置，所以不算答錯的字。
 */
/** 一局幾對 */
export const PAIR_COUNT = 6
/** 每關第一次全部找到幾顆星；重玩不給 */
export const PAIR_STARS = 1
/** 開始時全部翻開幾毫秒 */
export const PEEK_MS = 3000

export interface PairCard {
  key: string
  word: Word
  side: 'pic' | 'en'
}

/** 這一局的字：這關的先，不夠就從這本書學過的補。圖或英文一樣的只留一個 */
export function pairWords(
  book: Book,
  unit: Unit,
  records: Record<string, UnitRecord>,
  rng: Rng = Math.random,
): Word[] {
  const out: Word[] = []
  const used = new Set<string>()
  for (const w of [...shuffle(unit.words, rng), ...shuffle(learnedWords(book, records), rng)]) {
    if (out.length >= PAIR_COUNT) break
    const keys = [picKey(w), w.en.toLowerCase()]
    if (keys.some((k) => used.has(k))) continue
    keys.forEach((k) => used.add(k))
    out.push(w)
  }
  return out
}

export function dealCards(words: readonly Word[], rng: Rng = Math.random): PairCard[] {
  return shuffle(
    words.flatMap((word): PairCard[] => [
      { key: `${word.id}-pic`, word, side: 'pic' },
      { key: `${word.id}-en`, word, side: 'en' },
    ]),
    rng,
  )
}
