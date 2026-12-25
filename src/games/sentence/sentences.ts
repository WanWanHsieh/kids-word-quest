import type { Word } from '@/types/content'
import { shuffle, type Rng } from '@/lib/random'

/** 一關排幾句（2026-12-25 使用者確認） */
export const SENTENCES_PER_UNIT = 3
/** 超過幾個字算太長：字卡太多，夠長的句子不夠時才用 */
export const MAX_LENGTH = 7
/** 優先挑幾個字以上的句子；比較短的會多放一張不相關的字卡 */
export const GOOD_LENGTH = 3

export interface SentenceTile {
  id: number
  text: string
}

export interface SentenceRound {
  word: Word
  /** 依正確順序，標點跟著前面的字 */
  answer: string[]
  /** 打散的字卡；短句會多一張用不到的 */
  tiles: SentenceTile[]
}

export function splitSentence(ex: string): string[] {
  return ex.trim().split(/\s+/).filter(Boolean)
}

/** 去掉頭尾標點，念單張字卡用（It's、o'clock 中間的撇號要留著） */
export function bareWord(text: string): string {
  return text.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '')
}

/** 從這一關其他句子找一個句子裡沒有的字；優先小寫的，才不會跟句首搞混 */
function decoyFor(
  answer: readonly string[],
  others: readonly string[],
  rng: Rng,
): string | undefined {
  const has = new Set(answer.map((t) => bareWord(t).toLowerCase()))
  const pool = shuffle(others.flatMap(splitSentence).map(bareWord), rng).filter(
    (t) => t && !has.has(t.toLowerCase()),
  )
  return pool.find((t) => /^[a-z]/.test(t)) ?? pool[0]
}

/** 打散字卡；保證不會剛好是正確順序 */
function mix(texts: readonly string[], answer: readonly string[], rng: Rng): SentenceTile[] {
  const tiles = texts.map((text, id) => ({ id, text }))
  const solved = (t: readonly SentenceTile[]) => answer.every((a, i) => t[i]?.text === a)
  let mixed = shuffle(tiles, rng)
  for (let i = 0; i < 10 && solved(mixed); i++) mixed = shuffle(tiles, rng)
  return solved(mixed) ? [...mixed.slice(1), ...mixed.slice(0, 1)] : mixed
}

/** 從這一關的例句挑幾句來排：先挑長度剛好的，再由短到長出題 */
export function buildSentenceRounds(
  words: readonly Word[],
  size: number = SENTENCES_PER_UNIT,
  rng: Rng = Math.random,
): SentenceRound[] {
  const seen = new Set<string>()
  const usable = shuffle(words, rng).filter(
    (w) => splitSentence(w.ex).length >= 2 && !seen.has(w.ex) && seen.add(w.ex),
  )
  const len = (w: Word) => splitSentence(w.ex).length
  const good = usable.filter((w) => len(w) >= GOOD_LENGTH && len(w) <= MAX_LENGTH)
  const tooLong = usable.filter((w) => len(w) > MAX_LENGTH).sort((a, b) => len(a) - len(b))
  const short = usable.filter((w) => len(w) < GOOD_LENGTH)
  return [...good, ...short, ...tooLong]
    .slice(0, size)
    .sort((a, b) => len(a) - len(b))
    .map((word) => {
      const answer = splitSentence(word.ex)
      const others = words.filter((w) => w.ex !== word.ex).map((w) => w.ex)
      const decoy = answer.length < GOOD_LENGTH ? decoyFor(answer, others, rng) : undefined
      return { word, answer, tiles: mix(decoy ? [...answer, decoy] : answer, answer, rng) }
    })
}
