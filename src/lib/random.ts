/** 回傳 [0, 1) 的亂數產生器，可注入以便測試 */
export type Rng = () => number

/** Fisher-Yates 洗牌；回傳新陣列，不改動原陣列 */
export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const a = result[i] as T
    result[i] = result[j] as T
    result[j] = a
  }
  return result
}

/** 不重複抽 n 個；n 超過長度時回傳全部（已洗牌），n ≤ 0 回傳空陣列 */
export function sample<T>(items: readonly T[], n: number, rng: Rng = Math.random): T[] {
  if (!(n > 0)) return []
  return shuffle(items, rng).slice(0, Math.floor(n))
}

/** 可重現的種子亂數（mulberry32），測試與固定抽題用 */
export function createSeededRng(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
