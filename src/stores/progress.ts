import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { Book } from '@/types/content'
import {
  loadProgress,
  saveProgress,
  type Parcel,
  type Plot,
  type DailyState,
  type ProgressData,
  type TaskId,
  type UnitRecord,
} from '@/lib/progressStorage'
import {
  addStars,
  adjustStars,
  buyItem,
  clearReward,
  equip,
  moveFurniture,
  goRoom,
  hatchPet,
  type BuyResult,
  type Spot,
} from '@/lib/petRoom'
import { buyFish, plantSeed, waterPlot } from '@/lib/garden'
import { claimTask, noteDone, openBox, syncDaily } from '@/lib/daily'
import { noteDay, noteMisses } from '@/lib/study'
import { bookDollId, BOSS_STARS, bossCount, bossReady, bossUnits } from '@/lib/boss'
import { getItem } from '@/data/petRoom'
import { claimGift, sendParcel, takeBackParcel } from '@/lib/gifts'
import type { Gift } from '@/data/gifts'
import { CHALLENGE_STARS } from '@/lib/challenge'
import { PAIR_STARS } from '@/lib/pairs'
import { useParentStore } from './parent'
import type { RoomId, ShopItem } from '@/types/pet'
import { applyReview, dayKey, pendingReview, seedSchedule, type ReviewOutcome } from '@/lib/review'
import { keepShiny } from '@/lib/stickers'
import { getBook, getBooks } from '@/data/books'
import type { ReviewSchedule } from '@/lib/progressStorage'

/** 複習完給幾顆星（給少一點，免得故意答錯來刷星星） */
export const REVIEW_STARS = 1

export type UnitState = 'done' | 'current' | 'locked'

/** 依進度算出每個單元的狀態：過關的、第一個沒過關的（目前）、其餘上鎖 */
export function unitStates(book: Book, records: Record<string, UnitRecord> = {}): UnitState[] {
  let currentGiven = false
  return book.units.map((u) => {
    if ((records[u.id]?.stars ?? 0) > 0) return 'done'
    if (!currentGiven) {
      currentGiven = true
      return 'current'
    }
    return 'locked'
  })
}

