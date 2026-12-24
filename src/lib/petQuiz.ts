import type { Word } from '@/types/content'
import { buildRounds, type Round } from '@/games/listen-pick/rounds'
import type { Rng } from './random'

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
