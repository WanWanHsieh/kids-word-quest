import type { PhonicsPart, SoundId, WordPhonics } from '@/types/phonics'
import { SOUNDS } from './sounds'

/**
 * 把簡寫轉成拆法。格式：「字母:音」用空白分開，不發音寫「字母:-」，
 * 兩個英文字之間放「|」。例如 'c:k a:ae t:t'、'f:f i:eye v:v e:-'、
 * 'p:p e:eh n:n c:s i:schwa l:l | c:k a:ay s:s e:-'。不照規則念的字寫 'sight'。
 */
export function parsePhonics(src: string): WordPhonics {
  if (src.trim() === 'sight') return 'sight'
  return src.split('|').map((chunk) =>
    chunk
      .trim()
      .split(/\s+/)
      .map((tok): PhonicsPart => {
        const bits = tok.split(':')
        const [letters = '', sound = ''] = bits
        if (bits.length !== 2 || !letters || !sound) throw new Error(`自然發音格式錯誤：${tok}`)
        if (sound === '-') return { letters, sound: null }
        if (!(sound in SOUNDS)) throw new Error(`自然發音沒有這個音：${sound}`)
        return { letters, sound: sound as SoundId }
      }),
  )
}

/** 拆法的字母接回去，應該要等於單字本身（不分大小寫；字跟字之間一個空白） */
export function joinLetters(ph: WordPhonics): string {
  if (ph === 'sight') return ''
  return ph.map((parts) => parts.map((p) => p.letters).join('')).join(' ')
}
