import type { Book, Word } from '@/types/content'
import type { ProgressData } from './progressStorage'
import { addDays, dayKey, learnedWords } from './review'
import { SHINY_STEPS } from './stickers'

/*
 * 家長看的「學習狀況」（2026-12-27）：哪幾天練過、哪些字常錯、每本書的進度。
 * 練習日和錯的次數從存檔版本 14 開始記，以前的補不回來。
 */
/** 練習日只留最近幾天 */
export const KEEP_DAYS = 30
/** 畫面上看幾天 */
export const WEEK = 7
/** 可以陪著練的字最多列幾個 */
export const HARD_MAX = 10

/** 記下今天練過；日期比今天晚的（裝置日期調過）一起清掉 */
export function noteDay(data: ProgressData, today: string = dayKey()): void {
  if (data.days[data.days.length - 1] === today) return
  data.days = [...new Set([...data.days.filter((d) => d < today), today])].sort().slice(-KEEP_DAYS)
}

/** 這一輪答錯的字，每個字加一次 */
export function noteMisses(data: ProgressData, bookId: string, missed: readonly string[]): void {
  if (!missed.length) return
  const book = (data.misses[bookId] ??= {})
  for (const id of new Set(missed)) book[id] = (book[id] ?? 0) + 1
}

export interface WeekDay {
  day: string
  /** 星期幾，0 是星期日 */
  weekday: number
  practiced: boolean
}
/** 最近 WEEK 天，最後一個是今天 */
export function lastWeek(days: readonly string[], today: string = dayKey()): WeekDay[] {
  return Array.from({ length: WEEK }, (_, i) => {
    const day = addDays(today, i - WEEK + 1)
    const [y, m, d] = day.split('-').map(Number)
    return { day, weekday: new Date(y!, m! - 1, d!).getDay(), practiced: days.includes(day) }
  })
}

export interface HardWord {
  word: Word
  bookId: string
  /** 錯過幾次；0 是開始計次以前錯的，不知道幾次 */
  times: number
}
/**
 * 可以陪著練的字：還在錯字清單裡的，或錯過、複習還沒連續答對 SHINY_STEPS 次的。
 * 錯最多次的在前面；一樣多時，還沒練會的先
 */
export function hardWords(books: readonly Book[], data: ProgressData): HardWord[] {
  const all = books.flatMap((b) => {
    const records = data.books[b.id] ?? {}
    const open = new Set(Object.values(records).flatMap((r) => r.mistakes))
    return learnedWords(b, records)
      .map((word) => ({
        word,
        bookId: b.id,
        times: data.misses[b.id]?.[word.id] ?? 0,
        open: open.has(word.id),
        step: data.schedule[b.id]?.[word.id]?.step ?? 0,
      }))
      .filter((w) => w.open || (w.times > 0 && w.step < SHINY_STEPS))
  })
  return all
    .sort((a, b) => b.times - a.times || Number(b.open) - Number(a.open))
    .slice(0, HARD_MAX)
    .map(({ word, bookId, times }) => ({ word, bookId, times }))
}

export interface BookProgress {
  book: Book
  cleared: number
  total: number
  /** 記住幾個字：跟閃亮貼紙一樣，複習連續答對 SHINY_STEPS 次 */
  known: number
}
/** 每本書的進度，只列過過關的書 */
export function bookProgress(books: readonly Book[], data: ProgressData): BookProgress[] {
  return books
    .map((book) => {
      const records = data.books[book.id] ?? {}
      const shiny = new Set(data.shiny[book.id])
      return {
        book,
        cleared: book.units.filter((u) => (records[u.id]?.stars ?? 0) > 0).length,
        total: book.units.length,
        known: learnedWords(book, records).filter((w) => shiny.has(w.id)).length,
      }
    })
    .filter((b) => b.cleared > 0)
}
