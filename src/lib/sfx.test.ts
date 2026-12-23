import { describe, expect, it } from 'vitest'
import { preferPlayback } from './sfx'

describe('preferPlayback', () => {
  it('支援 audioSession 時改成 playback，靜音模式也出聲', () => {
    const nav = { audioSession: { type: 'auto' } } as unknown as Navigator & {
      audioSession: { type: string }
    }
    preferPlayback(nav)
    expect(nav.audioSession.type).toBe('playback')
  })

  it('不支援時不出錯', () => {
    expect(() => preferPlayback({} as Navigator)).not.toThrow()
    expect(() => preferPlayback(undefined)).not.toThrow()
  })
})
