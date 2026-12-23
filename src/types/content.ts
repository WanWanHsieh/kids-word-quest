/** 手寫 SVG 插圖的代號；新增插圖＝在 components/art/ 加元件並登記到 artRegistry */
export type ArtId = 'pencil-case' | 'eraser'

/** 單字的圖：emoji、色塊、數量點點、手寫 SVG */
export type Picture =
  | { kind: 'emoji'; char: string }
  | { kind: 'color'; hex: string }
  | { kind: 'count'; n: number }
  /** 星期幾的月曆頁：1＝星期一 … 7＝星期天 */
  | { kind: 'weekday'; n: number }
  | { kind: 'art'; id: ArtId }

export interface Word {
  /** 書內唯一，用於進度紀錄與選項比對 */
  id: string
  /** 朗讀與主要顯示的英文 */
  en: string
  /** 另一種寫法（如 mum、grandma），顯示在括號內 */
  alt?: string
  /** KK 音標（不含方括號） */
  kk: string
  /** 中文意思 */
  zh: string
  /** 中文每個漢字一組注音，空白分隔；標點不佔位 */
  zy: string
  /** 補充說明，例如「複數」「英式／美式用法」 */
  note?: string
  /** 例句 */
  ex: string
  pic: Picture
}

export interface Unit {
  /** 書內唯一，例如 day-1 */
  id: string
  /** 地圖上顯示的編號，例如 "1"；可跳號（書上沒有 Day 11） */
  label: string
  words: readonly Word[]
  /** 只當干擾選項、不出題的字（複習島字太少時補的） */
  extras?: readonly Word[]
  /** 只用指定的玩法；省略＝所有單字數足夠的玩法 */
  games?: readonly string[]
}

export interface Book {
  id: string
  title: string
  /** 書的封面 emoji，書架上顯示 */
  cover: string
  units: readonly Unit[]
}
