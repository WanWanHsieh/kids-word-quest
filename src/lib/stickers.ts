import type { Book, Word } from '@/types/content'
import type { ReviewSchedule, UnitRecord } from './progressStorage'

/** 複習答對幾次，貼紙會變閃亮（2026-12-25 使用者決定） */
export const SHINY_STEPS = 3

export interface Sticker {
  word: Word
  /** 過關就拿到，不會收回 */
  got: boolean
  /** 複習答對幾次（最多算到 SHINY_STEPS）；答錯會從頭算，跟複習排程一樣 */
  practiced: number
  shiny: boolean
}

export interface StickerPage {
  unitId: string
  label: string
  got: boolean
  stickers: Sticker[]
}

/**
 * 貼紙簿（2026-12-25）：一關一頁，直接從過關紀錄和複習排程算出來，不另外存檔。
 */
export function stickerPages(
  book: Book,
  records: Record<string, UnitRecord> = {},
  schedule: ReviewSchedule = {},
): StickerPage[] {
  return book.units.map((u) => {
    const got = (records[u.id]?.stars ?? 0) > 0
    const stickers = u.words.map((word) => {
      const practiced = got ? Math.min(schedule[word.id]?.step ?? 0, SHINY_STEPS) : 0
      return { word, got, practiced, shiny: practiced >= SHINY_STEPS }
    })
    return { unitId: u.id, label: u.label, got, stickers }
  })
}

export function countStickers(pages: readonly StickerPage[]): { got: number; total: number } {
  const all = pages.flatMap((p) => p.stickers)
  return { got: all.filter((s) => s.got).length, total: all.length }
}

/** 打開時先翻到最後一張有貼紙的頁；一張都沒有就第一頁 */
export function startPage(pages: readonly StickerPage[]): number {
  return Math.max(0, pages.map((p) => p.got).lastIndexOf(true))
}
