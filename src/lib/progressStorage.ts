import { getItem } from '@/data/petRoom'

/** 存在瀏覽器的進度。改欄位時把 VERSION 加一，並在 migrate 裡把舊資料轉過來 */
export const STORAGE_KEY = 'kids-word-quest:progress'
export const VERSION = 4

export interface UnitRecord {
  stars: number
  /** 答錯過的單字 id（之後做複習關） */
  mistakes: string[]
  plays: number
}

/** 擺出來的家具和它的位置（x：房間寬度 %，y：房間高度 %，物品底部中央） */
export interface PlacedFurniture {
  id: string
  x: number
  y: number
}

/** 寵物小屋裡的寵物；還沒孵蛋時是 null */
export interface PetState {
  /** 寵物種類 id（data/petRoom.ts 的 PETS） */
  kind: string
  name: string
  /** 穿戴中的商品 id */
  hat: string | null
  /** 穿著的衣服（每個位置最多一件，位置寫在清單檔） */
  outfits: string[]
  background: string | null
  /** 擺出來的家具（後擺的畫在同一層的前面） */
  furniture: PlacedFurniture[]
}

export interface ProgressData {
  version: typeof VERSION
  /** books[bookId][unitId] */
  books: Record<string, Record<string, UnitRecord>>
  muted: boolean
  /** 可用星星（買東西會扣） */
  wallet: number
  /** 總共拿過的星星（買東西不會扣） */
  earned: number
  /** 買過的商品 id */
  owned: string[]
  pet: PetState | null
}

export function emptyProgress(): ProgressData {
  return { version: VERSION, books: {}, muted: false, wallet: 0, earned: 0, owned: [], pet: null }
}

/** 從過關紀錄換算拿過的星星：第一次過關 3 顆，之後每重玩一次 1 顆（v1 → v2 用） */
export function starsFromRecords(books: ProgressData['books']): number {
  let sum = 0
  for (const units of Object.values(books)) {
    for (const r of Object.values(units)) {
      if (r.stars > 0) sum += 3 + Math.max(0, r.plays - 1)
    }
  }
  return sum
}

function count(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : undefined
}

function strings(v: unknown): string[] {
  return Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : []
}

function idOrNull(v: unknown): string | null {
  return typeof v === 'string' && v ? v : null
}

/** v3 以前只存 id（放在預設位置）；v4 起存 {id, x, y}。同一件只留一個 */
function migrateFurniture(raw: unknown): PlacedFurniture[] {
  if (!Array.isArray(raw)) return []
  const out: PlacedFurniture[] = []
  for (const f of raw) {
    const id = typeof f === 'string' ? f : isRecord(f) && typeof f.id === 'string' ? f.id : ''
    if (!id || out.some((o) => o.id === id)) continue
    const item = getItem(id)
    const def = item?.category === 'furniture' ? item : undefined
    const pos = (v: unknown, fallback: number): number =>
      typeof v === 'number' && Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : fallback
    out.push({
      id,
      x: pos(isRecord(f) ? f.x : undefined, def?.x ?? 50),
      y: pos(isRecord(f) ? f.y : undefined, def?.y ?? 90),
    })
  }
  return out
}

function migratePet(raw: unknown): PetState | null {
  if (!isRecord(raw) || typeof raw.kind !== 'string' || typeof raw.name !== 'string') return null
  const name = raw.name.trim()
  if (!raw.kind || !name) return null
  return {
    kind: raw.kind,
    name,
    hat: idOrNull(raw.hat),
    // v2 只有一件 outfit；v3 起是 outfits
    outfits: Array.isArray(raw.outfits)
      ? strings(raw.outfits)
      : [idOrNull(raw.outfit)].filter((x): x is string => !!x),
    background: idOrNull(raw.background),
    furniture: migrateFurniture(raw.furniture),
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/** 把讀到的任何東西整理成合法的進度；壞掉的欄位丟掉，不讓整個進度消失 */
export function migrate(raw: unknown): ProgressData {
  const data = emptyProgress()
  if (!isRecord(raw)) return data
  if (typeof raw.muted === 'boolean') data.muted = raw.muted
  migrateBooks(raw.books, data)
  // v1 沒有錢包：從過關紀錄換算。v2 以後照存的數字；壞掉就當 0，
  // 不重算，免得把買東西花掉的星星補回來
  const isV1 = typeof raw.version !== 'number' || raw.version < 2
  const fromRecords = starsFromRecords(data.books)
  data.wallet = isV1 ? fromRecords : (count(raw.wallet) ?? 0)
  data.earned = Math.max(isV1 ? fromRecords : (count(raw.earned) ?? 0), data.wallet)
  data.owned = strings(raw.owned)
  data.pet = migratePet(raw.pet)
  return data
}

function migrateBooks(books: unknown, data: ProgressData): void {
  if (!isRecord(books)) return
  for (const [bookId, units] of Object.entries(books)) {
    // 還原的檔案來自外部：不收會改到原型的 key
    if (!isRecord(units) || bookId === '__proto__') continue
    const out: Record<string, UnitRecord> = {}
    for (const [unitId, rec] of Object.entries(units)) {
      if (!isRecord(rec) || typeof rec.stars !== 'number' || unitId === '__proto__') continue
      out[unitId] = {
        stars: Math.max(0, Math.min(3, Math.round(rec.stars))),
        mistakes: Array.isArray(rec.mistakes)
          ? rec.mistakes.filter((m): m is string => typeof m === 'string')
          : [],
        plays: Math.max(1, count(rec.plays) ?? 1),
      }
    }
    data.books[bookId] = out
  }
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
