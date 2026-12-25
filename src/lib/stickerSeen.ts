import type { StickerPage } from './stickers'

/**
 * 打開貼紙簿時看過哪些貼紙（2026-12-25），用來決定地圖的紅點和貼紙上的 NEW。
 * 另外存，不放進進度：丟了只是多標一次，不用升級進度格式。
 * 舊格式只記張數（數字），讀到時換成清單。
 */
export const SEEN_KEY = 'kids-word-quest:stickers-seen'

/** 一張貼紙的代號：拿到是單字 id，變閃亮再多一個。閃亮算另一張新的 */
const gotKey = (id: string): string => id
const shinyKey = (id: string): string => `${id}*`

/** 目前有的全部代號，照貼紙簿的順序 */
export function stickerKeys(pages: readonly StickerPage[]): string[] {
  return pages.flatMap((p) =>
    p.stickers.flatMap((s) => [
      ...(s.got ? [gotKey(s.word.id)] : []),
      ...(s.shiny ? [shinyKey(s.word.id)] : []),
    ]),
  )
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

function write(bookId: string, keys: readonly string[], storage: Storage | undefined): void {
  try {
    storage?.setItem(SEEN_KEY, JSON.stringify({ ...readAll(storage), [bookId]: keys }))
  } catch {
    // 空間滿或被擋：之後會再標一次，不影響貼紙
  }
}

/** 打開貼紙簿：現在有的都算看過了 */
export function markSeen(
  bookId: string,
  pages: readonly StickerPage[],
  storage: Storage | undefined = defaultStorage(),
): void {
  write(bookId, stickerKeys(pages), storage)
}

/** 還沒看過的貼紙：單字 id。拿到新的、或變閃亮，都算 */
export function newStickers(
  bookId: string,
  pages: readonly StickerPage[],
  storage: Storage | undefined = defaultStorage(),
): Set<string> {
  const now = stickerKeys(pages)
  const saved = readAll(storage)[bookId]
  let seen: string[] = []
  if (Array.isArray(saved)) {
    seen = saved.filter((k): k is string => typeof k === 'string')
  } else if (typeof saved === 'number') {
    // 舊紀錄只有張數，不知道是哪幾張：當作後面多出來的是新的
    seen = now.slice(0, Math.max(0, saved))
    write(bookId, seen, storage)
  }
  // 還原了比較舊的備份，貼紙變少：忘掉現在沒有的，之後再拿到才會標
  const have = new Set(now)
  const kept = seen.filter((k) => have.has(k))
  if (kept.length < seen.length) write(bookId, kept, storage)
  const known = new Set(kept)
  return new Set(
    pages
      .flatMap((p) => p.stickers)
      .filter(
        (s) =>
          (s.got && !known.has(gotKey(s.word.id))) || (s.shiny && !known.has(shinyKey(s.word.id))),
      )
      .map((s) => s.word.id),
  )
}
