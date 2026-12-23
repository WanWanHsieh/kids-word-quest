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

/** 吹氣音（無聲擦音）用濾過的雜訊合成；瀏覽器語音念不出單獨的 th、s 這類音 */
export type HissKind = 'th' | 's' | 'f' | 'sh' | 'h'
const HISS: Record<HissKind, { hp: number; lp: number; peak?: number; gain: number }> = {
  s: { hp: 4000, lp: 11000, peak: 6500, gain: 0.35 },
  sh: { hp: 1600, lp: 5000, peak: 2600, gain: 0.4 },
  f: { hp: 1200, lp: 9000, gain: 0.12 },
  th: { hp: 1400, lp: 7500, gain: 0.16 },
  h: { hp: 400, lp: 2500, peak: 1200, gain: 0.18 },
}
export function hiss(kind: HissKind, dur = 0.6): Promise<void> {
  const c = audio()
  if (!c) return Promise.resolve()
  const spec = HISS[kind]
  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
  const src = c.createBufferSource()
  src.buffer = buf
  const hp = c.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.value = spec.hp
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = spec.lp
  let last: AudioNode = lp
  src.connect(hp)
  hp.connect(lp)
  if (spec.peak) {
    const pk = c.createBiquadFilter()
    pk.type = 'peaking'
    pk.frequency.value = spec.peak
    pk.Q.value = 1.2
    pk.gain.value = 10
    lp.connect(pk)
    last = pk
  }
  const vol = c.createGain()
  const t = c.currentTime
  vol.gain.setValueAtTime(0.0001, t)
  vol.gain.exponentialRampToValueAtTime(spec.gain, t + 0.06)
  vol.gain.setValueAtTime(spec.gain, t + dur - 0.12)
  vol.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  last.connect(vol)
  vol.connect(c.destination)
  src.start(t)
  src.stop(t + dur)
  return new Promise((resolve) => {
    src.onended = () => resolve()
  })
}
