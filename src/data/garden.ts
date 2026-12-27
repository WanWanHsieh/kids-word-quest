import type { FurnitureItem } from '@/types/pet'

/**
 * 花園（2026-12-27 使用者要求）：6 格花圃和一個魚池，位置固定，不能搬也不能買。
 * id 會存進進度和參觀連結，不要改；只能用小寫、數字和 -。
 * 新的種子要另外畫：平面 components/pet/garden/GardenArt.vue、立體 room3d/garden.ts
 */
interface GardenThing {
  id: string
  /** 念的英文 */
  en: string
  name: string
  zy: string
  /** 要幾顆星 */
  price: number
}
export interface Seed extends GardenThing {
  icon: string
}
export type Fish = GardenThing

export const SEEDS: readonly Seed[] = [
  { id: 'tulip', en: 'tulip', name: '鬱金香', zy: 'ㄩˋ ㄐㄧㄣ ㄒㄧㄤ', price: 3, icon: '🌷' },
  {
    id: 'sunflower',
    en: 'sunflower',
    name: '向日葵',
    zy: 'ㄒㄧㄤˋ ㄖˋ ㄎㄨㄟˊ',
    price: 4,
    icon: '🌻',
  },
  { id: 'rose', en: 'rose', name: '玫瑰', zy: 'ㄇㄟˊ ㄍㄨㄟ', price: 5, icon: '🌹' },
  { id: 'strawberry', en: 'strawberry', name: '草莓', zy: 'ㄘㄠˇ ㄇㄟˊ', price: 5, icon: '🍓' },
  { id: 'tomato', en: 'tomato', name: '番茄', zy: 'ㄈㄢ ㄑㄧㄝˊ', price: 6, icon: '🍅' },
  { id: 'pumpkin', en: 'pumpkin', name: '南瓜', zy: 'ㄋㄢˊ ㄍㄨㄚ', price: 8, icon: '🎃' },
]
export const getSeed = (id: string | undefined): Seed | undefined => SEEDS.find((s) => s.id === id)

export const FISHES: readonly Fish[] = [
  { id: 'goldfish', en: 'goldfish', name: '金魚', zy: 'ㄐㄧㄣ ㄩˊ', price: 5 },
  { id: 'koi', en: 'koi', name: '錦鯉', zy: 'ㄐㄧㄣˇ ㄌㄧˇ', price: 8 },
  { id: 'catfish', en: 'catfish', name: '鯰魚', zy: 'ㄋㄧㄢˊ ㄩˊ', price: 10 },
  { id: 'angelfish', en: 'angelfish', name: '神仙魚', zy: 'ㄕㄣˊ ㄒㄧㄢ ㄩˊ', price: 15 },
]
export const getFish = (id: string | undefined): Fish | undefined => FISHES.find((f) => f.id === id)

/** 每天澆一次，澆幾次就長好 */
export const WATER_DAYS = 3

const fixture = (
  id: string,
  art: 'soil' | 'pond',
  names: Pick<FurnitureItem, 'en' | 'name' | 'zy'>,
  box: Pick<FurnitureItem, 'w' | 'h' | 'x' | 'y'>,
): FurnitureItem => ({
  id,
  category: 'furniture',
  ...names,
  price: 0,
  art,
  place: 'floor',
  fixed: true,
  ...box,
})

/** 花圃：前後兩排，一排 3 格；順序就是存檔裡 plots 的順序 */
export const PLOTS: readonly FurnitureItem[] = [0, 1, 2, 3, 4, 5].map((i) =>
  fixture(
    `plot-${i + 1}`,
    'soil',
    { en: 'soil', name: '泥土', zy: 'ㄋㄧˊ ㄊㄨˇ' },
    { w: 22, h: 26, x: 22 + (i % 3) * 13, y: i < 3 ? 65 : 83 },
  ),
)
export const POND = fixture(
  'pond',
  'pond',
  { en: 'pond', name: '魚池', zy: 'ㄩˊ ㄔˊ' },
  { w: 62, h: 30, x: 76, y: 82 },
)
