import { defineStore } from 'pinia'
import { ref } from 'vue'

/** 正在玩的這一關：要依序玩哪些玩法、累積答錯的字 */
export const useSessionStore = defineStore('session', () => {
  const bookId = ref('')
  const unitId = ref('')
  const queue = ref<string[]>([])
  const mistakes = ref<string[]>([])
  /** 這一關的過關已經記錄過（按上一頁回到獎勵畫面時不重複記） */
  const recorded = ref(false)

  function start(book: string, unit: string, games: readonly string[]): void {
    bookId.value = book
    unitId.value = unit
    queue.value = [...games]
    mistakes.value = []
    recorded.value = false
  }

  /** 交出一個玩法的結果，回傳下一個玩法 id；沒有了就回傳 undefined */
  function finishGame(gameId: string, missed: readonly string[]): string | undefined {
    mistakes.value = [...new Set([...mistakes.value, ...missed])]
    const i = queue.value.indexOf(gameId)
    return i >= 0 ? queue.value[i + 1] : undefined
  }

  return { bookId, unitId, queue, mistakes, recorded, start, finishGame }
})
