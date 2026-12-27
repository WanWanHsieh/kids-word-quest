/** 用 Web Audio 合成的音效，不需要音檔 */
type Wave = OscillatorType

let ctx: AudioContext | null = null
let muted = false

export function setMuted(value: boolean): void {
  muted = value
}
export const isMuted = (): boolean => muted

type AudioSessionNavigator = Navigator & { audioSession?: { type: string } }

/**
 * iPad／iPhone 開靜音時，Web Audio 預設不出聲，但朗讀照樣會念。
 * 把音訊類別改成「播放」（跟看影片一樣），靜音模式下音效也會出聲。
 * 只有 iPadOS／iOS 17 以後的 Safari 支援，其他瀏覽器沒有這個設定，就略過。
 */
export function preferPlayback(
  nav: AudioSessionNavigator | undefined = globalThis.navigator,
): void {
  try {
    if (nav?.audioSession && nav.audioSession.type !== 'playback')
      nav.audioSession.type = 'playback'
  } catch {
    // 不支援就算了
  }
}

export function audio(): AudioContext | null {
  if (typeof window === 'undefined' || typeof AudioContext === 'undefined') return null
  ctx ??= new AudioContext()
  // iOS 念完英文後，音效可能停在 interrupted（不只 suspended），一律叫醒
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  return ctx
}

let unlocked = false

/**
 * 在每次點擊時確認音效是醒著的。iOS 只允許在使用者點擊的當下啟動聲音，
 * 第一次還要真的播一小段（無聲）才算解鎖。
 */
export function setupAudioUnlock(): void {
  if (unlocked || typeof window === 'undefined') return
  unlocked = true
  preferPlayback()
  const wake = () => {
    preferPlayback()
    const c = audio()
    if (!c) return
    try {
      const src = c.createBufferSource()
      src.buffer = c.createBuffer(1, 1, 22050)
      src.connect(c.destination)
      src.start(0)
    } catch {
      // 播不了不影響遊戲
    }
  }
  for (const type of ['pointerdown', 'touchend', 'keydown'] as const) {
    window.addEventListener(type, wake, { capture: true, passive: true })
  }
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
  /** 時鐘噹噹 */
  ding: () => {
    tone(880, 0, 0.5, 'sine', 0.18)
    tone(660, 0.35, 0.6, 'sine', 0.18)
  },
}
