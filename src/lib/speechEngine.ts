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
  /** 目前可以選的英文聲音（好聽的排前面） */
  voices(): SpeechSynthesisVoice[]
  /** 大人選的聲音（voiceURI）；null＝自動挑 */
  setPreferredVoice(uri: string | null): void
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

/**
 * iPhone／iPad／Mac 內建的搞怪聲音和機器人腔聲音（lang 都是 en-US，常排在清單最前面）。
 * 用名字的第一個詞比對，例如「Eddy (English (US))」→ eddy。
 */
const ODD_VOICES = new Set([
  'albert',
  'bad',
  'bahh',
  'bells',
  'boing',
  'bubbles',
  'cellos',
  'deranged',
  'good',
  'hysterical',
  'jester',
  'junior',
  'organ',
  'pipe',
  'princess',
  'ralph',
  'fred',
  'kathy',
  'superstar',
  'trinoids',
  'whisper',
  'wobble',
  'zarvox',
  // iOS 17 起的 Eloquence 聲音，聽起來像舊式機器人
  'eddy',
  'flo',
  'grandma',
  'grandpa',
  'reed',
  'rocko',
  'sandy',
  'shelley',
])

/** 聽起來自然、適合小孩的美式聲音（各平台常見的） */
const NICE_VOICES = new Set([
  'samantha',
  'ava',
  'allison',
  'susan',
  'zoe',
  'nicky',
  'evan',
  'nathan',
  'tom',
  'joelle',
  'noelle',
  'aria',
  'jenny',
  'ana',
  'michelle',
])

function firstWord(name: string): string {
  return (name.trim().split(/[\s(]/)[0] ?? '').toLowerCase()
}

function isEnglish(v: SpeechSynthesisVoice): boolean {
  return normalizeLang(v.lang).startsWith('en')
}

export function isOddVoice(v: SpeechSynthesisVoice): boolean {
  return ODD_VOICES.has(firstWord(v.name ?? ''))
}

/** 分數越高越好：高品質版 > 常見好聽的名字 > 美式 > 英式 */
function voiceScore(v: SpeechSynthesisVoice): number {
  const name = `${v.name ?? ''} ${v.voiceURI ?? ''}`.toLowerCase()
  const lang = normalizeLang(v.lang)
  let score = 0
  if (name.includes('premium')) score += 40
  else if (name.includes('enhanced')) score += 30
  else if (/natural|neural|online/.test(name)) score += 30
  else if (name.includes('google')) score += 20
  if (NICE_VOICES.has(firstWord(v.name ?? ''))) score += 15
  if (lang === 'en-us') score += 10
  else if (lang === 'en-gb') score += 5
  return score
}

/** 可以選的英文聲音：拿掉搞怪聲音，好聽的排前面（同分照原順序） */
export function listEnglishVoices(voices: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  const seen = new Set<string>()
  return voices
    .filter((v) => isEnglish(v) && !isOddVoice(v))
    .filter((v) => {
      const key = v.voiceURI || v.name
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .map((v, i) => ({ v, i, s: voiceScore(v) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.v)
}

/**
 * 選聲：大人在設定選過的聲音 → 清單裡最好聽的 → 都是搞怪聲音時才退而求其次。
 * preferred 是 voiceURI；找不到（換了裝置、聲音被刪）就自動挑。
 */
export function pickEnglishVoice(
  voices: readonly SpeechSynthesisVoice[],
  preferred?: string | null,
): SpeechSynthesisVoice | undefined {
  const usable = listEnglishVoices(voices)
  if (preferred) {
    const chosen = usable.find((v) => (v.voiceURI || v.name) === preferred)
    if (chosen) return chosen
  }
  return usable[0] ?? voices.find(isEnglish)
}

export function createSpeechEngine(env: SpeechEnv = {}): SpeechEngine {
  /** 每次新朗讀或停止都遞增；舊 utterance 的回呼以此判斷是否過期 */
  let generation = 0
  /** 進行中的朗讀；新朗讀開始時一律先以 interrupted 結算它們 */
  const pending = new Set<(outcome: SpeakOutcome) => void>()
  /** 保留 utterance 參照直到結束，避免 Chrome 回收 utterance 導致 onend 不觸發 */
  const active = new Set<SpeechSynthesisUtterance>()
  let preferred: string | null = null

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
        const voice = pickEnglishVoice(getVoices(synth), preferred)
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

  function voices(): SpeechSynthesisVoice[] {
    const synth = getSynth()
    return synth ? listEnglishVoices(getVoices(synth)) : []
  }

  function setPreferredVoice(uri: string | null): void {
    preferred = uri
  }

  return { detect, speak, speakSequence, stop, voices, setPreferredVoice }
}
