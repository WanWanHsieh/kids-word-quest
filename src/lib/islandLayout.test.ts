import { describe, expect, it } from 'vitest'
import { getBooks } from '@/data/books'
import {
  bossSpot,
  facingGap,
  islandLayout,
  MAX_SPAN,
  splitTiers,
  spotAt,
  TIERS,
} from './islandLayout'

const PAD = 0.62
const xz = (s: { angle: number; r: number }) => [Math.sin(s.angle) * s.r, Math.cos(s.angle) * s.r]

describe('islandLayout', () => {
  it('每一層的關卡數加起來等於總數', () => {
    for (let n = 0; n <= 40; n++) {
      const parts = splitTiers(n)
      expect(parts.reduce((a, b) => a + b, 0)).toBe(n)
      expect(parts.every((k) => k >= 0)).toBe(true)
      expect(islandLayout(n)).toHaveLength(n)
    }
  })

  it('登記的每本書，任兩關的底座都不會疊在一起', () => {
    for (const count of new Set(getBooks().map((b) => b.units.length))) {
      const spots = islandLayout(count)
      spots.forEach((a, i) =>
        spots.slice(i + 1).forEach((b) => {
          const [ax, az] = xz(a) as [number, number]
          const [bx, bz] = xz(b) as [number, number]
          expect(Math.hypot(ax - bx, az - bz)).toBeGreaterThan(PAD * 2)
        }),
      )
    }
  })

  it('越後面的關卡越高、角度一路往前，同一層不會繞超過一圈', () => {
    const spots = islandLayout(20)
    for (let i = 1; i < spots.length; i++) {
      expect(spots[i]!.angle).toBeGreaterThan(spots[i - 1]!.angle)
      expect(spots[i]!.y).toBeGreaterThanOrEqual(spots[i - 1]!.y)
    }
    TIERS.forEach((_, tier) => {
      const on = spots.filter((s) => s.tier === tier)
      expect(on[on.length - 1]!.angle - on[0]!.angle).toBeLessThanOrEqual(MAX_SPAN + 1e-9)
    })
  })

  it('山路上的點：整數就是那一關，超出範圍停在頭尾', () => {
    const spots = islandLayout(20)
    expect(spotAt(spots, 3)).toEqual(spots[3])
    expect(spotAt(spots, -5)).toEqual(spots[0])
    expect(spotAt(spots, 99)).toEqual(spots[19])
    expect(spotAt(spots, 0.5).angle).toBeCloseTo((spots[0]!.angle + spots[1]!.angle) / 2)
    expect(spotAt([], 0).tier).toBe(0)
  })

  it('角度差：繞一圈等於沒差', () => {
    expect(facingGap(0.2, 0.2 + Math.PI * 2)).toBeCloseTo(0)
    expect(facingGap(0, Math.PI * 1.5)).toBeCloseTo(Math.PI / 2)
  })
})

describe('魔王站的地方', () => {
  it('在同一層的島上，不會蓋到任何關卡', () => {
    const spots = islandLayout(20)
    const xy = (s: { angle: number; r: number }) =>
      [Math.sin(s.angle) * s.r, Math.cos(s.angle) * s.r] as const
    for (const after of [4, 9, 14, 19]) {
      const b = bossSpot(spots, after)
      expect(b.y).toBe(spots[after]!.y)
      expect(b.r).toBeLessThan(TIERS[b.tier]!.outer)
      const [x, z] = xy(b)
      const near = Math.min(
        ...spots
          .filter((s) => s.tier === b.tier)
          .map((s) => Math.hypot(xy(s)[0] - x, xy(s)[1] - z)),
      )
      expect(near).toBeGreaterThan(1)
    }
  })
})
