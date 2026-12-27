/*
 * 音響的歌（2026-12-27）：都是很久以前的老兒歌，旋律沒有版權。
 * 音符寫法「音名:幾拍」，例如 C4:1、G4:0.5；和弦寫法「和弦:幾拍」。旋律和和弦的總拍數要一樣。
 */
export interface Song {
  id: string
  en: string
  name: string
  zy: string
  icon: string
  /** 一拍幾秒 */
  beat: number
  /** 每幾拍彈一下和弦 */
  strum: number
  melody: string
  chords: string
}

const TWINKLE_A = 'C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2 F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2'
const TWINKLE_B = 'G4:1 G4:1 F4:1 F4:1 E4:1 E4:1 D4:2'
const TWINKLE_AC = 'C:4 F:2 C:2 F:2 C:2 G:2 C:2'
const TWINKLE_BC = 'C:2 F:2 C:2 G:2'
const FARM = 'G4:1 G4:1 G4:1 D4:1 E4:1 E4:1 D4:2 B4:1 B4:1 A4:1 A4:1'
const FARM_C = 'G:4 C:2 G:2 G:2 D:2'

export const SONGS: readonly Song[] = [
  {
    id: 'twinkle',
    en: 'Twinkle, Twinkle',
    name: '小星星',
    zy: 'ㄒㄧㄠˇ ㄒㄧㄥ ㄒㄧㄥ',
    icon: '⭐',
    beat: 0.5,
    strum: 1,
    melody: `${TWINKLE_A} ${TWINKLE_B} ${TWINKLE_B} ${TWINKLE_A}`,
    chords: `${TWINKLE_AC} ${TWINKLE_BC} ${TWINKLE_BC} ${TWINKLE_AC}`,
  },
  {
    id: 'tigers',
    en: 'Are You Sleeping?',
    name: '兩隻老虎',
    zy: 'ㄌㄧㄤˇ ㄓ ㄌㄠˇ ㄏㄨˇ',
    icon: '🐯',
    beat: 0.46,
    strum: 1,
    melody: [
      'C4:1 D4:1 E4:1 C4:1 C4:1 D4:1 E4:1 C4:1',
      'E4:1 F4:1 G4:2 E4:1 F4:1 G4:2',
      'G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:1 C4:1 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:1 C4:1',
      'C4:1 G3:1 C4:2 C4:1 G3:1 C4:2',
    ].join(' '),
    chords: 'C:16 C:4 C:4 C:1 G:1 C:2 C:1 G:1 C:2',
  },
  {
    id: 'row',
    en: 'Row Your Boat',
    name: '划船歌',
    zy: 'ㄏㄨㄚˊ ㄔㄨㄢˊ ㄍㄜ',
    icon: '🚣',
    beat: 0.22,
    strum: 3,
    melody: [
      'C4:3 C4:3 C4:2 D4:1 E4:3 E4:2 D4:1 E4:2 F4:1 G4:6',
      'C5:1 C5:1 C5:1 G4:1 G4:1 G4:1 E4:1 E4:1 E4:1 C4:1 C4:1 C4:1',
      'G4:2 F4:1 E4:2 D4:1 C4:6',
    ].join(' '),
    chords: 'C:24 C:12 G:6 C:6',
  },
  {
    id: 'farm',
    en: 'Old MacDonald',
    name: '王老先生',
    zy: 'ㄨㄤˊ ㄌㄠˇ ㄒㄧㄢ ˙ㄕㄥ',
    icon: '🐮',
    beat: 0.42,
    strum: 1,
    melody: [
      `${FARM} G4:4`,
      `${FARM} G4:3 D4:0.5 D4:0.5`,
      'G4:1 G4:1 G4:1 D4:0.5 D4:0.5 G4:1 G4:1 G4:2',
      'G4:0.5 G4:0.5 G4:1 G4:0.5 G4:0.5 G4:1 G4:0.5 G4:0.5 G4:0.5 G4:0.5 G4:1 G4:1',
      `${FARM} G4:4`,
    ].join(' '),
    chords: `${FARM_C} G:4 ${FARM_C} G:4 G:16 ${FARM_C} G:4`,
  },
]

/** 一個音：幾拍的時候開始、多長、多高（Hz） */
export interface Note {
  at: number
  beats: number
  freq: number
}
const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
/** 名字和第幾個八度 → Hz（A4 = 440） */
export const pitch = (name: string, octave: number, up = 0): number =>
  440 * 2 ** ((STEPS[name]! + up - 9) / 12 + octave - 4)

const tokens = (line: string): [string, number][] =>
  line.split(' ').map((t) => {
    const [name, beats] = t.split(':')
    return [name!, Number(beats)]
  })

export function melodyOf(song: Song): Note[] {
  let at = 0
  return tokens(song.melody).map(([n, beats]) => {
    const note = { at, beats, freq: pitch(n[0]!, Number(n[1])) }
    at += beats
    return note
  })
}
/** 伴奏：每個和弦先彈低音，之後每隔 strum 拍彈三和弦（都是大調和弦） */
export function chordsOf(song: Song): { bass: Note[]; strums: Note[] } {
  const bass: Note[] = []
  const strums: Note[] = []
  let at = 0
  for (const [n, beats] of tokens(song.chords)) {
    for (let b = 0; b < beats; b += song.strum) {
      const long = Math.min(song.strum, beats - b)
      if (b % (song.strum * 2) === 0) bass.push({ at: at + b, beats: long, freq: pitch(n, 2) })
      else {
        for (const up of [0, 4, 7]) {
          strums.push({ at: at + b, beats: long, freq: pitch(n, 3, up) })
        }
      }
    }
    at += beats
  }
  return { bass, strums }
}
/** 整首幾拍 */
export const lengthOf = (line: string): number => tokens(line).reduce((sum, [, b]) => sum + b, 0)
