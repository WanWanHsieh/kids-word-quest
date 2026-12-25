import { describe, expect, it } from 'vitest'
import type { GameDefinition } from '@/types/game'
import type { Unit, Word } from '@/types/content'
import { createSeededRng } from '@/lib/random'
import { buildGames, gamesForUnit, getGames } from '.'
import { buildRounds } from './listen-pick/rounds'

const word = (id: string): Word => ({
  id,
  en: id,
  kk: id,
  zh: '字',
  zy: 'ㄗˋ',
  ex: id,
  pic: { kind: 'emoji', char: `⭐${id}` },
})
const unit = (n: number, games?: string[]): Unit => ({
  id: 'u',
  label: '1',
  words: Array.from({ length: n }, (_, i) => word(`w${i}`)),
  games,
})
const fake = (id: string, minWords = 2, requiresSpeech = false): GameDefinition => ({
  id,
  name: id,
  icon: '🎲',
  minWords,
  requiresSpeech,
  load: async () => ({}),
})

describe('玩法登記（擴充）', () => {
  it('目前有聽音選圖、拼字挑戰、句子排排看，照這個順序玩', () => {
    expect(getGames().map((g) => g.id)).toEqual(['listen-pick', 'spell', 'sentence'])
  })

  it('沒有英文語音時，仍然可以玩拼字挑戰', () => {
    expect(gamesForUnit(unit(5), { speechAvailable: false }).map((g) => g.id)).toEqual(['spell'])
  })

  it('複習島不玩句子排排看', () => {
    const review = { ...unit(5), id: 'review' }
    expect(gamesForUnit(review, { speechAvailable: true }).map((g) => g.id)).toEqual([
      'listen-pick',
      'spell',
    ])
  })

  it('多登記一個玩法，每關就多玩一個', () => {
    const all = buildGames([...getGames(), fake('bubble-pop')])
    expect(gamesForUnit(unit(5), { speechAvailable: true }, all).map((g) => g.id)).toEqual([
      ...getGames().map((g) => g.id),
      'bubble-pop',
    ])
  })

  it('id 重複的玩法只留第一個', () => {
    expect(buildGames([fake('a'), fake('a')])).toHaveLength(1)
  })

  it('單元可以指定只玩哪些玩法', () => {
    const all = [fake('a'), fake('b')]
    expect(gamesForUnit(unit(5, ['b']), { speechAvailable: true }, all).map((g) => g.id)).toEqual([
      'b',
    ])
  })

  it('單字不夠、或裝置沒有英文語音時，排除對應玩法', () => {
    const all = [fake('big', 8), fake('voice', 2, true), fake('ok')]
    expect(gamesForUnit(unit(5), { speechAvailable: false }, all).map((g) => g.id)).toEqual(['ok'])
  })
})

describe('聽音選圖出題', () => {
  it('每個字各出一題，選項含正解且不重複', () => {
    const words = unit(5).words
    const rounds = buildRounds(words, 3, createSeededRng(1))
    expect(rounds.map((r) => r.answer.id).sort()).toEqual(words.map((w) => w.id).sort())
    for (const r of rounds) {
      expect(r.options).toHaveLength(3)
      expect(r.options.map((o) => o.id)).toContain(r.answer.id)
      expect(new Set(r.options.map((o) => o.id)).size).toBe(3)
    }
  })
})
