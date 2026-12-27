import { GIFT_NOTES, GIFT_SENDERS } from '@/data/gifts'
import { getFish, getSeed, PLOTS, WATER_DAYS } from '@/data/garden'
import { getItem } from '@/data/petRoom'
import { isRoomId, ROOM_IDS, type RoomId } from '@/types/pet'

/** 存在瀏覽器的進度。改欄位時把 VERSION 加一，並在 migrate 裡把舊資料轉過來 */
export const STORAGE_KEY = 'kids-word-quest:progress'
export const VERSION = 15

export interface UnitRecord {
  stars: number
  /** 答錯過的單字 id（之後做複習關） */
  mistakes: string[]
  plays: number
  /** 這關的困難拼字挑戰全部拼對過（v6，2026-12-23）；沒有就是還沒拿到 */
  crown?: true
  /** 這關的翻牌配對完成過（v15，2026-12-27）；星星只給一次 */
  paired?: true
}

/**
 * 間隔複習（v5，2026-12-23）：一個字的複習排程。
 * step：已經複習答對幾次；due：下次該複習的日期（YYYY-MM-DD，本機日期）。
 * step 到 REVIEW_INTERVALS 的長度就算記住了，due 是空字串
 */
export interface ReviewEntry {
  step: number
  due: string
}
/** 一本書裡每個字的排程：schedule[wordId] */
export type ReviewSchedule = Record<string, ReviewEntry>
/** 每次答對後隔幾天再複習（第 1 次是過關後隔天） */
export const REVIEW_INTERVALS = [1, 3, 7, 14, 30] as const

/** 擺出來的家具和它的位置（x：房間寬度 %，y：房間高度 %，物品底部中央） */
export interface PlacedFurniture {
  id: string
  x: number
  y: number
}

/** 一間房間的布置 */
export interface RoomContent {
  background: string | null
  /** 擺出來的家具（後擺的畫在同一層的前面） */
  furniture: PlacedFurniture[]
}

/** 種了東西的花圃 */
export interface Plot {
  /** 種子 id（data/garden.ts 的 SEEDS） */
  seed: string
  /** 澆過幾次水，到 WATER_DAYS 就長好了 */
  water: number
  /** 上次澆水的日期（YYYY-MM-DD，本機日期）；還沒澆過是空字串 */
  last: string
}
export interface GardenState {
  /** 每一格花圃，順序同 data/garden.ts 的 PLOTS；沒種東西是 null */
  plots: (Plot | null)[]
  /** 買過的魚 id */
  fish: string[]
}

/** 寵物小屋裡的寵物；還沒孵蛋時是 null。background、furniture 是「現在這間」的 */
export interface PetState extends RoomContent {
  /** 寵物種類 id（data/petRoom.ts 的 PETS） */
  kind: string
  name: string
  /** 穿戴中的商品 id */
  hat: string | null
  /** 穿著的衣服（每個位置最多一件，位置寫在清單檔） */
  outfits: string[]
  /** 現在在哪一間（v9 起，2026-12-25；以前的小屋就是客廳） */
  room: RoomId
  /** 其他房間的布置；沒布置過的不會有。同一件家具只會在一間 */
  away: Partial<Record<RoomId, RoomContent>>
  /** 花園種了什麼、養了什麼魚（v11 起，2026-12-27）；沒種過也沒買過就沒有 */
  garden?: GardenState
}

/** 家長送的、還沒拆的禮物。同一樣東西只會有一份，所以用 itemId 認 */
export interface Parcel {
  itemId: string
  /** 卡片文字：GIFT_NOTES 的 id */
  note: string
  /** 誰送的：GIFT_SENDERS 的 id；null 是不寫 */
  from: string | null
}

