import type { DailyState, ProgressData, TaskId } from './progressStorage'
import { addStars } from './petRoom'

/*
 * 今日任務和集點卡（2026-12-27）。
 * 每天最多三件事，做完點一下拿 1 顆星；全部拿完再送星星、蓋一個章，集滿就開寶箱。
 * 沒做完不扣星星，中斷幾天章也不會不見。
 */
/** 一天全部做完一共拿幾顆（任務比較少的日子，全部完成的獎勵會多一點，總數一樣） */
export const DAILY_STARS = 5
/** 考考你要答對幾題 */
export const QUIZ_GOAL = 3
/** 集滿幾個章開寶箱 */
export const CARD_SIZE = 7
export const BOX_STARS = 5

/** 今天做得到哪些事 */
export interface DailyCan {
  review: boolean
  challenge: boolean
  quiz: boolean
}
/** 今天出哪幾件；沒有要複習的字就改成拼字大挑戰 */
export function planTasks(can: DailyCan): TaskId[] {
  const out: TaskId[] = []
  if (can.review) out.push('review')
  else if (can.challenge) out.push('challenge')
  if (can.quiz) out.push('quiz')
  out.push('play')
  return out
}

export const allBonus = (d: DailyState): number => DAILY_STARS - d.tasks.length
export const canClaim = (d: DailyState, t: TaskId): boolean =>
  d.done.includes(t) && !d.got.includes(t)
export const allGot = (d: DailyState): boolean => d.tasks.every((t) => d.got.includes(t))
export const boxReady = (d: DailyState): boolean => d.stamps >= CARD_SIZE

/**
 * 換日就出新的任務；同一天不會變（免得做到一半任務換掉）。
 * 昨天做完但忘了拿的星星和章，換日時直接給
 */
export function syncDaily(data: ProgressData, today: string, can: () => DailyCan): DailyState {
  const old = data.daily
  if (old?.day === today) return old
  if (old) for (const t of old.tasks) claimTask(data, t)
  data.daily = {
    day: today,
    tasks: planTasks(can()),
    done: [],
    got: [],
    quiz: 0,
    stamps: old?.stamps ?? 0,
  }
  return data.daily
}

/** 做了一件事。複習和拼字大挑戰都是「練舊的字」，做哪一個都算 */
export function noteDone(d: DailyState, what: 'practice' | 'quiz' | 'play'): void {
  if (what === 'quiz') {
    d.quiz = Math.min(QUIZ_GOAL, d.quiz + 1)
    if (d.quiz < QUIZ_GOAL) return
  }
  const hit = d.tasks.find((t) =>
    what === 'practice' ? t === 'review' || t === 'challenge' : t === what,
  )
  if (hit && !d.done.includes(hit)) d.done.push(hit)
}

/** 拿一件任務的星星；最後一件會連全部完成的獎勵和章一起給。回傳拿到幾顆 */
export function claimTask(data: ProgressData, t: TaskId): number {
  const d = data.daily
  if (!d || !canClaim(d, t)) return 0
  d.got.push(t)
  let n = 1
  if (allGot(d)) {
    n += allBonus(d)
    d.stamps++
  }
  addStars(data, n)
  return n
}

/** 集滿了：打開寶箱，換一張新的集點卡。回傳拿到幾顆 */
export function openBox(data: ProgressData): number {
  if (!data.daily || !boxReady(data.daily)) return 0
  data.daily.stamps -= CARD_SIZE
  addStars(data, BOX_STARS)
  return BOX_STARS
}
