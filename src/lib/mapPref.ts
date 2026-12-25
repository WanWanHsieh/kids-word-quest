// 地圖和寵物小屋要立體還是平面。每台裝置跑得動的不一樣，所以只存在這台裝置，不跟著備份走。
const KEY = 'kids-word-quest:map'

export type MapMode = '3d' | 'flat'

/** 沒選過就是立體 */
export function loadMapMode(): MapMode {
  try {
    return globalThis.localStorage?.getItem(KEY) === 'flat' ? 'flat' : '3d'
  } catch {
    return '3d'
  }
}

export function saveMapMode(mode: MapMode): void {
  try {
    globalThis.localStorage?.setItem(KEY, mode)
  } catch {
    // 存不了就只在這次有效
  }
}
