import { describe, expect, it } from 'vitest'
import tep02 from '@/data/books/tep02'
import { buildRounds } from '@/games/listen-pick/rounds'
import { gamesForUnit } from '@/games'
import { migrate, type ReviewSchedule, type UnitRecord } from './progressStorage'
import {
  addDays,
  applyReview,
  buildReviewUnit,
  dayKey,
  NEW_PER_DAY,
  pendingReview,
  REVIEW_SIZE,
  reviewCount,
  seedSchedule,
} from './review'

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

  it('待複習字數：沒有是 0，到期當天才算，最多顯示 5', () => {
    const records = { [day(0).id]: rec([]), [day(1).id]: rec([]) }
    const all = [...ids(0), ...ids(1)]
    const due = (n: number): ReviewSchedule =>
      Object.fromEntries(all.slice(0, n).map((id) => [id, { step: 0, due: '2026-12-26' }]))
    expect(reviewCount(tep02)).toBe(0)
    expect(reviewCount(tep02, records, due(3), '2026-12-25')).toBe(0)
    expect(reviewCount(tep02, records, due(3), '2026-12-26')).toBe(3)
    expect(reviewCount(tep02, records, due(8), '2026-12-26')).toBe(REVIEW_SIZE)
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

describe('間隔複習', () => {
  const TODAY = '2026-12-23'

  it('日期：本機日期、跨月跨年都對', () => {
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01')
  })

  it('補排程：過關的字從明天起每天最多 5 個，沒過關的不排，已排的不動', () => {
    const records = { [day(0).id]: rec([]), [day(1).id]: rec([]), [day(2).id]: rec([], 0) }
    const schedule: ReviewSchedule = { [ids(1)[0]!]: { step: 2, due: '2027-01-01' } }
    seedSchedule(tep02, records, schedule, TODAY)
    const seeded = [...ids(0), ...ids(1).slice(1)]
    seeded.forEach((id, i) => {
      expect(schedule[id]).toEqual({
        step: 0,
        due: addDays(TODAY, 1 + Math.floor(i / NEW_PER_DAY)),
      })
    })
    expect(schedule[ids(1)[0]!]).toEqual({ step: 2, due: '2027-01-01' })
    expect(ids(2).some((id) => schedule[id])).toBe(false)
  })

  it('到期才出題；答錯過的字排在前面', () => {
    const records = { [day(0).id]: rec([ids(0)[3]!]) }
    const schedule: ReviewSchedule = {}
    seedSchedule(tep02, records, schedule, TODAY)
    // 今天還沒有到期的：只有錯字
    expect(pendingReview(tep02, records, schedule, TODAY).map((w) => w.id)).toEqual([ids(0)[3]])
    // 明天：錯字先，再來是到期的其他字
    const tomorrow = pendingReview(tep02, records, schedule, addDays(TODAY, 1)).map((w) => w.id)
    expect(tomorrow[0]).toBe(ids(0)[3])
    expect(tomorrow).toHaveLength(ids(0).length)
  })

  it('答對往後排 3、7、14、30 天，第 5 次答對就記住了；答錯從頭隔天再來', () => {
    const w = ids(0)[0]!
    const records = { [day(0).id]: rec([]) }
    const schedule: ReviewSchedule = { [w]: { step: 0, due: TODAY } }
    let t = TODAY
    for (const gap of [3, 7, 14, 30]) {
      applyReview(records, [w], [], schedule, t)
      expect(schedule[w]!.due).toBe(addDays(t, gap))
      t = schedule[w]!.due
    }
    applyReview(records, [w], [], schedule, t)
    expect(schedule[w]).toEqual({ step: 5, due: '' })
    expect(pendingReview(tep02, records, schedule, addDays(t, 400))).toEqual([])

    schedule[w] = { step: 3, due: TODAY }
    applyReview(records, [w], [w], schedule, TODAY)
    expect(schedule[w]).toEqual({ step: 0, due: addDays(TODAY, 1) })
  })

  it('今天答錯、再答對：只拿掉錯字，還是明天複習', () => {
    const w = ids(0)[0]!
    const records = { [day(0).id]: rec([w]) }
    const schedule: ReviewSchedule = { [w]: { step: 2, due: TODAY } }
    applyReview(records, [w], [w], schedule, TODAY)
    expect(records[day(0).id]!.mistakes).toEqual([w])
    expect(schedule[w]).toEqual({ step: 0, due: addDays(TODAY, 1) })
    applyReview(records, [w], [], schedule, TODAY)
    expect(records[day(0).id]!.mistakes).toEqual([])
    expect(schedule[w]).toEqual({ step: 0, due: addDays(TODAY, 1) })
  })

  it('日期被調到很遠的未來排的字，拉回最晚 30 天後', () => {
    const schedule: ReviewSchedule = { x: { step: 1, due: '2099-01-01' } }
    seedSchedule(tep02, {}, schedule, TODAY)
    expect(schedule.x!.due).toBe(addDays(TODAY, 30))
  })

  it('存檔：排程裡的 __proto__ 不收', () => {
    const out = migrate(
      JSON.parse(
        '{"version":5,"schedule":{"__proto__":{"a":{"step":1,"due":"2027-01-01"}},' +
          '"tep02":{"__proto__":{"step":1,"due":"2027-01-01"},"b":{"step":0,"due":"2027-01-02"}}}}',
      ),
    ).schedule
    expect(Object.getPrototypeOf(out)).toBe(Object.prototype)
    expect(Object.keys(out)).toEqual(['tep02'])
    expect(Object.getPrototypeOf(out.tep02)).toBe(Object.prototype)
    expect(Object.keys(out.tep02!)).toEqual(['b'])
  })

  it('存檔：舊版沒有排程是空的；壞掉的排程丟掉', () => {
    expect(migrate({ version: 4, books: {} }).schedule).toEqual({})
    const out = migrate({
      version: 6,
      schedule: {
        tep02: {
          a: { step: 1, due: '2027-01-01' },
          b: { step: 9, due: 'x' },
          c: { step: 1, due: 'tomorrow' },
          d: { step: -1, due: '2027-01-01' },
        },
      },
    }).schedule
    expect(out).toEqual({ tep02: { a: { step: 1, due: '2027-01-01' }, b: { step: 5, due: '' } } })
  })
})
