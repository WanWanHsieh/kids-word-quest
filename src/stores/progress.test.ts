import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import tep02 from '@/data/books/tep02'
import { migrate, STORAGE_KEY } from '@/lib/progressStorage'
import { makeBackup, parseBackup } from '@/lib/backup'
import { addDays, dayKey } from '@/lib/review'
import { unitStates, useProgressStore } from './progress'
import { useParentStore } from './parent'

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

describe('今日任務', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('還沒過關只出「玩一關」；過關就完成，任務當天不會變', () => {
    const p = useProgressStore()
    expect(p.today().tasks).toEqual(['play'])
    p.completeUnit('tep02', 'day-1', [])
    expect([p.today().tasks, p.today().done]).toEqual([['play'], ['play']])
  })

  it('有要複習的字：複習、考考你、玩一關都會記到；拼字大挑戰沒全對也算', () => {
    const setup = () => {
      const p = useProgressStore()
      p.data.books.tep02 = { 'day-1': { stars: 3, mistakes: ['one'], plays: 1 } }
      p.hatch('bunny', '糖糖')
      return p
    }
    const p = setup()
    expect(p.today().tasks).toEqual(['review', 'quiz', 'play'])
    p.completeReview('tep02', ['one'], [])
    for (let i = 0; i < 3; i++) p.noteQuiz()
    p.completeUnit('tep02', 'day-1', [])
    expect(p.today().done).toEqual(['review', 'quiz', 'play'])
    localStorage.clear()
    setActivePinia(createPinia())
    const q = setup()
    q.completeChallenge('tep02', 'day-1', ['one'])
    expect(q.today().done).toEqual(['review'])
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

  it('間隔複習：舊紀錄打開時補排程並存起來；過關排到明天；複習答對往後排', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 4,
        books: { tep02: { 'day-1': { stars: 3, mistakes: [], plays: 1 } } },
      }),
    )
    const p = useProgressStore()
    const tomorrow = addDays(dayKey(), 1)
    const day1 = tep02.units[0]!.words.map((w) => w.id)
    expect(day1.every((id) => p.scheduleOf('tep02')[id]?.due === tomorrow)).toBe(true)
    // 補的排程要馬上存起來，不然明天打開又會重排到「明天」
    await nextTick()
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(saved.schedule.tep02[day1[0]!]).toEqual({ step: 0, due: tomorrow })

    p.completeUnit('tep02', 'day-2', [])
    const day2 = tep02.units[1]!.words.map((w) => w.id)
    expect(day2.every((id) => p.scheduleOf('tep02')[id]?.step === 0)).toBe(true)

    // 到期了才複習
    p.scheduleOf('tep02')[day1[0]!]!.due = dayKey()
    p.completeReview('tep02', [day1[0]!], [])
    expect(p.scheduleOf('tep02')[day1[0]!]).toEqual({ step: 1, due: addDays(dayKey(), 3) })
  })

  it('閃亮貼紙：舊紀錄已經閃亮的補記；複習滿 3 次就存起來，之後答錯也不拿掉', async () => {
    const [a, b] = tep02.units[0]!.words.map((w) => w.id) as [string, string]
    const v7 = {
      version: 7,
      books: { tep02: { 'day-1': { stars: 3, mistakes: [], plays: 1 } } },
      schedule: { tep02: { [a]: { step: 4, due: dayKey() }, [b]: { step: 2, due: dayKey() } } },
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v7))
    const p = useProgressStore()
    expect(p.shinyOf('tep02')).toEqual([a])
    p.completeReview('tep02', [a, b], [a])
    expect(p.scheduleOf('tep02')[a]!.step).toBe(0)
    expect(p.shinyOf('tep02')).toEqual([a, b])
    p.completeReview('tep02', [b], [b])
    await nextTick()
    // 關掉再打開還在
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(saved.shiny.tep02).toEqual([a, b])
    setActivePinia(createPinia())
    expect(useProgressStore().shinyOf('tep02')).toEqual([a, b])
    // 備份再還原也還在（這時排程已經歸零，只能靠閃亮紀錄）
    const file = makeBackup(useProgressStore().data)
    localStorage.clear()
    setActivePinia(createPinia())
    useProgressStore().restore(parseBackup(file.text)!.data)
    expect(useProgressStore().scheduleOf('tep02')[a]!.step).toBe(0)
    expect(useProgressStore().shinyOf('tep02')).toEqual([a, b])
    // 還原舊備份也會補記
    useProgressStore().restore(migrate(v7))
    expect(useProgressStore().shinyOf('tep02')).toEqual([a])
  })

  it('壞掉的閃亮紀錄丟掉，不影響其他進度', () => {
    const raw = JSON.parse(
      '{"version":8,"wallet":5,"shiny":{"__proto__":["x"],"tep02":["one",3,"one"],"b":7}}',
    )
    expect(migrate(raw)).toMatchObject({ wallet: 5, shiny: { tep02: ['one'], b: [] } })
    expect(migrate({ version: 8, shiny: 'oops' }).shiny).toEqual({})
  })

  it('拼字大挑戰：全對第一次給 👑 和 1 顆星，重刷不再給；拼錯的字進錯字清單；沒過關不算', () => {
    const p = useProgressStore()
    expect(p.completeChallenge('tep02', 'day-1', [])).toBe(0)
    expect(p.recordsOf('tep02')['day-1']).toBeUndefined()

    p.completeUnit('tep02', 'day-1', [])
    expect(p.completeChallenge('tep02', 'day-1', ['six'])).toBe(0)
    expect(p.recordsOf('tep02')['day-1']!.mistakes).toEqual(['six'])
    expect(p.recordsOf('tep02')['day-1']!.crown).toBeUndefined()

    expect(p.completeChallenge('tep02', 'day-1', [])).toBe(1)
    expect(p.recordsOf('tep02')['day-1']!.crown).toBe(true)
    expect(p.data.wallet).toBe(4)
    expect(p.data.earned).toBe(4)
    expect(p.completeChallenge('tep02', 'day-1', [])).toBe(0)
    expect(p.data.wallet).toBe(4)

    // 重玩一次也還留著 👑，不能再刷星星
    p.completeUnit('tep02', 'day-1', [])
    expect(p.recordsOf('tep02')['day-1']!.crown).toBe(true)
    expect(p.completeChallenge('tep02', 'day-1', [])).toBe(0)
  })

  it('家長模式：第一次過關才算進今天的關數，重玩不算；到上限就不能開新關', () => {
    const parent = useParentStore()
    parent.setPin('1234')
    parent.setLimit(1)
    const p = useProgressStore()
    expect(parent.canStartNew()).toBe(true)
    p.completeUnit('tep02', 'day-1', [])
    p.completeUnit('tep02', 'day-1', [])
    expect(parent.clearedToday()).toBe(1)
    expect(parent.canStartNew()).toBe(false)
  })

  it('家長加減星星：存進瀏覽器；最少扣到 0', async () => {
    const p = useProgressStore()
    expect(p.adjustWallet(5)).toBe(5)
    expect(p.adjustWallet(-9)).toBe(-5)
    expect(p.data.wallet).toBe(0)
    p.adjustWallet(3)
    await nextTick()
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).wallet).toBe(3)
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