export const useProgressStore = defineStore('progress', () => {
  const data = ref(loadProgress())

  /** 這本書的間隔複習排程（只讀；畫面的 computed 會呼叫，不能在這裡改資料） */
  function scheduleOf(bookId: string): ReviewSchedule {
    return data.value.schedule[bookId] ?? {}
  }
  /** 要改排程時用：沒有就建一個 */
  function scheduleFor(bookId: string): ReviewSchedule {
    return (data.value.schedule[bookId] ??= {})
  }
  /** 拿過的閃亮貼紙（只讀） */
  function shinyOf(bookId: string): readonly string[] {
    return data.value.shiny[bookId] ?? []
  }
  function saveShiny(bookId: string): void {
    keepShiny(scheduleOf(bookId), (data.value.shiny[bookId] ??= []))
  }
  /** 打開或還原備份時：過關的字還沒排複習的補排，已經閃亮的補記（舊紀錄都沒有） */
  function seedAll(): void {
    for (const b of getBooks()) {
      seedSchedule(b, recordsOf(b.id), scheduleFor(b.id))
      saveShiny(b.id)
    }
  }

  watch(data, (v) => saveProgress(v), { deep: true })
  // 補排程要在 watch 之後，才會存起來（不然每天打開都重排到「明天」，永遠不會到期）
  seedAll()

  function recordsOf(bookId: string): Record<string, UnitRecord> {
    return data.value.books[bookId] ?? {}
  }

  /** 今日任務；換日了就出新的 */
  function today(): DailyState {
    const day = dayKey()
    return syncDaily(data.value, day, () => {
      const books = getBooks()
      const cleared = books.some((b) => Object.values(recordsOf(b.id)).some((r) => r.stars > 0))
      return {
        review: books.some(
          (b) => pendingReview(b, recordsOf(b.id), scheduleOf(b.id), day).length > 0,
        ),
        challenge: cleared,
        quiz: cleared && !!data.value.pet,
      }
    })
  }
  /** 做了一件事：算進今日任務，也記下今天練過 */
  function did(what: 'practice' | 'quiz' | 'play'): void {
    noteDone(today(), what)
    noteDay(data.value)
  }
  /** 寵物考考你答對一題 */
  function noteQuiz(): void {
    did('quiz')
  }
  /** 拿任務的星星；回傳拿到幾顆 */
  function claimDaily(t: TaskId): number {
    return claimTask(data.value, t)
  }
  function openDailyBox(): number {
    return openBox(data.value)
  }

  function totalStars(bookId: string): number {
    return Object.values(recordsOf(bookId)).reduce((sum, r) => sum + r.stars, 0)
  }

  /**
   * 過關：單元固定記 3 顆星（地圖的總星數）；錯過的字累積起來給之後的複習關。
   * 錢包另外加：第一次 3 顆、重玩 1 顆。回傳這次加了幾顆。
   */
  function completeUnit(bookId: string, unitId: string, mistakes: readonly string[]): number {
    // 先出今天的任務，再改紀錄（不然會拿改過的紀錄決定出什麼）
    did('play')
    noteMisses(data.value, bookId, mistakes)
    const book = (data.value.books[bookId] ??= {})
    const prev = book[unitId]
    const gained = clearReward(prev?.stars)
    book[unitId] = {
      stars: 3,
      mistakes: [...new Set([...(prev?.mistakes ?? []), ...mistakes])],
      plays: (prev?.plays ?? 0) + 1,
      // 重玩不能把 👑 洗掉（不然可以一直重刷挑戰的星星）
      ...(prev?.crown ? { crown: true as const } : {}),
      ...(prev?.paired ? { paired: true as const } : {}),
    }
    addStars(data.value, gained)
    // 第一次過這關：算進家長模式的「今天過了幾關」
    if (!(prev?.stars ?? 0)) useParentStore().noteClear()
    const b = getBook(bookId)
    if (b) seedSchedule(b, book, scheduleFor(bookId))
    return gained
  }

  /** 複習島結束：練過且沒答錯的字離開錯字清單，給 REVIEW_STARS 顆星 */
  function completeReview(
    bookId: string,
    practiced: readonly string[],
    missed: readonly string[],
  ): ReviewOutcome {
    did('practice')
    noteMisses(data.value, bookId, missed)
    const out = applyReview(
      (data.value.books[bookId] ??= {}),
      practiced,
      missed,
      scheduleFor(bookId),
    )
    saveShiny(bookId)
    addStars(data.value, REVIEW_STARS)
    return out
  }

  /**
   * 困難拼字挑戰結束：拼不出來的字進錯字清單（之後在複習島先出）。
   * 全部拼對、而且這關還沒有 👑 才給 👑 和 CHALLENGE_STARS 顆星（重刷不會再給）。
   * 回傳這次加了幾顆星
   */
  function completeChallenge(bookId: string, unitId: string, missed: readonly string[]): number {
    const rec = data.value.books[bookId]?.[unitId]
    if (!rec || rec.stars <= 0) return 0
    did('practice')
    noteMisses(data.value, bookId, missed)
    if (missed.length > 0) {
      rec.mistakes = [...new Set([...rec.mistakes, ...missed])]
      return 0
    }
    if (rec.crown) return 0
    rec.crown = true
    addStars(data.value, CHALLENGE_STARS)
    return CHALLENGE_STARS
  }

  /** 翻牌配對全部找到。這關第一次完成才給星星；回傳這次加了幾顆 */
  function completePairs(bookId: string, unitId: string): number {
    const rec = data.value.books[bookId]?.[unitId]
    if (!rec || rec.stars <= 0) return 0
    did('play')
    if (rec.paired) return 0
    rec.paired = true
    addStars(data.value, PAIR_STARS)
    return PAIR_STARS
  }

  /**
   * 打贏第 n 隻魔王。第一次給 BOSS_STARS 顆星；整本書的魔王都打贏就送娃娃（放進包包）。
   * 答錯的字進錯字清單。回傳這次拿到什麼
   */
  function beatBoss(
    bookId: string,
    n: number,
    missed: readonly string[],
  ): { stars: number; doll: ShopItem | null } {
    const none = { stars: 0, doll: null }
    const b = getBook(bookId)
    if (!b || !bossReady(b, recordsOf(bookId), n)) return none
    did('play')
    noteMisses(data.value, bookId, missed)
    for (const u of bossUnits(b, n)) {
      const rec = data.value.books[bookId]![u.id]!
      const wrong = u.words.filter((w) => missed.includes(w.id)).map((w) => w.id)
      rec.mistakes = [...new Set([...rec.mistakes, ...wrong])]
    }
    const beaten = (data.value.bosses[bookId] ??= [])
    if (beaten.includes(n)) return none
    beaten.push(n)
    addStars(data.value, BOSS_STARS)
    const doll = getItem(bookDollId(b))
    if (!doll || beaten.length < bossCount(b) || data.value.owned.includes(doll.id))
      return { stars: BOSS_STARS, doll: null }
    data.value.owned.push(doll.id)
    return { stars: BOSS_STARS, doll }
  }

  /** 家長模式加減星星；回傳實際變了幾顆 */
  function adjustWallet(n: number): number {
    return adjustStars(data.value, n)
  }

  function buy(item: ShopItem): BuyResult {
    return buyItem(data.value, item)
  }

  function hatch(kind: string, name: string, gift?: ShopItem): void {
    hatchPet(data.value, kind, name, gift)
  }

  /** at：家具擺出來時放哪裡（房間 %） */
  function toggleItem(item: ShopItem, at?: Spot): boolean {
    return equip(data.value, item, at)
  }

  /** 收下禮物並擺出來；領過的回傳 false */
  function acceptGift(gift: Gift, at?: Spot): boolean {
    return claimGift(data.value, gift, at)
  }

  /** 家長送禮物；不能送（已經有了、送過了）回傳 false */
  function sendGift(parcel: Parcel): boolean {
    return sendParcel(data.value, parcel)
  }

  function takeBackGift(itemId: string): void {
    takeBackParcel(data.value, itemId)
  }

  /** 小屋換到另一間；已經在那間回傳 false */
  function enterRoom(to: RoomId): boolean {
    return goRoom(data.value, to)
  }

  /** 花園：付星星種下去 */
  function plant(index: number, seedId: string): BuyResult {
    return plantSeed(data.value, index, seedId)
  }
  /** 澆水；今天不能澆回傳 null */
  function water(index: number, today: string): Plot | null {
    return waterPlot(data.value, index, today)
  }
  function addFish(id: string): BuyResult {
    return buyFish(data.value, id)
  }

  /** 拖曳家具放到新位置 */
  function placeFurniture(id: string, x: number, y: number): void {
    moveFurniture(data.value, id, x, y)
  }

  /** 用備份換掉目前的紀錄（備份已經過 migrate 整理） */
  function restore(next: ProgressData): void {
    data.value = next
    seedAll()
  }

  function toggleMuted(): void {
    data.value.muted = !data.value.muted
  }

  return {
    data,
    recordsOf,
    scheduleOf,
    shinyOf,
    totalStars,
    today,
    noteQuiz,
    claimDaily,
    openDailyBox,
    completeUnit,
    completeReview,
    completeChallenge,
    completePairs,
    beatBoss,
    adjustWallet,
    buy,
    hatch,
    toggleItem,
    acceptGift,
    sendGift,
    takeBackGift,
    enterRoom,
    plant,
    water,
    addFish,
    placeFurniture,
    toggleMuted,
    restore,
  }
})
