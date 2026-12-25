import type { ArtId, FlagCode, Picture, Unit, Word } from '@/types/content'

// 寫單字書用的小工具，每本書共用

export const emoji = (char: string): Picture => ({ kind: 'emoji', char })
export const color = (hex: string): Picture => ({ kind: 'color', hex })
export const count = (n: number): Picture => ({ kind: 'count', n })
export const weekday = (n: number): Picture => ({ kind: 'weekday', n })
export const month = (n: number): Picture => ({ kind: 'month', n })
export const ordinal = (n: number): Picture => ({ kind: 'ordinal', n })
export const flag = (code: FlagCode): Picture => ({ kind: 'flag', code })
export const art = (id: ArtId): Picture => ({ kind: 'art', id })

type Extra = Pick<Word, 'alt' | 'note'>

/** 單字 id 由英文轉小寫、用連字號相連；同一本書裡不能重複 */
export function w(
  en: string,
  kk: string,
  zh: string,
  zy: string,
  ex: string,
  pic: Picture,
  extra: Extra = {},
): Word {
  const id = en
    .toLowerCase()
    .replace(/[^a-z]+/g, '-')
    .replace(/^-|-$/g, '')
  return { id, en, kk, zh, zy, ex, pic, ...extra }
}

export const PLURAL: Extra = { note: '複數' }

export function day(n: number, words: Word[]): Unit {
  return { id: `day-${n}`, label: String(n), words }
}
