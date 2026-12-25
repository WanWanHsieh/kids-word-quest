import type { Word } from '@/types/content'

/*
 * 寵物說課本句子（2026-12-25）：說完 3 個單字後，用其中一個字的例句說一句。
 * 只是聽，不算複習，不會改進度。
 */

/** 從剛聽過的字裡挑一個有中文翻譯的例句；都沒有就回傳 null */
export function pickSentence(heard: readonly Word[], rng: () => number = Math.random): Word | null {
  const list = heard.filter((w) => w.ex && w.exZh)
  return list[Math.floor(rng() * list.length)] ?? null
}

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** 一個字在句子裡可能的樣子：單複數（doctors → doctor）、動詞變化（cry → cries、write → writing） */
function forms(w: string): string {
  if (/[^aeiou]y$/i.test(w)) return `${escape(w.slice(0, -1))}(?:y|ies|ying)`
  if (/[^e]e$/i.test(w)) return `${escape(w.slice(0, -1))}(?:e|es|ing)`
  // 太短的（is、bus）和 ss 結尾的（glass）本來就有 s，不能拿掉
  const base = w.length > 3 && /[^s]s$/i.test(w) ? w.slice(0, -1) : w
  return `${escape(base)}(?:s|es|ing)?`
}

/** 把句子切成 [前面, 那個單字, 後面]，單字要畫底線；找不到就整句放前面 */
export function markWord(
  word: Pick<Word, 'en' | 'alt' | 'ex'> & Partial<Pick<Word, 'pic'>>,
): [string, string, string] {
  // 課本的例句常直接寫數字（seventy → 70 years old）
  const digits = word.pic?.kind === 'numeral' ? String(word.pic.n) : undefined
  for (const w of [word.en, word.alt, digits]) {
    if (!w) continue
    // 前後不能還是字母或數字，才不會標到別的字中間。
    // 不用 lookbehind：iOS 16.4 以前的 Safari 不支援
    const m = new RegExp(
      `(^|[^a-z0-9])(${w.split(' ').map(forms).join(' ')})(?![a-z0-9])`,
      'i',
    ).exec(word.ex)
    if (!m) continue
    const at = m.index + m[1]!.length
    const hit = m[2]!
    return [word.ex.slice(0, at), hit, word.ex.slice(at + hit.length)]
  }
  return [word.ex, '', '']
}
