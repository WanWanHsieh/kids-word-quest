import { getSeed } from '@/data/garden'
import type { FurnitureItem } from '@/types/pet'
import type { Book, Word } from '@/types/content'
import type { ProgressData } from './progressStorage'
import { dayKey, learnedWords, pendingReview } from './review'
import { shuffle } from './random'

/**
 * 寵物會說的英文單字（2026-12-24）：只說過關學過的字，每個字說完一輪才重複。
 * 答錯過、今天該複習的先說，其他的排後面，兩段各自洗牌。
 * 只是聽，不算複習，不會改進度和排程。
 */
export function petWords(
  books: readonly Book[],
  data: Pick<ProgressData, 'books' | 'schedule'>,
  today: string = dayKey(),
  rng: () => number = Math.random,
): Word[] {
  const first: Word[] = []
  const rest: Word[] = []
  for (const b of books) {
    const records = data.books[b.id] ?? {}
    const pending = pendingReview(b, records, data.schedule[b.id] ?? {}, today)
    const ids = new Set(pending.map((w) => w.id))
    first.push(...pending)
    rest.push(...learnedWords(b, records).filter((w) => !ids.has(w.id)))
  }
  return [...shuffle(first, rng), ...shuffle(rest, rng)]
}

/** 花園的東西沒有家具圖，泡泡裡用小圖示（家具不用，會直接畫那件家具） */
export const iconOf = (item: FurnitureItem): string =>
  item.art === 'pond'
    ? '🐟'
    : item.art === 'soil'
      ? '🌱'
      : (getSeed(item.look?.split(' ')[0])?.icon ?? '')

/** 房間、家具的名字借用單字泡泡來顯示；不是課本單字，不會拿去考 */
export const asWord = (
  id: string,
  it: { en: string; name: string; zy: string },
  icon = '',
): Word => ({
  id,
  en: it.en,
  kk: '',
  zh: it.name,
  zy: it.zy,
  ex: '',
  pic: { kind: 'emoji', char: icon },
})
