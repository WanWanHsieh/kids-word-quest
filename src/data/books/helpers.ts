import type { ArtId, FlagCode, Picture, Unit, Word } from '@/types/content'

// 寫單字書用的小工具，每本書共用

export const emoji = (char: string): Picture => ({ kind: 'emoji', char })
export const color = (hex: string): Picture => ({ kind: 'color', hex })
export const count = (n: number): Picture => ({ kind: 'count', n })
export const numeral = (n: number): Picture => ({ kind: 'numeral', n })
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

/** 例句翻譯：英文例句 → [中文, 注音] */
export type SentenceZh = Readonly<Record<string, readonly [zh: string, zy: string]>>

/** 把例句翻譯配到每個單字上；沒有翻譯的例句照舊 */
export function withSentenceZh(units: readonly Unit[], table: SentenceZh): Unit[] {
  return units.map((u) => ({
    ...u,
    words: u.words.map((word) => {
      const t = table[word.ex]
      return t ? { ...word, exZh: { zh: t[0], zy: t[1] } } : word
    }),
  }))
}

export function day(n: number, words: Word[]): Unit {
  return { id: `day-${n}`, label: String(n), words }
}
