import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { ReviewOutcome } from '@/lib/review'

/** 正在玩的這一關：要依序玩哪些玩法、累積答錯的字 */
export const useSessionStore = defineStore('session', () => {
  const bookId = ref('')
  const unitId = ref('')
  const queue = ref<string[]>([])
  const mistakes = ref<string[]>([])
  /** 這一關的過關已經記錄過（按上一頁回到獎勵畫面時不重複記） */
  const recorded = ref(false)
  /** 這一關過關拿到幾顆可用星星（3 或 1） */
  const gained = ref(0)
  /** 複習島這次的結果（學會了／再練練） */
  const review = ref<ReviewOutcome | null>(null)
  /**
   * 從地圖按進複習島的那天（YYYY-MM-DD）。學習卡、遊戲、獎勵都用這天挑字，
   * 玩到跨過午夜也是同一批字（不然沒練到的字會被當成答對往後排）
   */
  const reviewDay = ref('')

  function start(book: string, unit: string, games: readonly string[]): void {
    bookId.value = book
    unitId.value = unit
    queue.value = [...games]
    mistakes.value = []
    recorded.value = false
    gained.value = 0
    review.value = null
  }

  /** 交出一個玩法的結果，回傳下一個玩法 id；沒有了就回傳 undefined */
  function finishGame(gameId: string, missed: readonly string[]): string | undefined {
    mistakes.value = [...new Set([...mistakes.value, ...missed])]
    const i = queue.value.indexOf(gameId)
    return i >= 0 ? queue.value[i + 1] : undefined
  }

  return {
    bookId,
    unitId,
    queue,
    mistakes,
    recorded,
    gained,
    review,
    reviewDay,
    start,
    finishGame,
  }
})
