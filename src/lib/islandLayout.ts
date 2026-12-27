/**
 * 3D 小島的排版：關卡沿著三層小島往上繞，第 1 關在最下層。
 * 只算位置，不碰 three.js，方便測試。
 */
export interface Tier {
  /** 山路的半徑 */
  road: number
  /** 這一層的外緣半徑 */
  outer: number
  /** 地面高度 */
  y: number
  /** 兩關之間最寬的角度（弧度） */
  step: number
  /** 這一層的關卡數（20 關時） */
  size: number
}

export const TIERS: readonly Tier[] = [
  { road: 6.2, outer: 7.2, y: 0.7, step: 0.56, size: 9 },
  { road: 4, outer: 5, y: 1.7, step: 0.8, size: 7 },
  { road: 1.95, outer: 2.8, y: 2.7, step: 1.4, size: 4 },
]
/** 同一層最多繞這麼多（弧度），頭尾才不會疊在一起 */
export const MAX_SPAN = 5.2
/** 換到上一層時轉的角度 */
const CLIMB = 0.7

export interface Spot {
  /** 角度一路累加、不繞回 0，鏡頭才不會往回轉 */
  angle: number
  r: number
  y: number
  tier: number
}

/** 每一層各放幾關 */
export function splitTiers(count: number): number[] {
  const n = Math.max(0, Math.floor(count))
  const [a, b, c] = TIERS.map((t) => t.size) as [number, number, number]
  const total = a + b + c
  if (n <= total) {
    const low = Math.min(n, a)
    const mid = Math.min(n - low, b)
    return [low, mid, n - low - mid]
  }
  const low = Math.round((n * a) / total)
  const mid = Math.round((n * b) / total)
  return [low, mid, n - low - mid]
}

export function islandLayout(count: number): Spot[] {
  const out: Spot[] = []
  let angle = 0
  splitTiers(count).forEach((k, tier) => {
    const t = TIERS[tier]!
    const step = k > 1 ? Math.min(t.step, MAX_SPAN / (k - 1)) : 0
    for (let j = 0; j < k; j++) {
      if (out.length > 0) angle += j === 0 ? CLIMB : step
      out.push({ angle, r: t.road, y: t.y, tier })
    }
  })
  return out
}

/** 山路上的任一點：1.5 是第 2、3 關的中間（從 0 起算） */
export function spotAt(spots: readonly Spot[], p: number): Spot {
  const last = spots.length - 1
  if (last < 0) return { angle: 0, r: TIERS[0]!.road, y: TIERS[0]!.y, tier: 0 }
  const q = Math.min(last, Math.max(0, p))
  const a = spots[Math.floor(q)]!
  const b = spots[Math.ceil(q)]!
  const t = q - Math.floor(q)
  const mix = (m: number, n: number) => m + (n - m) * t
  return {
    angle: mix(a.angle, b.angle),
    r: mix(a.r, b.r),
    y: mix(a.y, b.y),
    tier: t < 0.5 ? a.tier : b.tier,
  }
}

/** 立體地圖上魔王站的地方：第 after 關和下一關中間、靠外側；最後一關就站在旁邊 */
export function bossSpot(spots: readonly Spot[], after: number): Spot {
  const a = spots[after] ?? spotAt(spots, after)
  const next = spots[after + 1]
  const angle = next && next.tier === a.tier ? (a.angle + next.angle) / 2 : a.angle + 1.6 / a.r
  return { ...a, angle, r: a.r + 0.62 }
}

/** 兩個角度差多少（0～π）：太大就是在山的背面，看不到 */
export function facingGap(a: number, b: number): number {
  const d = Math.abs(a - b) % (Math.PI * 2)
  return d > Math.PI ? Math.PI * 2 - d : d
}
