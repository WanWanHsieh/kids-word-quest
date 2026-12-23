import type { Book, Unit, Word } from '@/types/content'
import type { UnitRecord } from './progressStorage'
import { picKey } from '@/games/listen-pick/rounds'
import { createSeededRng, shuffle } from './random'

/** 複習島在路由上的「單元」代號（學習卡、遊戲、獎勵畫面都沿用一般關卡的網址） */
export const REVIEW_UNIT_ID = 'review'
/** 一次最多複習幾個字 */
export const REVIEW_SIZE = 5
/** 聽音選圖一題要幾個選項；待複習的字不夠時，從學過的字補干擾選項 */
const MIN_OPTIONS = 3

type Records = Record<string, UnitRecord>

function passed(records: Records, unitId: string): boolean {
  return (records[unitId]?.stars ?? 0) > 0
}

/** 所有待複習的字：只看過關的單元，依關卡順序、再依單字在書上的順序 */
export function pendingReview(book: Book, records: Records = {}): Word[] {
  const out: Word[] = []
  for (const u of book.units) {
    if (!passed(records, u.id)) continue
    const missed = new Set(records[u.id]?.mistakes ?? [])
    for (const w of u.words) if (missed.has(w.id) && !out.some((o) => o.id === w.id)) out.push(w)
  }
  return out
}

/** 依字串算出固定種子：同一批複習字，每次打開的干擾選項都一樣 */
function seedOf(text: string): number {
  let h = 7
  for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) >>> 0
  return h
}

/**
 * 這次的複習關：最早的 REVIEW_SIZE 個待複習字。
 * 字少於 3 個時，從學過的字補干擾選項（extras，只當選項不出題）。沒有要複習的字回傳 undefined。
 */
export function buildReviewUnit(book: Book, records: Records = {}): Unit | undefined {
  const words = pendingReview(book, records).slice(0, REVIEW_SIZE)
  if (words.length === 0) return undefined
  // 選項要不同張圖才分得出來，所以用「幾張不同的圖」來算還缺幾個
  const pics = new Set(words.map(picKey))
  const learned = book.units
    .filter((u) => passed(records, u.id))
    .flatMap((u) => u.words)
    .filter((w) => !words.some((r) => r.id === w.id))
  const rng = createSeededRng(seedOf(words.map((w) => w.id).join(',')))
  const extras: Word[] = []
  for (const w of shuffle(learned, rng)) {
    if (pics.size >= MIN_OPTIONS) break
    if (pics.has(picKey(w))) continue
    pics.add(picKey(w))
    extras.push(w)
  }
  return { id: REVIEW_UNIT_ID, label: '複習', words, ...(extras.length ? { extras } : {}) }
}

export interface ReviewOutcome {
  /** 這次都答對，離開複習島 */
  learned: string[]
  /** 這次又答錯，下次再複習 */
  again: string[]
}

/** 複習完：這次練過且沒答錯的字，從各關的錯字清單拿掉；答錯的留著 */
export function applyReview(
  records: Records,
  practiced: readonly string[],
  missed: readonly string[],
): ReviewOutcome {
  const wrong = new Set(missed)
  const learned = practiced.filter((id) => !wrong.has(id))
  const again = practiced.filter((id) => wrong.has(id))
  const drop = new Set(learned)
  for (const r of Object.values(records)) r.mistakes = r.mistakes.filter((id) => !drop.has(id))
  return { learned, again }
}
