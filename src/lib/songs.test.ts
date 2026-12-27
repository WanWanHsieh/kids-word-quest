import { describe, expect, it } from 'vitest'
import { chordsOf, lengthOf, melodyOf, pitch, SONGS } from './songs'

describe('音響的歌', () => {
  it('音高：A4 是 440，C4 約 261.6', () => {
    expect(pitch('A', 4)).toBeCloseTo(440)
    expect(pitch('C', 4)).toBeCloseTo(261.63, 1)
    expect(pitch('C', 5)).toBeCloseTo(523.25, 1)
  })

  it.each(SONGS)('$en：每個音都認得，旋律和伴奏一樣長、是整數小節', (song) => {
    const bar = song.strum === 3 ? 6 : 4
    const beats = lengthOf(song.melody)
    expect(beats).toBe(lengthOf(song.chords))
    expect(beats % bar).toBe(0)
    const { bass, strums } = chordsOf(song)
    for (const n of [...melodyOf(song), ...bass, ...strums]) {
      expect(n.freq).toBeGreaterThan(60)
      expect(n.freq).toBeLessThan(1100)
      expect(n.beats).toBeGreaterThan(0)
      expect(n.at + n.beats).toBeLessThanOrEqual(beats)
    }
  })

  it('id 不重複', () => {
    expect(new Set(SONGS.map((s) => s.id)).size).toBe(SONGS.length)
  })
})
