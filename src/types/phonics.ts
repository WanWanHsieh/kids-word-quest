import type { SOUNDS } from '@/data/phonics/sounds'

/** 音的代號（見 data/phonics/sounds.ts） */
export type SoundId = keyof typeof SOUNDS

/** 單字拆開後的一格：一個或一組字母，念一個音；sound 為 null 表示不發音（例如字尾的 e） */
export interface PhonicsPart {
  letters: string
  sound: SoundId | null
}

/** 一個單字的拆法：每個英文字一組格子；'sight' 表示不照規則念、要整個記 */
export type WordPhonics = readonly (readonly PhonicsPart[])[] | 'sight'
