import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import tep02 from '@/data/books/tep02'
import { migrate, STORAGE_KEY } from '@/lib/progressStorage'
import { unitStates, useProgressStore } from './progress'

describe('關卡狀態', () => {
  it('沒有進度時只有第一關打開', () => {
    const s = unitStates(tep02)
    expect(s[0]).toBe('current')
    expect(s.slice(1).every((x) => x === 'locked')).toBe(true)
  })

  it('過了前兩關，第三關是目前關卡', () => {
    const s = unitStates(tep02, {
      'day-1': { stars: 3, mistakes: [], plays: 1 },
      'day-2': { stars: 3, mistakes: [], plays: 1 },
    })
    expect(s.slice(0, 4)).toEqual(['done', 'done', 'current', 'locked'])
  })
})

describe('進度儲存', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('過關給 3 顆星並累積錯字，存進瀏覽器', async () => {
    const p = useProgressStore()
    p.completeUnit('tep02', 'day-1', ['one'])
    p.completeUnit('tep02', 'day-1', ['two', 'one'])
    expect(p.recordsOf('tep02')['day-1']).toEqual({ stars: 3, mistakes: ['one', 'two'], plays: 2 })
    expect(p.totalStars('tep02')).toBe(3)
    await Promise.resolve()
    expect(localStorage.getItem(STORAGE_KEY)).toContain('"wallet":4')
    expect(localStorage.getItem(STORAGE_KEY)).toContain('day-1')
  })

  it('第一次過關錢包加 3、重玩加 1；地圖總星數不變', () => {
    const p = useProgressStore()
    expect(p.completeUnit('tep02', 'day-1', [])).toBe(3)
    expect(p.completeUnit('tep02', 'day-1', [])).toBe(1)
    expect(p.data.wallet).toBe(4)
    expect(p.data.earned).toBe(4)
    expect(p.totalStars('tep02')).toBe(3)
  })

  it('壞掉的資料不會讓整個進度消失', () => {
    const data = migrate({
      muted: true,
      books: { tep02: { 'day-1': { stars: 9 }, 'day-2': 'oops' }, x: 5 },
    })
    expect(data.muted).toBe(true)
    expect(data.books.tep02).toEqual({ 'day-1': { stars: 3, mistakes: [], plays: 1 } })
  })
})
