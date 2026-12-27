import type { Book, MapThemeId } from '@/types/content'

/*
 * 地圖主題（平面和立體共用的天空、平面版的底色和裝飾）。
 * 立體版的島長什麼樣子在 components/map/islandLooks.ts。
 * 加主題：types/content.ts 的 MapThemeId、這裡、islandLooks.ts 三個地方。
 */
export interface MapLook {
  /** 立體地圖背後的天空（CSS 背景） */
  sky: string
  /** 天空裡飄的東西 */
  float: 'cloud' | 'bubble' | 'snow' | 'star'
  /** 平面地圖最下面的地面色（捲到底時露出來的也是它） */
  ground: string
  /** 平面地圖由下往上的漸層 */
  fade: string
  /** 平面地圖的路：路面、路中間的點點 */
  road: string
  dash: string
  /** 平面地圖飄過的雲 */
  cloud: string
  /** 平面地圖路旁的裝飾；要用舊 iPad 也有的 emoji，個數不要是 5 的倍數 */
  decos: readonly string[]
}

export const DEFAULT_THEME: MapThemeId = 'meadow'

export const MAP_LOOKS: Record<MapThemeId, MapLook> = {
  meadow: {
    sky: 'linear-gradient(to bottom, #c8a8f8, #dccbfb 55%, #a6e6f8 100%)',
    float: 'cloud',
    ground: '#c9e08a',
    fade: '#dcd0f6 12%, #c8a8f8 58%, #d8c8f8 100%',
    road: 'var(--surface)',
    dash: 'var(--line)',
    cloud: '☁️',
    decos: ['🌷', '🌳', '🍄', '🦋', '🌻', '🐝', '🌈', '⭐', '🎈', '🍭', '🍩', '🪁'],
  },
  ocean: {
    sky: 'linear-gradient(to bottom, #6fc8f5, #a5e2fa 55%, #56c3ec 100%)',
    float: 'bubble',
    ground: '#f6dba4',
    fade: '#a9e8f2 12%, #6cc6f0 55%, #8fd6f7 100%',
    road: '#fff3d6',
    dash: '#dcb878',
    cloud: '☁️',
    decos: ['🐠', '🐚', '🐙', '⛵', '🐬', '🦀', '🐳', '🐢', '⚓', '🐡', '🌴', '⭐'],
  },
  snow: {
    sky: 'linear-gradient(to bottom, #8fb4e8, #c3dbf6 55%, #a9d3f0 100%)',
    float: 'snow',
    ground: '#f4faff',
    fade: '#dcebfa 12%, #a9c8ee 58%, #c2d8f5 100%',
    road: '#ffffff',
    dash: '#9fc0e2',
    cloud: '☁️',
    decos: ['⛄', '🌲', '❄️', '🐧', '🛷', '🎿', '🦊', '🧤', '⭐', '🎁', '🧣', '🦌'],
  },
  candy: {
    sky: 'linear-gradient(to bottom, #ffb9d8, #ffdcea 55%, #ffc4dc 100%)',
    float: 'cloud',
    ground: '#c9f0dc',
    fade: '#fff0d6 12%, #ffc0da 58%, #ffd9e8 100%',
    road: '#fff8ec',
    dash: '#d9a066',
    cloud: '☁️',
    decos: ['🍭', '🍩', '🍪', '🧁', '🍬', '🍰', '🍫', '🍦', '🍓', '🍮', '🎂', '🍡'],
  },
  space: {
    sky: 'linear-gradient(to bottom, #2c2466, #4a3a96 55%, #6a55b8 100%)',
    float: 'star',
    ground: '#8f7bd6',
    fade: '#6a55b8 12%, #3d3183 58%, #2c2466 100%',
    road: '#efe8ff',
    dash: '#a995e6',
    cloud: '✨',
    decos: ['🚀', '🪐', '🌟', '👽', '🛸', '🌙', '🤖', '🌍', '🌠', '💫', '🔭', '⭐'],
  },
}

/** 這本書的地圖主題；沒指定就用草原 */
export function themeOf(book: Pick<Book, 'map'> | undefined): MapThemeId {
  return book?.map ?? DEFAULT_THEME
}
