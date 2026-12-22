/** 存在瀏覽器的進度。改欄位時把 VERSION 加一，並在 migrate 裡把舊資料轉過來 */
export const STORAGE_KEY = 'kids-word-quest:progress'
export const VERSION = 1

export interface UnitRecord {
  stars: number
  /** 答錯過的單字 id（之後做複習關） */
  mistakes: string[]
  plays: number
}

export interface ProgressData {
  version: typeof VERSION
  /** books[bookId][unitId] */
  books: Record<string, Record<string, UnitRecord>>
  muted: boolean
}

export function emptyProgress(): ProgressData {
  return { version: VERSION, books: {}, muted: false }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/** 把讀到的任何東西整理成合法的進度；壞掉的欄位丟掉，不讓整個進度消失 */
export function migrate(raw: unknown): ProgressData {
  const data = emptyProgress()
  if (!isRecord(raw)) return data
  if (typeof raw.muted === 'boolean') data.muted = raw.muted
  if (!isRecord(raw.books)) return data
  for (const [bookId, units] of Object.entries(raw.books)) {
    if (!isRecord(units)) continue
    const out: Record<string, UnitRecord> = {}
    for (const [unitId, rec] of Object.entries(units)) {
      if (!isRecord(rec) || typeof rec.stars !== 'number') continue
      out[unitId] = {
        stars: Math.max(0, Math.min(3, Math.round(rec.stars))),
        mistakes: Array.isArray(rec.mistakes)
          ? rec.mistakes.filter((m): m is string => typeof m === 'string')
          : [],
        plays: typeof rec.plays === 'number' ? rec.plays : 1,
      }
    }
    data.books[bookId] = out
  }
  return data
}

/** 有些瀏覽器擋掉儲存空間時，光是讀 localStorage 就會丟錯 */
function defaultStorage(): Storage | undefined {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

export function loadProgress(storage: Storage | undefined = defaultStorage()): ProgressData {
  try {
    const text = storage?.getItem(STORAGE_KEY)
    return text ? migrate(JSON.parse(text)) : emptyProgress()
  } catch {
    return emptyProgress()
  }
}

export function saveProgress(
  data: ProgressData,
  storage: Storage | undefined = defaultStorage(),
): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // 私密模式或空間滿：進度只留在這次開啟期間
  }
}
