import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { Book } from '@/types/content'
import { loadProgress, saveProgress, type UnitRecord } from '@/lib/progressStorage'
import {
  addStars,
  buyItem,
  clearReward,
  equip,
  moveFurniture,
  hatchPet,
  type BuyResult,
} from '@/lib/petRoom'
import type { ShopItem } from '@/types/pet'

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

  function buy(item: ShopItem): BuyResult {
    return buyItem(data.value, item)
  }

  function hatch(kind: string, name: string, gift?: ShopItem): void {
    hatchPet(data.value, kind, name, gift)
  }

  /** at：家具第一次擺出來時放在哪附近（房間寬度 %） */
  function toggleItem(item: ShopItem, at?: { x: number }): boolean {
    return equip(data.value, item, at)
  }

  /** 拖曳家具放到新位置 */
  function placeFurniture(id: string, x: number, y: number): void {
    moveFurniture(data.value, id, x, y)
  }

  function toggleMuted(): void {
    data.value.muted = !data.value.muted
  }

  return {
    data,
    recordsOf,
    totalStars,
    completeUnit,
    buy,
    hatch,
    toggleItem,
    placeFurniture,
    toggleMuted,
  }
})
