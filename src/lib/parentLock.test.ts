import { describe, expect, it } from 'vitest'
import {
  addExtra,
  canStartNew,
  checkPin,
  clearedToday,
  emptyParent,
  forgotQuestion,
  hashPin,
  migrateParent,
  noteClear,
} from './parentLock'

const TODAY = '2026-12-23'
const TOMORROW = '2026-12-24'

describe('家長模式', () => {
  it('密碼只存雜湊，對的才過', () => {
    const d = { ...emptyParent(), pin: hashPin('1234') }
    expect(d.pin).not.toContain('1234')
    expect(checkPin(d, '1234')).toBe(true)
    expect(checkPin(d, '4321')).toBe(false)
    expect(checkPin(emptyParent(), '1234')).toBe(false)
  })

  it('不限時一直都能玩新關卡', () => {
    const d = emptyParent()
    for (let i = 0; i < 9; i++) noteClear(d, TODAY)
    expect(canStartNew(d, TODAY)).toBe(true)
  })

  it('上限 2：過 2 關就停；多開 1 關可以再過 1 關；隔天重新算', () => {
    const d = { ...emptyParent(), pin: hashPin('0000'), limit: 2 }
    noteClear(d, TODAY)
    expect(canStartNew(d, TODAY)).toBe(true)
    noteClear(d, TODAY)
    expect(canStartNew(d, TODAY)).toBe(false)
    expect(clearedToday(d, TODAY)).toBe(2)

    addExtra(d, TODAY)
    expect(canStartNew(d, TODAY)).toBe(true)
    noteClear(d, TODAY)
    expect(canStartNew(d, TODAY)).toBe(false)

    expect(clearedToday(d, TOMORROW)).toBe(0)
    expect(canStartNew(d, TOMORROW)).toBe(true)
    // 昨天多開的不會留到今天
    noteClear(d, TOMORROW)
    noteClear(d, TOMORROW)
    expect(canStartNew(d, TOMORROW)).toBe(false)
  })

  it('存檔：壞資料丟掉；沒有密碼就不能有上限', () => {
    expect(migrateParent(null)).toEqual(emptyParent())
    expect(migrateParent({ pin: null, limit: 2 }).limit).toBe(0)
    const ok = migrateParent({ pin: hashPin('1111'), limit: 3, day: TODAY, cleared: 1, extra: 0 })
    expect(ok).toEqual({ pin: hashPin('1111'), limit: 3, day: TODAY, cleared: 1, extra: 0 })
    const bad = migrateParent({ pin: '1111', limit: 4, day: 'x', cleared: -1, extra: 'a' })
    expect(bad).toEqual(emptyParent())
  })

  it('忘記密碼的題目是兩位數乘一位數', () => {
    for (const r of [0, 0.5, 0.999]) {
      const q = forgotQuestion(() => r)
      expect(q.a).toBeGreaterThanOrEqual(12)
      expect(q.a).toBeLessThanOrEqual(19)
      expect(q.b).toBeGreaterThanOrEqual(6)
      expect(q.b).toBeLessThanOrEqual(9)
    }
  })
})
