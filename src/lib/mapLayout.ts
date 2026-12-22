import { createSeededRng } from './random'

export const NODE_GAP = 120
export const MAP_PAD_BOTTOM = 140
export const MAP_PAD_TOP = 100

export interface Point {
  x: number
  y: number
}

/** 地圖高度：關卡數決定，第 1 關在最下面 */
export function mapHeight(count: number): number {
  return MAP_PAD_BOTTOM + MAP_PAD_TOP + Math.max(count - 1, 0) * NODE_GAP
}

/** 第 i 個關卡（從 0 起算）的位置：左右蛇行往上 */
export function nodePoint(i: number, width: number, count: number): Point {
  return {
    x: width * (0.5 + 0.26 * Math.sin(i * 0.95)),
    y: mapHeight(count) - MAP_PAD_BOTTOM - i * NODE_GAP,
  }
}

/** 通過各點的平滑曲線（SVG path） */
export function smoothPath(points: readonly Point[]): string {
  const first = points[0]
  if (!first) return ''
  let d = `M${first.x} ${first.y}`
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!
    const b = points[i]!
    d += ` Q${a.x} ${a.y} ${(a.x + b.x) / 2} ${(a.y + b.y) / 2}`
  }
  const last = points[points.length - 1]!
  return `${d} L${last.x} ${last.y}`
}

const DECOS = ['🌷', '🌳', '🍄', '🦋', '🌻', '🐝', '🌈', '⭐', '🎈', '🍭', '🍩', '🪁']

export interface Deco {
  char: string
  leftPct: number
  top: number
  delay: number
}

/** 路兩旁的裝飾；固定種子，每次重畫位置都一樣 */
export function decorations(height: number): Deco[] {
  const rng = createSeededRng(7)
  const out: Deco[] = []
  for (let k = 0, y = height - 90; y > 40; k++, y -= 88) {
    const left = k % 2 === 0
    out.push({
      char: DECOS[(k * 5) % DECOS.length]!,
      leftPct: left ? 3 + rng() * 8 : 80 + rng() * 8,
      top: y,
      delay: -rng() * 3,
    })
  }
  return out
}
