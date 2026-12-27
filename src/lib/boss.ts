import type { Book, MapThemeId, Unit, Word } from '@/types/content'
import type { UnitRecord } from './progressStorage'
import { buildRounds, type Round } from '@/games/listen-pick/rounds'
import { themeOf } from './mapThemes'
import { shuffle, type Rng } from './random'

/*
 * 魔王關（2026-12-27）：每過 5 關出現一隻，混考這 5 關的字。
 * 答對扣一格血；答錯不扣分、不會輸，那個字排到最後再考一次。
 * 不打也能玩下一關，不算家長限制的新關卡。
 */
export const BOSS_EVERY = 5
/** 幾格血（也是出幾個字） */
export const BOSS_HP = 10
/** 第一次打贏幾顆星；重打不給 */
export const BOSS_STARS = 5

export const bossCount = (book: Book): number => Math.floor(book.units.length / BOSS_EVERY)

/** 第 n 隻（從 0 起算）考哪幾關 */
export const bossUnits = (book: Book, n: number): readonly Unit[] =>
  Number.isInteger(n) && n >= 0 && n < bossCount(book)
    ? book.units.slice(n * BOSS_EVERY, (n + 1) * BOSS_EVERY)
    : []

/** 那 5 關都過了才會出現 */
export function bossReady(book: Book, records: Record<string, UnitRecord>, n: number): boolean {
  const units = bossUnits(book, n)
  return units.length > 0 && units.every((u) => (records[u.id]?.stars ?? 0) > 0)
}

/** 地圖上看得到的魔王 */
export interface MapBoss {
  rank: number
  /** 站在第幾關（從 0 起算）後面 */
  after: number
  beaten: boolean
}
export function mapBosses(
  book: Book,
  records: Record<string, UnitRecord>,
  beaten: readonly number[] = [],
): MapBoss[] {
  return Array.from({ length: bossCount(book) }, (_, rank) => ({
    rank,
    after: (rank + 1) * BOSS_EVERY - 1,
    beaten: beaten.includes(rank),
  })).filter((b) => bossReady(book, records, b.rank))
}

/** 打贏整本書的魔王送的娃娃 */
export const bossDollId = (theme: MapThemeId): string => `furn-boss-${theme}`
export const bookDollId = (book: Book): string => bossDollId(themeOf(book))

/** listen：聽英文選圖；read：看圖選英文 */
export type BossKind = 'listen' | 'read'
export interface BossAsk extends Round {
  kind: BossKind
}

/** 每關出一樣多字，答錯過的先考 */
export function bossWords(
  units: readonly Unit[],
  records: Record<string, UnitRecord>,
  rng: Rng = Math.random,
): Word[] {
  const picked: Word[] = []
  const used = new Set<string>()
  const queues = units.map((u) => {
    const missed = new Set(records[u.id]?.mistakes ?? [])
    const words = shuffle(u.words, rng)
    return [...words.filter((w) => missed.has(w.id)), ...words.filter((w) => !missed.has(w.id))]
  })
  while (picked.length < BOSS_HP && queues.some((q) => q.length)) {
    for (const q of queues) {
      const w = q.shift()
      if (!w || picked.length >= BOSS_HP || used.has(w.en.toLowerCase())) continue
      used.add(w.en.toLowerCase())
      picked.push(w)
    }
  }
  return shuffle(picked, rng)
}

/** 出一題。選項不會有同一張圖或同一個英文；沒有英文語音的裝置只看圖選字 */
export function bossAsk(
  answer: Word,
  units: readonly Unit[],
  kind: BossKind,
  rng: Rng = Math.random,
): BossAsk {
  const seen = new Set([answer.en.toLowerCase()])
  const others = shuffle(
    units.flatMap((u) => u.words),
    rng,
  ).filter((w) => {
    const en = w.en.toLowerCase()
    if (seen.has(en)) return false
    seen.add(en)
    return true
  })
  return { kind, ...buildRounds([answer], 3, rng, others)[0]! }
}
