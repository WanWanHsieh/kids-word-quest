import { describe, expect, it } from 'vitest'
import { buildPuzzle } from '@/games/spell/puzzle'
import { isSpelled, KEYS } from './challenge'
import { migrate } from './progressStorage'

const slots = (en: string) => buildPuzzle(en).slots

describe('困難拼字挑戰', () => {
  it('鍵盤是 a 到 z 照順序', () => {
    expect(KEYS.join('')).toBe('abcdefghijklmnopqrstuvwxyz')
  })

  it('打對才算；大小寫不分；少打、多打、打錯都不算', () => {
    expect(isSpelled(slots('six'), [...'six'])).toBe(true)
    expect(isSpelled(slots('Mr'), [...'mr'])).toBe(true)
    expect(isSpelled(slots('six'), [...'si'])).toBe(false)
    expect(isSpelled(slots('six'), [...'sixx'])).toBe(false)
    expect(isSpelled(slots('six'), [...'sex'])).toBe(false)
  })

  it('空格、連字號先幫忙填好，只要打字母', () => {
    expect(isSpelled(slots('bus drivers'), [...'busdrivers'])).toBe(true)
    expect(isSpelled(slots('pencil-case'), [...'pencilcase'])).toBe(true)
  })

  it('存檔：👑 只收 true；舊紀錄沒有就是還沒拿', () => {
    const d = migrate({
      version: 5,
      books: {
        tep02: {
          'day-1': { stars: 3, mistakes: [], plays: 1, crown: true },
          'day-2': { stars: 3, mistakes: [], plays: 1, crown: 'yes' },
          'day-3': { stars: 3, mistakes: [], plays: 1 },
        },
      },
    })
    expect(d.books.tep02!['day-1']!.crown).toBe(true)
    expect('crown' in d.books.tep02!['day-2']!).toBe(false)
    expect('crown' in d.books.tep02!['day-3']!).toBe(false)
  })
})
