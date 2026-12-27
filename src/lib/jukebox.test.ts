import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { lengthOf, SONGS } from './songs'

const made: { stop: ReturnType<typeof vi.fn> }[] = []
const now = { t: 0 }
class FakeAudio {
  state = 'running'
  destination = {}
  get currentTime() {
    return now.t
  }
  createGain() {
    const gain = {
      setValueAtTime() {},
      exponentialRampToValueAtTime() {},
      setTargetAtTime() {},
    }
    return { gain, connect() {}, disconnect() {} }
  }
  createOscillator() {
    const osc = { frequency: {}, connect() {}, start() {}, stop: vi.fn<() => void>() }
    made.push(osc)
    return osc
  }
}

describe('放歌', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('AudioContext', FakeAudio)
    vi.resetModules()
    made.length = now.t = 0
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })
  const run = async (seconds: number) => {
    for (let i = 0; i < seconds * 10; i++) {
      now.t += 0.1
      await vi.advanceTimersByTimeAsync(100)
    }
  }

  it('唱完從頭再來；停掉後不會再唱', async () => {
    const { playSong, stopSong } = await import('./jukebox')
    const song = SONGS[0]!
    playSong(song)
    const once = made.length
    expect(once).toBeGreaterThan(50)
    await run(lengthOf(song.melody) * song.beat + 2)
    expect(made).toHaveLength(once * 2)
    stopSong()
    await run(60)
    expect(made).toHaveLength(once * 2)
  })

  it('關掉聲音時不放', async () => {
    const { setMuted } = await import('./sfx')
    const { playSong } = await import('./jukebox')
    setMuted(true)
    playSong(SONGS[0]!)
    expect(made).toHaveLength(0)
  })
})
