import type { Book, Unit, Word } from '@/types/content'
import { REVIEW_INTERVALS, type ReviewSchedule, type UnitRecord } from './progressStorage'
import { picKey } from '@/games/listen-pick/rounds'
import { createSeededRng, shuffle } from './random'

/** 複習島在路由上的「單元」代號（學習卡、遊戲、獎勵畫面都沿用一般關卡的網址） */
export const REVIEW_UNIT_ID = 'review'
/** 一次最多複習幾個字 */
export const REVIEW_SIZE = 5
/** 聽音選圖一題要幾個選項；待複習的字不夠時，從學過的字補干擾選項 */
const MIN_OPTIONS = 3

/** 舊的字第一次補排程時，每天最多排幾個到期（免得一次冒出幾十個） */
export const NEW_PER_DAY = 5

type Records = Record<string, UnitRecord>

function passed(records: Records, unitId: string): boolean {
  return (records[unitId]?.stars ?? 0) > 0
}

/** 本機日期 YYYY-MM-DD（照 iPad 上的日期，不用 UTC） */
export function dayKey(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number)
  return dayKey(new Date(y!, m! - 1, d! + n))
}

/** 過關單元的字（依關卡順序、去掉重複） */
export function learnedWords(book: Book, records: Records): Word[] {
  const out: Word[] = []
  const seen = new Set<string>()
  for (const u of book.units) {
    if (!passed(records, u.id)) continue
    for (const w of u.words) if (!seen.has(w.id) && seen.add(w.id)) out.push(w)
  }
  return out
}

/**
 * 待複習的字：先出答錯過的（依關卡順序），再出排程到期的（最早到期的先）。只看過關的單元
 */
export function pendingReview(
  book: Book,
  records: Records = {},
  schedule: ReviewSchedule = {},
  today: string = dayKey(),
): Word[] {
  const learned = learnedWords(book, records)
  const missed = new Set(Object.values(records).flatMap((r) => r.mistakes))
  const wrong = learned.filter((w) => missed.has(w.id))
  const due = learned
    .filter((w) => !missed.has(w.id))
    .filter((w) => {
      const e = schedule[w.id]
      return !!e && e.step < REVIEW_INTERVALS.length && e.due <= today
    })
    // sort 是穩定的：同一天到期的照書上順序
    .sort((a, b) =>
      schedule[a.id]!.due < schedule[b.id]!.due
        ? -1
        : schedule[a.id]!.due > schedule[b.id]!.due
          ? 1
          : 0,
    )
  return [...wrong, ...due]
}

/** 畫面上顯示的待複習字數（地圖的複習島、書架共用）；最多 REVIEW_SIZE，免得數字太大有壓力 */
export function reviewCount(
  book: Book,
  records: Records = {},
  schedule: ReviewSchedule = {},
  today: string = dayKey(),
): number {
  return Math.min(REVIEW_SIZE, pendingReview(book, records, schedule, today).length)
}

/**
 * 補排程：過關單元裡還沒排的字，從明天起每天 NEW_PER_DAY 個。
 * 剛過關的一關（5 個字左右）就是明天全部到期；從 v4 升上來的舊紀錄會分散到之後幾天
 */
export function seedSchedule(
  book: Book,
  records: Records,
  schedule: ReviewSchedule,
  today: string = dayKey(),
): void {
  // 裝置日期曾經被調到很遠的未來時，排到那時候的字拉回來，最晚 30 天後
  const latest = addDays(today, REVIEW_INTERVALS[REVIEW_INTERVALS.length - 1]!)
  for (const e of Object.values(schedule)) if (e.due > latest) e.due = latest
  const missing = learnedWords(book, records).filter((w) => !schedule[w.id])
  missing.forEach((w, i) => {
    schedule[w.id] = { step: 0, due: addDays(today, 1 + Math.floor(i / NEW_PER_DAY)) }
  })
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
export function buildReviewUnit(
  book: Book,
  records: Records = {},
  schedule: ReviewSchedule = {},
  today: string = dayKey(),
): Unit | undefined {
  const words = pendingReview(book, records, schedule, today).slice(0, REVIEW_SIZE)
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

/**
 * 複習完：這次練過且沒答錯的字，從各關的錯字清單拿掉，排程往後排到下一個間隔；
 * 答錯的留在錯字清單（下次複習島先出），排程從頭開始（隔天）
 */
export function applyReview(
  records: Records,
  practiced: readonly string[],
  missed: readonly string[],
  schedule: ReviewSchedule = {},
  today: string = dayKey(),
): ReviewOutcome {
  const wrong = new Set(missed)
  const learned = practiced.filter((id) => !wrong.has(id))
  const again = practiced.filter((id) => wrong.has(id))
  const drop = new Set(learned)
  for (const r of Object.values(records)) r.mistakes = r.mistakes.filter((id) => !drop.has(id))
  for (const id of learned) {
    // 今天才答錯、排到明天的字：今天再答對只拿掉錯字，還是明天複習（不跳過「隔天」那次）
    if ((schedule[id]?.due ?? '') > today) continue
    const step = Math.min((schedule[id]?.step ?? 0) + 1, REVIEW_INTERVALS.length)
    const gap = REVIEW_INTERVALS[step]
    schedule[id] = gap === undefined ? { step, due: '' } : { step, due: addDays(today, gap) }
  }
  for (const id of again) schedule[id] = { step: 0, due: addDays(today, REVIEW_INTERVALS[0]) }
  return { learned, again }
}
