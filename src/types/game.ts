import type { Component } from 'vue'
import type { Word } from './content'

export type SpeechStatus = 'checking' | 'available' | 'unavailable'

/** 每個玩法拿到的輸入：這一關的單字 */
export interface GameProps {
  words: readonly Word[]
  /** 只當干擾選項、不出題的字（可不理會） */
  extras?: readonly Word[]
}

/** 玩法結束時回報：答對題數、答錯過的單字 id（之後做複習關用） */
export interface GameResult {
  total: number
  mistakes: string[]
}

/**
 * 玩法登記資料。新增玩法＝在 games/<id>/ 放元件與 index.ts，再到 games/index.ts 加一行。
 * 元件接收 GameProps，結束時 emit('finish', GameResult)。
 */
export interface GameDefinition {
  id: string
  name: string
  icon: string
  /** 至少需要幾個單字才能玩 */
  minWords: number
  /** 需要瀏覽器英文語音 */
  requiresSpeech: boolean
  /** 複習島不玩這個 */
  skipReview?: boolean
  load: () => Promise<Component | { default: Component }>
}
