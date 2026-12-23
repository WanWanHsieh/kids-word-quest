/** 用 Web Audio 合成的音效，不需要音檔 */
type Wave = OscillatorType

let ctx: AudioContext | null = null
let muted = false

export function setMuted(value: boolean): void {
  muted = value
}

function audio(): AudioContext | null {
  if (typeof window === 'undefined' || typeof AudioContext === 'undefined') return null
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(freq: number, delay: number, dur: number, wave: Wave = 'sine', gain = 0.2): void {
  if (muted) return
  const c = audio()
  if (!c) return
  const t = c.currentTime + delay
  const osc = c.createOscillator()
  const vol = c.createGain()
  osc.type = wave
  osc.frequency.setValueAtTime(freq, t)
  vol.gain.setValueAtTime(0.0001, t)
  vol.gain.exponentialRampToValueAtTime(gain, t + 0.02)
  vol.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(vol)
  vol.connect(c.destination)
  osc.start(t)
  osc.stop(t + dur + 0.05)
}

export const sfx = {
  ok: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.3, 'triangle', 0.22)),
  no: () => {
    tone(320, 0, 0.2, 'sine', 0.15)
    tone(250, 0.15, 0.3, 'sine', 0.15)
  },
  tap: () => tone(700, 0, 0.08, 'square', 0.06),
  pop: () => {
    tone(500, 0, 0.1, 'sine', 0.2)
    tone(900, 0.05, 0.1, 'sine', 0.15)
  },
  star: (i: number) => tone(660 * Math.pow(1.26, i), 0, 0.4, 'triangle', 0.25),
  win: () =>
    [523, 659, 784, 659, 784, 1047, 1319].forEach((f, i) =>
      tone(f, i * 0.11, 0.35, 'triangle', 0.22),
    ),
  lock: () => tone(180, 0, 0.2, 'sawtooth', 0.08),
}
