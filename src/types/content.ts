/** 手寫 SVG 插圖的代號；新增插圖＝在 components/art/ 加元件並登記到 artRegistry */
export type ArtId =
  | 'pencil-case'
  | 'eraser'
  | 'towel'
  | 'hairdryer'
  | 'comb'
  | 'hairbrush'
  | 'taipei'
  | 'sydney'
  | 'seoul'
  | 'table'
  | 'soda-bottle'
  | 'cola-can'
  | 'under'
  | 'warm'
  | 'cool'
  | 'garage'
  | 'rug'
  | 'fridge'
  | 'wardrobe'
  | 'cupboard'
  | 'nothing'
  | 'ceiling'
  | 'racquet'
  | 'bat'
  | 'mitt'
  | 'all-gone'
  | 'forks'
  | 'plates'
  | 'peas'
  | 'beans'
  | 'yoghurt'
  | 'splits'
  | 'field'
  | 'catch'
  | 'wash-face'
  | 'blocks'
  | 'before'
  | 'after'
  | 'cage'
  | 'chinese'
  | 'japanese'
  | 'stomachache'
  | 'elbow'
  | 'rock'
  | 'action-figure'
  | 'puppet'
  | 'close'
  | 'square'
  | 'thick'
  | 'thin'
  | 'cube'
  | 'tube'
  | 'long'
  | 'short'
  | 'crew'
  | 'fewer'
  | 'uniform'
  | 'hive'
  | 'trousers'
  | 'skirt'
  | 'shorts'
  | 'sweater'
  | 'switch'
  | 'turn-off'
  | 'behind'
  | 'in-front-of'
  | 'between'
  | 'next-to'
  | 'opposite'
  | 'every'
  | 'come'
  | 'plum'
  | 'slide'
  | 'hour'
  | 'quarter'
  | 'half'

/** 國旗（自己畫：Windows 不顯示國旗 emoji） */
export type FlagCode = 'tw' | 'uk' | 'us' | 'au' | 'jp' | 'kr'

/** 單字的圖：emoji、色塊、數量點點、手寫 SVG */
export type Picture =
  | { kind: 'emoji'; char: string }
  | { kind: 'color'; hex: string }
  | { kind: 'count'; n: number }
  /** 大一點的數字，只寫數字不畫點點：60、100、1000 */
  | { kind: 'numeral'; n: number }
  /** 星期幾的月曆頁：1＝星期一 … 7＝星期天 */
  | { kind: 'weekday'; n: number }
  /** 月份的月曆頁：1～12 */
  | { kind: 'month'; n: number }
  /** 第幾名的獎牌：1＝第一 */
  | { kind: 'ordinal'; n: number }
  | { kind: 'flag'; code: FlagCode }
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
  /** 例句的中文與注音；沒有就不顯示翻譯 */
  exZh?: { zh: string; zy: string }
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

/** 地圖的主題；每本書可以不一樣 */
export type MapThemeId = 'meadow' | 'ocean' | 'snow' | 'candy' | 'space'

export interface Book {
  id: string
  title: string
  /** 書的封面 emoji，書架上顯示 */
  cover: string
  /** 地圖主題；省略＝草原 */
  map?: MapThemeId
  units: readonly Unit[]
}
