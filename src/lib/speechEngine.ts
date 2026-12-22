import type { SpeechStatus } from '@/types/game'

export type { SpeechStatus }
export type DetectResult = Exclude<SpeechStatus, 'checking'>
export type SpeakOutcome = 'ended' | 'interrupted' | 'not-started' | 'error'

export interface SpeechEnv {
  /** 注入假 synth；undefined＝使用瀏覽器的 speechSynthesis，null＝明確表示不支援 */
  synth?: SpeechSynthesis | null
  /** 注入假 Utterance 建構式；undefined＝使用瀏覽器的 SpeechSynthesisUtterance */
  Utterance?: typeof SpeechSynthesisUtterance | null
}

export interface SpeechEngine {
  detect(): Promise<DetectResult>
  speak(text: string): Promise<SpeakOutcome>
  speakSequence(texts: readonly string[], onIndex: (index: number) => void): Promise<SpeakOutcome>
  stop(): void
}

/** 朗讀速度略慢，方便幼兒聽清（ui.md 第 9 節） */
export const SPEECH_RATE = 0.85
/** 偵測英文語音的輪詢間隔與上限（iOS 常不觸發 voiceschanged） */
export const DETECT_POLL_MS = 250
export const DETECT_TIMEOUT_MS = 2000
/** 呼叫 speak 後多久沒收到 start 事件就視為被擋 */
export const NOT_STARTED_MS = 1500

function normalizeLang(lang: string): string {
  return lang.replace('_', '-').toLowerCase()
}

/** 選聲：en-US → en-GB → 任一 en-* */
export function pickEnglishVoice(
  voices: readonly SpeechSynthesisVoice[],
): SpeechSynthesisVoice | undefined {
  const english = voices.filter((v) => normalizeLang(v.lang).startsWith('en'))
  return (
    english.find((v) => normalizeLang(v.lang) === 'en-us') ??
    english.find((v) => normalizeLang(v.lang) === 'en-gb') ??
    english[0]
  )
}

export function createSpeechEngine(env: SpeechEnv = {}): SpeechEngine {
  /** 每次新朗讀或停止都遞增；舊 utterance 的回呼以此判斷是否過期 */
  let generation = 0
  /** 進行中的朗讀；新朗讀開始時一律先以 interrupted 結算它們 */
  const pending = new Set<(outcome: SpeakOutcome) => void>()
  /** 保留 utterance 參照直到結束，避免 Chrome 回收 utterance 導致 onend 不觸發 */
  const active = new Set<SpeechSynthesisUtterance>()

  function getSynth(): SpeechSynthesis | null {
    if (env.synth !== undefined) return env.synth
    try {
      return typeof speechSynthesis === 'undefined' ? null : speechSynthesis
    } catch {
      return null
    }
  }

  function getUtterance(): typeof SpeechSynthesisUtterance | null {
    if (env.Utterance !== undefined) return env.Utterance
    return typeof SpeechSynthesisUtterance === 'undefined' ? null : SpeechSynthesisUtterance
  }

  function getVoices(synth: SpeechSynthesis): SpeechSynthesisVoice[] {
    try {
      return synth.getVoices()
    } catch {
      return []
    }
  }

  function safeCancel(synth: SpeechSynthesis): void {
    try {
      synth.cancel()
    } catch {
      // 取消失敗不影響流程
    }
  }

  /** 取消正在進行的朗讀並開新一代；回傳新的 generation */
  function begin(synth: SpeechSynthesis | null): number {
    generation += 1
    if (synth) safeCancel(synth)
    for (const settle of pending) settle('interrupted')
    return generation
  }

  function detect(): Promise<DetectResult> {
    const synth = getSynth()
    if (!synth || !getUtterance()) return Promise.resolve('unavailable')
    const target: SpeechSynthesis = synth
    const hasEnglish = () => pickEnglishVoice(getVoices(target)) !== undefined
    if (hasEnglish()) return Promise.resolve('available')

    return new Promise<DetectResult>((resolve) => {
      let done = false
      let elapsed = 0
      function finish(result: DetectResult) {
        if (done) return
        done = true
        clearInterval(timer)
        target.removeEventListener?.('voiceschanged', check)
        resolve(result)
      }
      function check() {
        if (hasEnglish()) finish('available')
      }
      const timer = setInterval(() => {
        elapsed += DETECT_POLL_MS
        check()
        if (elapsed >= DETECT_TIMEOUT_MS) finish('unavailable')
      }, DETECT_POLL_MS)
      target.addEventListener?.('voiceschanged', check)
    })
  }

  /** 念一段話；不取消前一段（由呼叫端先 begin）。gen 過期則視為被中斷 */
  function utter(
    synth: SpeechSynthesis,
    Utterance: typeof SpeechSynthesisUtterance,
    text: string,
    gen: number,
  ): Promise<SpeakOutcome> {
    return new Promise<SpeakOutcome>((resolve) => {
      if (gen !== generation) {
        resolve('interrupted')
        return
      }
      let settled = false
      let started = false
      let startTimer: ReturnType<typeof setTimeout> | undefined
      let utterance: SpeechSynthesisUtterance | null = null

      const settle = (outcome: SpeakOutcome) => {
        if (settled) return
        settled = true
        if (startTimer !== undefined) clearTimeout(startTimer)
        pending.delete(settle)
        if (utterance) active.delete(utterance)
        resolve(outcome)
      }
      pending.add(settle)

      try {
        const u = new Utterance(text)
        const voice = pickEnglishVoice(getVoices(synth))
        if (voice) u.voice = voice
        u.lang = voice?.lang ?? 'en-US'
        u.rate = SPEECH_RATE
        u.onstart = () => {
          if (gen !== generation) return
          started = true
          if (startTimer !== undefined) clearTimeout(startTimer)
        }
        u.onend = () => settle(gen === generation ? 'ended' : 'interrupted')
        u.onerror = (event) => {
          if (gen !== generation) return settle('interrupted')
          const reason = (event as SpeechSynthesisErrorEvent).error
          if (reason === 'not-allowed') {
            safeCancel(synth)
            return settle('not-started')
          }
          if (reason === 'interrupted' || reason === 'canceled') return settle('interrupted')
          return settle('error')
        }
        utterance = u
        active.add(u)
        startTimer = setTimeout(() => {
          if (started || settled) return
          safeCancel(synth)
          settle('not-started')
        }, NOT_STARTED_MS)
        synth.speak(u)
      } catch {
        settle('error')
      }
    })
  }

  async function speak(text: string): Promise<SpeakOutcome> {
    const synth = getSynth()
    const Utterance = getUtterance()
    if (!synth || !Utterance) return 'error'
    const gen = begin(synth)
    return utter(synth, Utterance, text, gen)
  }

  async function speakSequence(
    texts: readonly string[],
    onIndex: (index: number) => void,
  ): Promise<SpeakOutcome> {
    const synth = getSynth()
    const Utterance = getUtterance()
    if (!synth || !Utterance) return 'error'
    const gen = begin(synth)
    for (let i = 0; i < texts.length; i++) {
      if (gen !== generation) return 'interrupted'
      onIndex(i)
      const outcome = await utter(synth, Utterance, texts[i] as string, gen)
      if (outcome !== 'ended') return outcome
    }
    return gen === generation ? 'ended' : 'interrupted'
  }

  function stop(): void {
    begin(getSynth())
  }

  return { detect, speak, speakSequence, stop }
}