/** 今日任務：練舊的字（複習島或拼字大挑戰）、寵物考考你、玩一關 */
export const TASK_IDS = ['review', 'challenge', 'quiz', 'play'] as const
export type TaskId = (typeof TASK_IDS)[number]
export interface DailyState {
  /** 哪一天的任務（YYYY-MM-DD，本機日期） */
  day: string
  tasks: TaskId[]
  /** 做完的 */
  done: TaskId[]
  /** 拿過星星的 */
  got: TaskId[]
  /** 今天考考你答對幾題 */
  quiz: number
  /** 集點卡有幾個章（換日不會歸零） */
  stamps: number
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
  /** 間隔複習排程：schedule[bookId][wordId]（v5 起） */
  schedule: Record<string, ReviewSchedule>
  /** 領過的禮物 id（data/gifts.ts；v7 起，2026-12-24） */
  gifts: string[]
  /** 拿過的閃亮貼紙：shiny[bookId] 是單字 id，拿到就不收回（v8 起，2026-12-25） */
  shiny: Record<string, string[]>
  /** 家長送的、還沒拆的禮物，先送的先拆（v10 起，2026-12-26） */
  parcels: Parcel[]
  /** 今日任務和集點卡（v12 起，2026-12-27）；還沒出過任務是 null */
  daily: DailyState | null
  /** 打贏過的魔王：bosses[bookId] 是第幾隻，從 0 起算（v13 起，2026-12-27） */
  bosses: Record<string, number[]>
  /** 練習過的日期，舊的在前，只留最近的（lib/study.ts；v14 起，2026-12-27） */
  days: string[]
  /** 每個字答錯過幾輪：misses[bookId][wordId]（v14 起） */
  misses: Record<string, Record<string, number>>
}

export function emptyProgress(): ProgressData {
  return {
    version: VERSION,
    books: {},
    muted: false,
    wallet: 0,
    earned: 0,
    owned: [],
    pet: null,
    schedule: {},
    gifts: [],
    shiny: {},
    parcels: [],
    daily: null,
    bosses: {},
    days: [],
    misses: {},
  }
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
  const rooms = isRecord(raw.away) ? raw.away : {}
  // 不知道在哪一間（舊格式、壞掉）：當作 away 裡沒有的那一間，才不會蓋掉別間的布置。舊格式就是客廳
  const room = isRoomId(raw.room)
    ? raw.room
    : (ROOM_IDS.find((id) => !isRecord(rooms[id])) ?? 'living')
  const furniture = migrateFurniture(raw.furniture)
  // 同一件家具只留一個：現在這間的優先
  const placed = new Set(furniture.map((f) => f.id))
  const away: PetState['away'] = {}
  for (const id of ROOM_IDS) {
    const r = rooms[id]
    if (id === room || !isRecord(r)) continue
    const kept = migrateFurniture(r.furniture).filter((f) => !placed.has(f.id))
    kept.forEach((f) => placed.add(f.id))
    away[id] = { background: idOrNull(r.background), furniture: kept }
  }
  const garden = migrateGarden(raw.garden)
  return {
    kind: raw.kind,
    name,
    hat: idOrNull(raw.hat),
    // v2 只有一件 outfit；v3 起是 outfits
    outfits: Array.isArray(raw.outfits)
      ? strings(raw.outfits)
      : [idOrNull(raw.outfit)].filter((x): x is string => !!x),
    background: idOrNull(raw.background),
    furniture,
    room,
    away,
    ...(garden ? { garden } : {}),
  }
}

