// 大人在設定選的英文聲音（voiceURI）。
// 每台裝置的聲音不一樣，所以單獨存在這台裝置，不放進進度，也不跟著備份走。
const KEY = 'kids-word-quest:voice'

function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

export function loadVoicePref(): string | null {
  try {
    return storage()?.getItem(KEY) || null
  } catch {
    return null
  }
}

export function saveVoicePref(uri: string | null): void {
  try {
    const s = storage()
    if (!s) return
    if (uri) s.setItem(KEY, uri)
    else s.removeItem(KEY)
  } catch {
    // 存不了就只在這次有效
  }
}
