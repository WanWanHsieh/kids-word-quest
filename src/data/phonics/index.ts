import type { WordPhonics } from '@/types/phonics'
import { parsePhonics } from './parse'
import { tep02Phonics } from './tep02'

// 每本書的自然發音拆法；新書在這裡登記（沒有登記的書就不顯示發音格）
export const PHONICS_BY_BOOK: Record<string, Record<string, string>> = {
  tep02: tep02Phonics,
}

export function getPhonics(bookId: string, wordId: string): WordPhonics | undefined {
  const src = PHONICS_BY_BOOK[bookId]?.[wordId]
  return src === undefined ? undefined : parsePhonics(src)
}
