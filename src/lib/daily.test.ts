import { describe, expect, it } from 'vitest'
import { emptyProgress, migrate, type ProgressData } from './progressStorage'
import {
  BOX_STARS,
  boxReady,
  CARD_SIZE,
  claimTask,
  DAILY_STARS,
  noteDone,
  openBox,
  planTasks,
  syncDaily,
} from './daily'

const all = () => ({ review: true, challenge: true, quiz: true })
const start = (day = '2026-12-27', data = emptyProgress()): ProgressData => {
  syncDaily(data, day, all)
  return data
}
const finish = (data: ProgressData): void => {
  const d = data.daily!
  noteDone(d, 'practice')
  for (let i = 0; i < 3; i++) noteDone(d, 'quiz')
  noteDone(d, 'play')
}

describe('今日任務', () => {
  it('沒有要複習的字改成拼字大挑戰；做不到的不出', () => {
    expect(planTasks(all())).toEqual(['review', 'quiz', 'play'])
    expect(planTasks({ review: false, challenge: true, quiz: true })).toEqual([
      'challenge',
      'quiz',
      'play',
    ])
    expect(planTasks({ review: false, challenge: false, quiz: false })).toEqual(['play'])
  })

  it('同一天任務不變，換日才換新的', () => {
    const data = start()
    syncDaily(data, '2026-12-27', () => ({ review: false, challenge: false, quiz: false }))
    expect(data.daily?.tasks).toHaveLength(3)
    syncDaily(data, '2026-12-28', () => ({ review: false, challenge: false, quiz: false }))
    expect(data.daily?.tasks).toEqual(['play'])
  })

  it('考考你要答對 3 題才算', () => {
    const d = start().daily!
    noteDone(d, 'quiz')
    noteDone(d, 'quiz')
    expect(d.done).toEqual([])
    noteDone(d, 'quiz')
    noteDone(d, 'quiz')
    expect([d.done, d.quiz]).toEqual([['quiz'], 3])
  })

  it('沒做完不能拿；拿過不能再拿；全部拿完一共 5 顆和一個章', () => {
    const data = start()
    expect(claimTask(data, 'play')).toBe(0)
    finish(data)
    expect(data.daily!.tasks.map((t) => claimTask(data, t))).toEqual([1, 1, 3])
    expect(claimTask(data, 'play')).toBe(0)
    expect([data.wallet, data.earned, data.daily!.stamps]).toEqual([DAILY_STARS, DAILY_STARS, 1])
  })

  it('任務比較少的日子，總數一樣', () => {
    const data = emptyProgress()
    syncDaily(data, '2026-12-27', () => ({ review: false, challenge: false, quiz: false }))
    noteDone(data.daily!, 'play')
    expect(claimTask(data, 'play')).toBe(DAILY_STARS)
  })

  it('忘了拿：換日時直接給；沒做完的不給，章留著', () => {
    const data = start()
    finish(data)
    start('2026-12-28', data)
    expect([data.wallet, data.daily!.stamps]).toEqual([DAILY_STARS, 1])
    noteDone(data.daily!, 'play')
    start('2027-01-05', data)
    expect([data.wallet, data.daily!.stamps]).toEqual([DAILY_STARS + 1, 1])
  })

  it('集滿 7 個章開寶箱，換新的一張；沒開就繼續留著', () => {
    const data = start()
    data.daily!.stamps = CARD_SIZE - 1
    expect(openBox(data)).toBe(0)
    finish(data)
    data.daily!.tasks.forEach((t) => claimTask(data, t))
    expect(boxReady(data.daily!)).toBe(true)
    start('2026-12-28', data)
    expect(openBox(data)).toBe(BOX_STARS)
    expect([data.wallet, data.daily!.stamps]).toEqual([DAILY_STARS + BOX_STARS, 0])
    expect(openBox(data)).toBe(0)
  })

  it('存檔讀回來一樣；舊存檔沒有任務；壞掉的整理好', () => {
    const data = start()
    finish(data)
    claimTask(data, 'quiz')
    expect(migrate(JSON.parse(JSON.stringify(data))).daily).toEqual(data.daily)
    expect(migrate({ version: 11, wallet: 4 }).daily).toBeNull()
    expect(
      migrate({
        version: 12,
        daily: {
          day: '2026-12-27',
          tasks: ['play', 'play', 'x'],
          done: ['quiz'],
          got: ['play'],
          quiz: 99,
          stamps: -1,
        },
      }).daily,
    ).toEqual({ day: '2026-12-27', tasks: ['play'], done: [], got: [], quiz: 3, stamps: 0 })
  })
})
