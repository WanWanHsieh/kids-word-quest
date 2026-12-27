import { audio, isMuted } from './sfx'
import { chordsOf, lengthOf, melodyOf, type Note, type Song } from './songs'

/** 放歌：跟音效一樣用 Web Audio 合成，不需要音檔。一次一首，唱完從頭再來，直到停掉 */
let stopNow: (() => void) | null = null

export function stopSong(): void {
  stopNow?.()
  stopNow = null
}

/** 要在手指點的當下呼叫，iPad 才會出聲 */
export function playSong(song: Song): void {
  stopSong()
  const ctx = audio()
  if (!ctx || isMuted()) return
  const out = ctx.createGain()
  out.connect(ctx.destination)
  let live: OscillatorNode[] = []
  let timer = 0

  const ring = (n: Note, start: number, wave: OscillatorType, loud: number, ringOn: number) => {
    const t = start + n.at * song.beat
    const long = n.beats * song.beat * ringOn
    const osc = ctx.createOscillator()
    const vol = ctx.createGain()
    osc.type = wave
    osc.frequency.value = n.freq
    vol.gain.setValueAtTime(0.0001, t)
    vol.gain.exponentialRampToValueAtTime(loud, t + 0.015)
    vol.gain.exponentialRampToValueAtTime(0.0001, t + long)
    osc.connect(vol)
    vol.connect(out)
    osc.start(t)
    osc.stop(t + long + 0.02)
    live.push(osc)
  }
  const melody = melodyOf(song)
  const { bass, strums } = chordsOf(song)
  const seconds = lengthOf(song.melody) * song.beat

  /** 一次排好一整遍；快唱完時再排下一遍 */
  const round = (start: number) => {
    live = live.slice(-20)
    for (const n of melody) {
      ring(n, start, 'triangle', 0.24, 1.05)
      ring({ ...n, freq: n.freq * 2 }, start, 'sine', 0.05, 0.6) // 高八度一點點，像音樂盒
    }
    for (const n of bass) ring(n, start, 'triangle', 0.13, 0.9)
    for (const n of strums) ring(n, start, 'sine', 0.045, 0.7)
    const next = start + seconds + song.beat
    const wait = () => {
      const left = next - ctx.currentTime
      if (left < 0.6) round(Math.max(next, ctx.currentTime + 0.05))
      else timer = window.setTimeout(wait, Math.max(100, (left - 0.5) * 1000))
    }
    timer = window.setTimeout(wait, 500)
  }
  round(ctx.currentTime + 0.12)

  stopNow = () => {
    clearTimeout(timer)
    // 很快地變小聲再停，才不會「啪」一聲
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.03)
    for (const osc of live) {
      try {
        osc.stop(ctx.currentTime + 0.2)
      } catch {
        // 已經停了
      }
    }
    window.setTimeout(() => out.disconnect(), 300)
  }
}
