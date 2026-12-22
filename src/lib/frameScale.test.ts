import { describe, expect, it } from 'vitest'
import { BASE_H, BASE_W, MAX_SCALE, frameSize } from './frameScale'

describe('frameSize', () => {
  it('手機不放大，直接用螢幕大小', () => {
    expect(frameSize(390, 844)).toEqual({ scale: 1, width: 390, height: 844 })
  })

  it('小於基準的螢幕也不縮小', () => {
    expect(frameSize(320, 568).scale).toBe(1)
  })

  it('直放平板等比放大，且邏輯空間不小於基準', () => {
    const f = frameSize(820, 1180)
    expect(f.scale).toBeGreaterThan(1.4)
    expect(f.width).toBeGreaterThanOrEqual(BASE_W)
    expect(f.height).toBeCloseTo(BASE_H)
    expect(f.width * f.scale).toBeCloseTo(820)
    expect(f.height * f.scale).toBeCloseTo(1180)
  })

  it('橫放平板依高度決定倍率，寬度撐滿', () => {
    const f = frameSize(1180, 820)
    expect(f.height).toBeCloseTo(BASE_H)
    expect(f.width * f.scale).toBeCloseTo(1180)
  })

  it('超大螢幕有放大上限', () => {
    expect(frameSize(4000, 4000).scale).toBe(MAX_SCALE)
  })

  it('0 或負數不會壞掉', () => {
    const f = frameSize(0, -5)
    expect(f.scale).toBe(1)
    expect(Number.isFinite(f.width)).toBe(true)
  })
})
