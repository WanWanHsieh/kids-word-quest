import { describe, expect, it } from 'vitest'
import tep02 from '@/data/books/tep02'
import { buildRounds } from '@/games/listen-pick/rounds'
import { gamesForUnit } from '@/games'
import type { UnitRecord } from './progressStorage'
import { applyReview, buildReviewUnit, pendingReview, REVIEW_SIZE } from './review'

const day = (i: number) => tep02.units[i]!
const ids = (i: number) => day(i).words.map((w) => w.id)
const rec = (mistakes: string[], stars = 3): UnitRecord => ({ stars, mistakes, plays: 1 })

describe('複習島挑字', () => {
  it('沒有錯字就沒有複習關', () => {
    expect(pendingReview(tep02, { [day(0).id]: rec([]) })).toEqual([])
    expect(buildReviewUnit(tep02, {})).toBeUndefined()
  })

  it('依關卡順序、再依書上順序挑，最多 5 個', () => {
    const a = ids(0)
    const b = ids(1)
    const records = {
      [day(1).id]: rec([b[2]!, b[0]!]),
      [day(0).id]: rec([a[4]!, a[1]!, a[3]!, a[0]!]),
    }
    const unit = buildReviewUnit(tep02, records)!
    expect(unit.words.map((w) => w.id)).toEqual([a[0], a[1], a[3], a[4], b[0]])
    expect(unit.words).toHaveLength(REVIEW_SIZE)
    expect(unit.extras).toBeUndefined()
  })

  it('沒過關的單元裡的錯字不算', () => {
    expect(pendingReview(tep02, { [day(0).id]: rec([ids(0)[0]!], 0) })).toEqual([])
  })

  it('字少於 3 個時，用學過的字補干擾選項，而且每次都一樣', () => {
    const records = { [day(0).id]: rec([ids(0)[2]!]) }
    const u1 = buildReviewUnit(tep02, records)!
    const u2 = buildReviewUnit(tep02, records)!
    expect(u1.words.map((w) => w.id)).toEqual([ids(0)[2]])
    expect(u1.extras).toHaveLength(2)
    expect(u1.extras!.every((w) => ids(0).includes(w.id) && w.id !== ids(0)[2])).toBe(true)
    expect(u2.extras!.map((w) => w.id)).toEqual(u1.extras!.map((w) => w.id))
  })

  it('只有 1 個字也能玩聽音選圖，而且只考這個字', () => {
    const unit = buildReviewUnit(tep02, { [day(0).id]: rec([ids(0)[2]!]) })!
    const games = gamesForUnit(unit, { speechAvailable: true }).map((g) => g.id)
    expect(games).toContain('listen-pick')
    const rounds = buildRounds(unit.words, 3, Math.random, unit.extras)
    expect(rounds).toHaveLength(1)
    expect(rounds[0]!.answer.id).toBe(ids(0)[2])
    expect(rounds[0]!.options).toHaveLength(3)
  })
})

describe('同一張圖的字', () => {
  const find = (id: string) => tep02.units.flatMap((u) => u.words).find((w) => w.id === id)!
  const unitOf = (id: string) => tep02.units.find((u) => u.words.some((w) => w.id === id))!
  // bus drivers 和 buses 在不同關，都是 🚌
  const records = () =>
    Object.fromEntries(
      tep02.units.map((u) => [
        u.id,
        rec(
          u.id === unitOf('bus-drivers').id
            ? ['bus-drivers']
            : u.id === unitOf('buses').id
              ? ['buses']
              : [],
        ),
      ]),
    )

  it('bus drivers 和 buses 是同一張圖（測試前提）', () => {
    expect(JSON.stringify(find('bus-drivers').pic)).toBe(JSON.stringify(find('buses').pic))
  })

  it('選項裡不會出現兩張一樣的圖', () => {
    const unit = buildReviewUnit(tep02, records())!
    expect(unit.words.map((w) => w.id)).toEqual(['bus-drivers', 'buses'])
    for (let seed = 0; seed < 50; seed++) {
      let n = seed
      const rng = () => (n = (n * 9301 + 49297) % 233280) / 233280
      for (const r of buildRounds(unit.words, 3, rng, unit.extras)) {
        const keys = r.options.map((o) => JSON.stringify(o.pic))
        expect(new Set(keys).size).toBe(keys.length)
        expect(r.options).toHaveLength(3)
      }
    }
  })

  it('只剩 bus drivers 時，干擾選項不會抽到 buses', () => {
    const unit = buildReviewUnit(tep02, {
      ...records(),
      [unitOf('buses').id]: rec([]),
    })!
    expect(unit.words.map((w) => w.id)).toEqual(['bus-drivers'])
    expect(unit.extras?.some((w) => w.id === 'buses')).toBe(false)
  })
})

describe('複習完', () => {
  it('答對的字離開錯字清單，答錯的留著', () => {
    const a = ids(0)
    const b = ids(1)
    const records = { [day(0).id]: rec([a[0]!, a[1]!]), [day(1).id]: rec([b[0]!]) }
    const out = applyReview(records, [a[0]!, a[1]!, b[0]!], [a[1]!])
    expect(out).toEqual({ learned: [a[0], b[0]], again: [a[1]] })
    expect(records[day(0).id]!.mistakes).toEqual([a[1]])
    expect(records[day(1).id]!.mistakes).toEqual([])
  })

  it('沒練到的錯字不會被拿掉', () => {
    const a = ids(0)
    const records = { [day(0).id]: rec([a[0]!, a[1]!]) }
    applyReview(records, [a[0]!], [])
    expect(records[day(0).id]!.mistakes).toEqual([a[1]])
  })
})
