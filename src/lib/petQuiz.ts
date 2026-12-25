import type { Word } from '@/types/content'
import { buildRounds, type Round } from '@/games/listen-pick/rounds'
import { markWord } from './petSentence'
import { shuffle, type Rng } from './random'

/** 泡泡上的題目：問單字，或只念句子（text 是選錯後才給看的英文） */
export type PetAsk = { kind: 'word'; en: string } | { kind: 'sentence'; text: string | null }

/** 一題有幾張圖可以選（剛聽過的幾個字） */
export const QUIZ_OPTIONS = 3

/**
 * 寵物考考你（2026-12-25）：從剛剛聽過的字出一題，選圖。
 * 只是玩：不計分、不給星星、不影響複習排程。
 * 不同的圖湊不滿 QUIZ_OPTIONS 張（學過的字太少、同一張圖）就不出題，回傳 null。
 */
export function buildPetQuiz(heard: readonly Word[], rng: Rng = Math.random): Round | null {
  const round = buildRounds(heard, QUIZ_OPTIONS, rng)[0]
  return round && round.options.length === QUIZ_OPTIONS ? round : null
}

/**
 * 句子題（2026-12-25）：念一句課本例句，從三張圖選出句子提到的字。
 * 不考的句子：剛剛說過的（saidId）、沒有中文的、句子裡也提到另一張圖的字（會有兩個答案）。
 * 沒有適合的句子就回傳 null，改考單字。
 */
export function buildSentenceQuiz(
  heard: readonly Word[],
  saidId: string | null,
  rng: Rng = Math.random,
): Round | null {
  const base = buildPetQuiz(heard, rng)
  if (!base) return null
  const { options } = base
  const mentions = (ex: string, w: Word) => markWord({ en: w.en, alt: w.alt, ex })[1] !== ''
  const answer = shuffle(options, rng).find(
    (w) =>
      w.id !== saidId &&
      w.exZh &&
      mentions(w.ex, w) &&
      !options.some((o) => o.id !== w.id && mentions(w.ex, o)),
  )
  return answer ? { answer, options } : null
}
