import type { StickerPage } from './stickers'

/**
 * 上次打開貼紙簿時的貼紙數（2026-12-25），用來決定地圖上要不要亮紅點。
 * 另外存，不放進進度：丟了只是多亮一次紅點，不用升級進度格式
 */
export const SEEN_KEY = 'kids-word-quest:stickers-seen'

/** 拿到一張算 1，變閃亮再算 1；兩種都不會收回，所以數字變大就是有新的 */
export function stickerScore(pages: readonly StickerPage[]): number {
  return pages
    .flatMap((p) => p.stickers)
    .reduce((n, s) => n + (s.got ? 1 : 0) + (s.shiny ? 1 : 0), 0)
}

function defaultStorage(): Storage | undefined {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

function readAll(storage: Storage | undefined): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(storage?.getItem(SEEN_KEY) ?? '{}')
    return typeof v === 'object' && v !== null && !Array.isArray(v) ? { ...v } : {}
  } catch {
    return {}
  }
}

/** 打開貼紙簿：現在有的都算看過了 */
export function markSeen(
  bookId: string,
  score: number,
  storage: Storage | undefined = defaultStorage(),
): void {
  try {
    storage?.setItem(SEEN_KEY, JSON.stringify({ ...readAll(storage), [bookId]: score }))
  } catch {
    // 空間滿或被擋：紅點會再亮一次，不影響貼紙
  }
}

/** 有沒有還沒看過的貼紙 */
export function hasNewStickers(
  bookId: string,
  score: number,
  storage: Storage | undefined = defaultStorage(),
): boolean {
  const seen = readAll(storage)[bookId]
  if (typeof seen !== 'number') return score > 0
  // 還原了比較舊的備份，貼紙變少：跟著調低，之後拿到新的才會亮
  if (score < seen) markSeen(bookId, score, storage)
  return score > seen
}
