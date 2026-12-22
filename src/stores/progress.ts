import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { Book } from '@/types/content'
import { loadProgress, saveProgress, type UnitRecord } from '@/lib/progressStorage'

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

  /** 過關：固定給 3 顆星；錯過的字累積起來給之後的複習關 */
  function completeUnit(bookId: string, unitId: string, mistakes: readonly string[]): void {
    const book = (data.value.books[bookId] ??= {})
    const prev = book[unitId]
    book[unitId] = {
      stars: 3,
      mistakes: [...new Set([...(prev?.mistakes ?? []), ...mistakes])],
      plays: (prev?.plays ?? 0) + 1,
    }
  }

  function toggleMuted(): void {
    data.value.muted = !data.value.muted
  }

  return { data, recordsOf, totalStars, completeUnit, toggleMuted }
})
