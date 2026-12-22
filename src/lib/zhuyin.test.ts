import { describe, expect, it } from 'vitest'
import { countHan, parseSyllable, toCells } from './zhuyin'

describe('注音', () => {
  it('拆出輕聲點、聲調和符號', () => {
    expect(parseSyllable('˙ㄍㄜ')).toEqual({ light: true, symbols: ['ㄍ', 'ㄜ'], tone: '' })
    expect(parseSyllable('ㄅㄧˇ')).toEqual({ light: false, symbols: ['ㄅ', 'ㄧ'], tone: 'ˇ' })
  })

  it('標點不吃注音', () => {
    const cells = toCells('出發！', 'ㄔㄨ ㄈㄚ')
    expect(cells.map((c) => c.bpmf?.symbols.join('') ?? null)).toEqual(['ㄔㄨ', 'ㄈㄚ', null])
  })

  it('只數漢字', () => {
    expect(countHan('紅色的！')).toBe(3)
  })
})
