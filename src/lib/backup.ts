import { migrate, type ProgressData } from './progressStorage'

/** 備份檔裡的標記：用來認出「這是單字冒險島的備份」 */
const APP_ID = 'kids-word-quest'
/** 上次備份的時間另外存，不放進進度（不用升級進度格式） */
export const LAST_BACKUP_KEY = 'kids-word-quest:last-backup'
/** 超過幾天沒備份就提醒 */
export const REMIND_DAYS = 7

const DAY = 24 * 60 * 60 * 1000

export interface BackupFile {
  filename: string
  text: string
}

export interface ParsedBackup {
  data: ProgressData
  /** 備份的時間；檔案裡沒寫就是 null */
  savedAt: Date | null
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/** 本地時間的 YYYY-MM-DD */
export function dateLabel(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 把目前的進度打包成備份檔 */
export function makeBackup(data: ProgressData, now: Date = new Date()): BackupFile {
  return {
    filename: `單字冒險島備份-${dateLabel(now)}.json`,
    text: JSON.stringify({ app: APP_ID, savedAt: now.toISOString(), data }, null, 1),
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/** 讀備份檔；不是單字冒險島的備份（或檔案壞掉）回傳 null，不碰目前的紀錄 */
export function parseBackup(text: string): ParsedBackup | null {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return null
  }
  if (!isRecord(raw) || raw.app !== APP_ID || !isRecord(raw.data)) return null
  const at = typeof raw.savedAt === 'string' ? new Date(raw.savedAt) : null
  return {
    // 沿用讀進度的轉換：舊版本的備份也能還原，壞掉的欄位丟掉
    data: migrate(raw.data),
    savedAt: at && !Number.isNaN(at.getTime()) ? at : null,
  }
}

/** 還原前給大人看的摘要：過了幾關、拿過幾顆星、寵物 */
export function summarize(data: ProgressData): {
  cleared: number
  stars: number
  petKind: string | null
} {
  let cleared = 0
  for (const units of Object.values(data.books)) {
    for (const r of Object.values(units)) if (r.stars > 0) cleared++
  }
  return { cleared, stars: data.earned, petKind: data.pet?.kind ?? null }
}

/** 距離 then 過了幾天（無條件捨去）；沒有紀錄回傳 null */
export function daysSince(then: Date | null, now: Date = new Date()): number | null {
  if (!then) return null
  return Math.max(0, Math.floor((now.getTime() - then.getTime()) / DAY))
}

/** 要不要提醒備份：從沒備份過、或超過 REMIND_DAYS 天 */
export function needsBackup(then: Date | null, now: Date = new Date()): boolean {
  const d = daysSince(then, now)
  return d === null || d >= REMIND_DAYS
}

function defaultStorage(): Storage | undefined {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

export function loadLastBackup(storage: Storage | undefined = defaultStorage()): Date | null {
  try {
    const v = storage?.getItem(LAST_BACKUP_KEY)
    const d = v ? new Date(v) : null
    return d && !Number.isNaN(d.getTime()) ? d : null
  } catch {
    return null
  }
}

export function saveLastBackup(d: Date, storage: Storage | undefined = defaultStorage()): void {
  try {
    storage?.setItem(LAST_BACKUP_KEY, d.toISOString())
  } catch {
    // 空間滿或被擋：只是少了提醒，不影響備份本身
  }
}

/**
 * 請瀏覽器把這個網站的資料當成「不要自動清」。
 * 瀏覽器可以拒絕（也不一定支援），失敗就算了，不影響遊戲。
 */
export async function requestPersist(): Promise<void> {
  try {
    const s = globalThis.navigator?.storage
    if (!s?.persist || (await s.persisted?.())) return
    await s.persist()
  } catch {
    // 不支援或被拒絕
  }
}

/**
 * 把備份檔交給使用者：iPad／手機用分享選單（可選「儲存到檔案」），
 * 其他用下載。使用者在分享選單按取消會回傳 false。
 */
export async function deliverBackup(file: BackupFile): Promise<boolean> {
  const blob = new Blob([file.text], { type: 'application/json' })
  const f = new File([blob], file.filename, { type: 'application/json' })
  const nav = globalThis.navigator
  if (nav?.canShare?.({ files: [f] }) && nav.share) {
    try {
      await nav.share({ files: [f] })
      return true
    } catch (e) {
      // 使用者取消：不算備份；其他錯誤改用下載
      if (e instanceof DOMException && e.name === 'AbortError') return false
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = file.filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}