/** 認不得的種子和魚丟掉；整個都是空的就不存 */
function migrateGarden(raw: unknown): GardenState | null {
  if (!isRecord(raw)) return null
  const list: unknown[] = Array.isArray(raw.plots) ? raw.plots : []
  const plots = PLOTS.map((_, i): Plot | null => {
    const p = list[i]
    if (!isRecord(p) || typeof p.seed !== 'string' || !getSeed(p.seed)) return null
    return {
      seed: p.seed,
      water: Math.min(WATER_DAYS, count(p.water) ?? 0),
      last: typeof p.last === 'string' && DAY_KEY.test(p.last) ? p.last : '',
    }
  })
  const fish = strings(raw.fish).filter((id) => getFish(id))
  return fish.length || plots.some(Boolean) ? { plots, fish } : null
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
  // v4 以前沒有排程：留空，由 progress store 依過關紀錄補排（要用到書的單字表）
  data.schedule = migrateSchedule(raw.schedule)
  data.gifts = strings(raw.gifts)
  // v7 以前沒有閃亮紀錄：留空，由 progress store 依排程補上
  if (isRecord(raw.shiny)) {
    for (const [bookId, ids] of Object.entries(raw.shiny)) {
      if (bookId !== '__proto__') data.shiny[bookId] = strings(ids)
    }
  }
  data.parcels = migrateParcels(raw.parcels)
  data.daily = migrateDaily(raw.daily)
  if (isRecord(raw.bosses)) {
    for (const [bookId, list] of Object.entries(raw.bosses)) {
      if (bookId === '__proto__' || !Array.isArray(list)) continue
      const ok = list.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < 100)
      data.bosses[bookId] = [...new Set(ok)]
    }
  }
  // v13 以前沒有練習日：至少今日任務那天有練過就算
  const d = data.daily
  data.days = Array.isArray(raw.days)
    ? strings(raw.days).filter((x) => DAY_KEY.test(x))
    : d && (d.done.length > 0 || d.quiz > 0)
      ? [d.day]
      : []
  data.days.sort()
  data.misses = migrateMisses(raw.misses)
  return data
}

function migrateMisses(raw: unknown): ProgressData['misses'] {
  const out: ProgressData['misses'] = {}
  if (!isRecord(raw)) return out
  for (const [bookId, words] of Object.entries(raw)) {
    if (!isRecord(words) || bookId === '__proto__') continue
    const book: Record<string, number> = {}
    for (const [id, v] of Object.entries(words)) {
      const n = count(v)
      if (n && id !== '__proto__') book[id] = n
    }
    out[bookId] = book
  }
  return out
}

function migrateDaily(raw: unknown): DailyState | null {
  if (!isRecord(raw) || typeof raw.day !== 'string' || !DAY_KEY.test(raw.day)) return null
  const pick = (v: unknown, from: readonly TaskId[]) => from.filter((t) => strings(v).includes(t))
  const tasks = pick(raw.tasks, TASK_IDS)
  if (!tasks.length) return null
  const done = pick(raw.done, tasks)
  return {
    day: raw.day,
    tasks,
    done,
    got: pick(raw.got, done),
    quiz: Math.min(3, count(raw.quiz) ?? 0),
    stamps: count(raw.stamps) ?? 0,
  }
}

/** 商品不在了的丟掉；卡片文字認不得就用預設的 */
function migrateParcels(raw: unknown): Parcel[] {
  if (!Array.isArray(raw)) return []
  const out: Parcel[] = []
  for (const p of raw) {
    if (!isRecord(p) || typeof p.itemId !== 'string' || !getItem(p.itemId)) continue
    if (out.some((x) => x.itemId === p.itemId)) continue
    out.push({
      itemId: p.itemId,
      note: (GIFT_NOTES.find((n) => n.id === p.note) ?? GIFT_NOTES[0]!).id,
      from: GIFT_SENDERS.find((s) => s.id === p.from)?.id ?? null,
    })
  }
  return out
}

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

function migrateSchedule(raw: unknown): Record<string, ReviewSchedule> {
  const out: Record<string, ReviewSchedule> = {}
  if (!isRecord(raw)) return out
  for (const [bookId, words] of Object.entries(raw)) {
    if (!isRecord(words) || bookId === '__proto__') continue
    const book: ReviewSchedule = {}
    for (const [wordId, e] of Object.entries(words)) {
      if (!isRecord(e) || wordId === '__proto__') continue
      const step = count(e.step)
      if (step === undefined) continue
      if (step >= REVIEW_INTERVALS.length) book[wordId] = { step: REVIEW_INTERVALS.length, due: '' }
      else if (typeof e.due === 'string' && DAY_KEY.test(e.due)) book[wordId] = { step, due: e.due }
    }
    out[bookId] = book
  }
  return out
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
      if (rec.crown === true) out[unitId].crown = true
      if (rec.paired === true) out[unitId].paired = true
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
