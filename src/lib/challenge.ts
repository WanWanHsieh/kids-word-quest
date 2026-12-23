import type { Slot } from '@/games/spell/puzzle'

/** 困難拼字挑戰：每個字可以試幾次（都錯就秀出答案，這個字進複習島） */
export const CHALLENGE_TRIES = 3
/** 整關全部拼對、第一次拿到 👑 時多給幾顆星 */
export const CHALLENGE_STARS = 1
/** 螢幕鍵盤：照 a 到 z 排，6 歲比較好找 */
export const KEYS = [...'abcdefghijklmnopqrstuvwxyz']

/** 打的字母填進字母格（空格、連字號等是先填好的），比對時大小寫不分 */
export function isSpelled(slots: readonly Slot[], typed: readonly string[]): boolean {
  const letters = slots.filter((s) => !s.fixed).map((s) => s.char.toLowerCase())
  return letters.length === typed.length && letters.every((c, i) => c === typed[i]?.toLowerCase())
}
