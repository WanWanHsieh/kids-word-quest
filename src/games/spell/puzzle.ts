import { shuffle, type Rng } from '@/lib/random'

/** 一格：字母要小朋友拼；空格、連字號等先幫忙填好 */
export interface Slot {
  char: string
  fixed: boolean
}

export interface Tile {
  id: number
  char: string
}

export interface Puzzle {
  slots: Slot[]
  tiles: Tile[]
}

const isLetter = (c: string) => /[A-Za-z]/.test(c)

/**
 * 把單字拆成格子和打亂的字母塊（只用單字本身的字母，不加干擾字母）。
 * 兩個以上不同字母時，保證打亂後不會剛好是正確順序。
 */
export function buildPuzzle(text: string, rng: Rng = Math.random): Puzzle {
  const slots = [...text].map((char) => ({ char, fixed: !isLetter(char) }))
  const letters = slots.filter((s) => !s.fixed).map((s) => s.char)
  const tiles = letters.map((char, id) => ({ id, char }))
  const answer = letters.join('')
  let mixed = shuffle(tiles, rng)
  for (let i = 0; i < 10 && new Set(letters).size > 1; i++) {
    if (mixed.map((t) => t.char).join('') !== answer) break
    mixed = shuffle(tiles, rng)
  }
  if (new Set(letters).size > 1 && mixed.map((t) => t.char).join('') === answer) {
    mixed = [...mixed.slice(1), ...mixed.slice(0, 1)]
  }
  return { slots, tiles: mixed }
}

/** 下一個要填的格子位置；全部填完回傳 -1 */
export function nextSlot(slots: readonly Slot[], filled: number): number {
  let count = 0
  for (let i = 0; i < slots.length; i++) {
    if (slots[i]!.fixed) continue
    if (count === filled) return i
    count++
  }
  return -1
}
