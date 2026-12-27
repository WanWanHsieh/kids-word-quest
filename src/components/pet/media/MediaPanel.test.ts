import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { SHOWS } from '@/data/shows'
import { SONGS } from '@/lib/songs'
import MediaPanel from './MediaPanel.vue'

const box = vi.hoisted(() => ({
  playSong: vi.fn<(s: unknown) => void>(),
  stopSong: vi.fn<() => void>(),
}))
vi.mock('@/lib/jukebox', () => box)

const said = (w: ReturnType<typeof mount>) => (w.emitted('say') ?? []).map((e) => e[0])
const airing = (w: ReturnType<typeof mount>) => (w.emitted('playing') ?? []).map((e) => e[0])

describe('電視和音響的面板', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    box.playSong.mockClear()
    box.stopSong.mockClear()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it.each(SHOWS)('$en：片名當下就念，角色照順序出場，最後說再見、可以再看一次', async (show) => {
    const w = mount(MediaPanel, { props: { kind: 'tv' } })
    await w.findAll('.pick')[SHOWS.indexOf(show)]!.trigger('click')
    expect(said(w)).toEqual([show.en])
    await vi.advanceTimersByTimeAsync(40_000)
    expect(said(w)).toEqual([show.en, ...show.cast.map((a) => a.en), 'Bye-bye!'])
    expect(airing(w)).toEqual([true, false])
    await w.get('.again').trigger('click')
    expect(airing(w)).toEqual([true, false, true])
    w.unmount()
  })

  it('看到一半換一部：前一部不會再出聲', async () => {
    const onSay = vi.fn<(text: string) => void>()
    const w = mount(MediaPanel, { props: { kind: 'tv', onSay } })
    const picks = w.findAll('.pick')
    await picks[0]!.trigger('click')
    await vi.advanceTimersByTimeAsync(3000)
    await picks[2]!.trigger('click')
    await vi.advanceTimersByTimeAsync(3000)
    const heard = ['Under the sea', 'fish', 'On the farm', 'cow']
    expect(onSay.mock.calls.flat()).toEqual(heard)
    w.unmount()
    await vi.advanceTimersByTimeAsync(20_000)
    expect(onSay.mock.calls.flat()).toEqual(heard)
  })

  it('音響：點歌就放，換歌就換，再點同一首或關掉面板就停', async () => {
    const w = mount(MediaPanel, { props: { kind: 'stereo' } })
    const picks = w.findAll('.pick')
    expect(picks).toHaveLength(SONGS.length)
    await picks[0]!.trigger('click')
    await picks[1]!.trigger('click')
    expect(box.playSong.mock.calls.map((c) => c[0])).toEqual([SONGS[0], SONGS[1]])
    await picks[1]!.trigger('click')
    expect(airing(w)).toEqual([true, true, false])
    expect(box.stopSong).toHaveBeenCalledTimes(1)
    w.unmount()
    expect(box.stopSong).toHaveBeenCalledTimes(2)
  })
})
