import { describe, expect, it } from 'vitest'
import { emptyProgress } from './progressStorage'
import {
  daysSince,
  loadLastBackup,
  makeBackup,
  needsBackup,
  parseBackup,
  saveLastBackup,
  summarize,
} from './backup'

function sample() {
  const d = emptyProgress()
  d.books = {
    tep02: {
      'day-1': { stars: 3, mistakes: ['three'], plays: 2 },
      'day-2': { stars: 3, mistakes: [], plays: 1 },
    },
  }
  d.wallet = 4
  d.earned = 7
  d.owned = ['hat-crown']
  d.pet = {
    kind: 'cat',
    name: '咪咪',
    hat: null,
    outfits: [],
    background: null,
    furniture: [],
    room: 'living',
    away: {},
  }
  return d
}

describe('備份與還原', () => {
  it('備份後還原，紀錄一模一樣', () => {
    const now = new Date(2026, 11, 23, 10, 0)
    const file = makeBackup(sample(), now)
    expect(file.filename).toBe('單字冒險島備份-2026-12-23.json')
    const back = parseBackup(file.text)!
    expect(back.data).toEqual(sample())
    expect(back.savedAt?.getTime()).toBe(now.getTime())
  })

  it('不是單字冒險島的備份就不收', () => {
    expect(parseBackup('不是 JSON')).toBeNull()
    expect(parseBackup('{"hello":1}')).toBeNull()
    expect(parseBackup(JSON.stringify({ app: 'other-app', data: {} }))).toBeNull()
    expect(parseBackup(JSON.stringify({ app: 'kids-word-quest', data: [] }))).toBeNull()
  })

  it('舊版本或有壞欄位的備份也能還原（壞的欄位丟掉）', () => {
    const text = JSON.stringify({
      app: 'kids-word-quest',
      data: {
        version: 1,
        books: { tep02: { 'day-1': { stars: 3, mistakes: [], plays: 1 } } },
        owned: 'x',
      },
    })
    const back = parseBackup(text)!
    expect(back.data.books.tep02?.['day-1']?.stars).toBe(3)
    expect(back.data.owned).toEqual([])
    expect(back.savedAt).toBeNull()
  })

  it('檔案裡有 __proto__ 這種 key 也不會改到原型', () => {
    const text =
      '{"app":"kids-word-quest","data":{"books":{"__proto__":{"x":{"stars":3,"mistakes":[],"plays":1}},' +
      '"tep02":{"__proto__":{"stars":3,"mistakes":[],"plays":1}}}}}'
    const back = parseBackup(text)!
    expect(Object.getPrototypeOf(back.data.books)).toBe(Object.prototype)
    expect(Object.getPrototypeOf(back.data.books.tep02)).toBe(Object.prototype)
    expect(Object.keys(back.data.books)).toEqual(['tep02'])
  })

  it('摘要：過了幾關、幾顆星、寵物', () => {
    expect(summarize(sample())).toEqual({ cleared: 2, stars: 7, petKind: 'cat' })
    expect(summarize(emptyProgress())).toEqual({ cleared: 0, stars: 0, petKind: null })
  })
})

describe('備份提醒', () => {
  const now = new Date(2026, 11, 23, 12, 0)
  it('從沒備份過就提醒', () => {
    expect(daysSince(null, now)).toBeNull()
    expect(needsBackup(null, now)).toBe(true)
  })
  it('6 天內不提醒，7 天以上提醒', () => {
    expect(needsBackup(new Date(2026, 11, 17, 13, 0), now)).toBe(false)
    expect(needsBackup(new Date(2026, 11, 16, 12, 0), now)).toBe(true)
    expect(daysSince(new Date(2026, 11, 20, 12, 0), now)).toBe(3)
  })
  it('上次備份時間存進瀏覽器', () => {
    localStorage.clear()
    expect(loadLastBackup()).toBeNull()
    saveLastBackup(now)
    expect(loadLastBackup()?.getTime()).toBe(now.getTime())
  })
})
