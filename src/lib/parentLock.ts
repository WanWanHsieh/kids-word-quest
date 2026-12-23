import { dayKey } from './review'

/**
 * 家長模式（2026-12-23）：限制每天最多過幾關「新關卡」，用 4 位數密碼保護。
 * 跟進度分開存、不進備份：小孩用舊備份還原也解不掉上限。
 */
export const PARENT_KEY = 'kids-word-quest:parent'
/** 可以選的上限；0 是不限 */
export const LIMIT_OPTIONS = [0, 1, 2, 3, 5] as const
export const PIN_LENGTH = 4

export interface ParentData {
  /** 密碼雜湊（不存原本的數字）；null 是還沒設 */
  pin: string | null
  /** 每天最多過幾關新關卡；0 是不限 */
  limit: number
  /** 下面兩個數字是哪一天的（本機日期 YYYY-MM-DD） */
  day: string
  /** 這天第一次過關的關卡數 */
  cleared: number
  /** 這天家長多開了幾關 */
  extra: number
}

export function emptyParent(): ParentData {
  return { pin: null, limit: 0, day: '', cleared: 0, extra: 0 }
}

const count = (v: unknown) =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 1000 ? v : 0

export function migrateParent(raw: unknown): ParentData {
  const out = emptyParent()
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return out
  const r = raw as Record<string, unknown>
  if (typeof r.pin === 'string' && /^[0-9a-f]{8}$/.test(r.pin)) out.pin = r.pin
  out.limit = (LIMIT_OPTIONS as readonly number[]).includes(r.limit as number)
    ? (r.limit as number)
    : 0
  if (typeof r.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.day)) out.day = r.day
  out.cleared = count(r.cleared)
  out.extra = count(r.extra)
  // 沒有密碼就不能有上限（不然沒人解得開）
  if (!out.pin) out.limit = 0
  return out
}

function storage(): Storage | undefined {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

export function loadParent(s: Storage | undefined = storage()): ParentData {
  try {
    const text = s?.getItem(PARENT_KEY)
    return text ? migrateParent(JSON.parse(text)) : emptyParent()
  } catch {
    return emptyParent()
  }
}

export function saveParent(d: ParentData, s: Storage | undefined = storage()): void {
  try {
    s?.setItem(PARENT_KEY, JSON.stringify(d))
  } catch {
    // 儲存空間被擋：這次開著的時候照樣有效，只是不會留下來
  }
}

/**
 * 密碼雜湊：只是讓檔案裡看不到原本的 4 個數字（擋小孩用，不是保全）。
 * 用 FNV-1a，同步、不需要 HTTPS（區網測試時 crypto.subtle 不能用）
 */
export function hashPin(pin: string): string {
  let h = 0x811c9dc5
  for (const c of `kwq-parent:${pin}`) {
    h ^= c.charCodeAt(0)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

export function checkPin(d: ParentData, pin: string): boolean {
  return d.pin !== null && d.pin === hashPin(pin)
}

/** 換日了就把今天的數字歸零 */
function roll(d: ParentData, today: string): void {
  if (d.day === today) return
  d.day = today
  d.cleared = 0
  d.extra = 0
}

/** 今天過了幾關新關卡（還沒換日時讀到的是今天的） */
export function clearedToday(d: ParentData, today = dayKey()): number {
  return d.day === today ? d.cleared : 0
}

/** 今天還能不能開始新關卡 */
export function canStartNew(d: ParentData, today = dayKey()): boolean {
  if (d.limit === 0) return true
  const extra = d.day === today ? d.extra : 0
  return clearedToday(d, today) < d.limit + extra
}

/** 第一次過一關時記一筆 */
export function noteClear(d: ParentData, today = dayKey()): void {
  roll(d, today)
  d.cleared++
}

/** 家長：今天再多開 1 關 */
export function addExtra(d: ParentData, today = dayKey()): void {
  roll(d, today)
  d.extra++
}

/** 忘記密碼時出的題目：兩位數 × 一位數，6 歲還算不出來 */
export function forgotQuestion(rng: () => number = Math.random): { a: number; b: number } {
  return { a: 12 + Math.floor(rng() * 8), b: 6 + Math.floor(rng() * 4) }
}
