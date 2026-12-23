import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { Book } from '@/types/content'
import {
  loadProgress,
  saveProgress,
  type ProgressData,
  type UnitRecord,
} from '@/lib/progressStorage'
import {
  addStars,
  buyItem,
  clearReward,
  equip,
  moveFurniture,
  hatchPet,
  type BuyResult,
  type Spot,
} from '@/lib/petRoom'
import type { ShopItem } from '@/types/pet'
import { applyReview, type ReviewOutcome } from '@/lib/review'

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

  watch(data, (v) => saveProgress(v), { deep: true })

  function recordsOf(bookId: string): Record<string, UnitRecord> {
    return data.value.books[bookId] ?? {}
  }

  function totalStars(bookId: string): number {
    return Object.values(recordsOf(bookId)).reduce((sum, r) => sum + r.stars, 0)
  }

  /**
   * 過關：單元固定記 3 顆星（地圖的總星數）；錯過的字累積起來給之後的複習關。
   * 錢包另外加：第一次 3 顆、重玩 1 顆。回傳這次加了幾顆。
   */
  function completeUnit(bookId: string, unitId: string, mistakes: readonly string[]): number {
    const book = (data.value.books[bookId] ??= {})
    const prev = book[unitId]
    const gained = clearReward(prev?.stars)
    book[unitId] = {
      stars: 3,
      mistakes: [...new Set([...(prev?.mistakes ?? []), ...mistakes])],
      plays: (prev?.plays ?? 0) + 1,
    }
    addStars(data.value, gained)
    return gained
  }

  /** 複習島結束：練過且沒答錯的字離開錯字清單，給 REVIEW_STARS 顆星 */
  function completeReview(
    bookId: string,
    practiced: readonly string[],
    missed: readonly string[],
  ): ReviewOutcome {
    const out = applyReview((data.value.books[bookId] ??= {}), practiced, missed)
    addStars(data.value, REVIEW_STARS)
    return out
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

  /** 拖曳家具放到新位置 */
  function placeFurniture(id: string, x: number, y: number): void {
    moveFurniture(data.value, id, x, y)
  }

  /** 用備份換掉目前的紀錄（備份已經過 migrate 整理） */
  function restore(next: ProgressData): void {
    data.value = next
  }

  function toggleMuted(): void {
    data.value.muted = !data.value.muted
  }

  return {
    data,
    recordsOf,
    totalStars,
    completeUnit,
    completeReview,
    buy,
    hatch,
    toggleItem,
    placeFurniture,
    toggleMuted,
    restore,
  }
})
