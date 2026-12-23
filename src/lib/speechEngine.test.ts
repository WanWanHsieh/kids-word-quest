import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  NOT_STARTED_MS,
  SPEECH_RATE,
  createSpeechEngine,
  listEnglishVoices,
  pickEnglishVoice,
  type SpeechEnv,
} from './speechEngine'

class FakeUtterance {
  text: string
  lang = ''
  rate = 1
  voice: SpeechSynthesisVoice | null = null
  onstart: (() => void) | null = null
  onend: (() => void) | null = null
  onerror: ((event: { error: string }) => void) | null = null
  constructor(text = '') {
    this.text = text
  }
}

function voice(lang: string, name = lang): SpeechSynthesisVoice {
  return { lang, name } as SpeechSynthesisVoice
}

class FakeSynth {
  voices: SpeechSynthesisVoice[]
  spoken: FakeUtterance[] = []
  cancelCount = 0
  throwOnSpeak = false
  private listeners = new Set<() => void>()
  constructor(voices: SpeechSynthesisVoice[] = [voice('en-US')]) {
    this.voices = voices
  }
  getVoices() {
    return this.voices
  }
  speak(u: FakeUtterance) {
    if (this.throwOnSpeak) throw new Error('boom')
    this.spoken.push(u)
  }
  cancel() {
    this.cancelCount += 1
  }
  addEventListener(_type: string, fn: () => void) {
    this.listeners.add(fn)
  }
  removeEventListener(_type: string, fn: () => void) {
    this.listeners.delete(fn)
  }
  emitVoicesChanged() {
    for (const fn of this.listeners) fn()
  }
  get listenerCount() {
    return this.listeners.size
  }
  last(): FakeUtterance {
    return this.spoken[this.spoken.length - 1] as FakeUtterance
  }
}

function setup(voices?: SpeechSynthesisVoice[]) {
  const synth = new FakeSynth(voices)
  const env: SpeechEnv = {
    synth: synth as unknown as SpeechSynthesis,
    Utterance: FakeUtterance as unknown as typeof SpeechSynthesisUtterance,
  }
  return { synth, engine: createSpeechEngine(env) }
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('pickEnglishVoice', () => {
  it('優先 en-US，其次 en-GB，再其次任一 en-*', () => {
    expect(pickEnglishVoice([voice('en-AU'), voice('en-GB'), voice('en-US')])?.lang).toBe('en-US')
    expect(pickEnglishVoice([voice('zh-TW'), voice('en-AU'), voice('en-GB')])?.lang).toBe('en-GB')
    expect(pickEnglishVoice([voice('zh-TW'), voice('en-AU')])?.lang).toBe('en-AU')
  })

  it('跳過 iPad 的搞怪聲音和機器人腔，改挑好聽的', () => {
    const list = [
      voice('en-US', 'Albert'),
      voice('en-US', 'Bad News'),
      voice('en-US', 'Eddy (English (US))'),
      voice('en-US', 'Fred'),
      voice('en-US', 'Samantha'),
    ]
    expect(pickEnglishVoice(list)?.name).toBe('Samantha')
    expect(listEnglishVoices(list).map((v) => v.name)).toEqual(['Samantha'])
  })

  it('高品質版排在一般版前面；美式排在英式前面', () => {
    const list = [
      voice('en-GB', 'Daniel'),
      voice('en-US', 'Samantha'),
      voice('en-US', 'Ava (Enhanced)'),
      voice('en-US', 'Zoe (Premium)'),
    ]
    expect(listEnglishVoices(list).map((v) => v.name)).toEqual([
      'Zoe (Premium)',
      'Ava (Enhanced)',
      'Samantha',
      'Daniel',
    ])
  })

  it('大人選過的聲音優先；找不到就自動挑', () => {
    const list = [voice('en-US', 'Samantha'), voice('en-GB', 'Daniel')]
    expect(pickEnglishVoice(list, 'Daniel')?.name).toBe('Daniel')
    expect(pickEnglishVoice(list, 'Gone')?.name).toBe('Samantha')
    // 搞怪聲音就算被記住也不會選到
    expect(pickEnglishVoice([...list, voice('en-US', 'Bells')], 'Bells')?.name).toBe('Samantha')
  })

  it('只有搞怪聲音時，退而求其次照樣念', () => {
    expect(pickEnglishVoice([voice('zh-TW'), voice('en-US', 'Albert')])?.name).toBe('Albert')
  })

  it('同一個聲音重複出現只列一次', () => {
    expect(
      listEnglishVoices([voice('en-US', 'Samantha'), voice('en-US', 'Samantha')]),
    ).toHaveLength(1)
  })

  it('支援 Android 的 en_US 寫法；沒有英文語音回 undefined', () => {
    expect(pickEnglishVoice([voice('en_US')])?.lang).toBe('en_US')
    expect(pickEnglishVoice([voice('zh-TW'), voice('ja-JP')])).toBeUndefined()
    expect(pickEnglishVoice([])).toBeUndefined()
  })
})

describe('detect', () => {
  it('沒有 speechSynthesis → unavailable（AC-2.6）', async () => {
    const engine = createSpeechEngine({ synth: null })
    await expect(engine.detect()).resolves.toBe('unavailable')
  })

  it('沒有 Utterance 建構式 → unavailable', async () => {
    const engine = createSpeechEngine({
      synth: new FakeSynth() as unknown as SpeechSynthesis,
      Utterance: null,
    })
    await expect(engine.detect()).resolves.toBe('unavailable')
  })

  it('已有英文語音 → 立即 available', async () => {
    const { engine } = setup([voice('zh-TW'), voice('en-GB')])
    await expect(engine.detect()).resolves.toBe('available')
  })

  it('語音稍後才載入：輪詢到後 available，並清掉監聽', async () => {
    const { synth, engine } = setup([])
    const result = engine.detect()
    await vi.advanceTimersByTimeAsync(500)
    synth.voices = [voice('en-US')]
    await vi.advanceTimersByTimeAsync(250)
    await expect(result).resolves.toBe('available')
    expect(synth.listenerCount).toBe(0)
  })

  it('voiceschanged 事件到達時立即 available', async () => {
    const { synth, engine } = setup([])
    const result = engine.detect()
    synth.voices = [voice('en-US')]
    synth.emitVoicesChanged()
    await expect(result).resolves.toBe('available')
  })

  it('2 秒內都沒有英文語音 → unavailable（AC-2.6）', async () => {
    const { synth, engine } = setup([voice('zh-TW')])
    let result: string | undefined
    void engine.detect().then((r) => (result = r))
    await vi.advanceTimersByTimeAsync(1750)
    expect(result).toBeUndefined()
    await vi.advanceTimersByTimeAsync(250)
    expect(result).toBe('unavailable')
    expect(synth.listenerCount).toBe(0)
  })

  it('getVoices 丟例外時視為沒有語音', async () => {
    const { synth, engine } = setup([])
    synth.getVoices = () => {
      throw new Error('x')
    }
    const result = engine.detect()
    await vi.advanceTimersByTimeAsync(2000)
    await expect(result).resolves.toBe('unavailable')
  })
})

describe('speak', () => {
  it('以 rate 0.85、選到的英文語音朗讀，結束回 ended', async () => {
    const { synth, engine } = setup([voice('en-GB'), voice('en-US')])
    const p = engine.speak('bear')
    const u = synth.last()
    expect(u.text).toBe('bear')
    expect(u.rate).toBe(SPEECH_RATE)
    expect(u.lang).toBe('en-US')
    expect(u.voice?.lang).toBe('en-US')
    u.onstart?.()
    u.onend?.()
    await expect(p).resolves.toBe('ended')
  })

  it('沒有 synth → error', async () => {
    await expect(createSpeechEngine({ synth: null }).speak('x')).resolves.toBe('error')
  })

  it('每次 speak 先 cancel', async () => {
    const { synth, engine } = setup()
    void engine.speak('a')
    expect(synth.cancelCount).toBe(1)
  })

  it('連續 speak：前一段回 interrupted，只有最後一段有效，舊回呼不影響新的（AC-5.10）', async () => {
    const { synth, engine } = setup()
    const first = engine.speak('one')
    const old = synth.last()
    const second = engine.speak('two')
    const latest = synth.last()
    await expect(first).resolves.toBe('interrupted')

    old.onstart?.()
    old.onend?.()
    old.onerror?.({ error: 'interrupted' })
    let secondResult: string | undefined
    void second.then((r) => (secondResult = r))
    await vi.advanceTimersByTimeAsync(0)
    expect(secondResult).toBeUndefined()

    latest.onstart?.()
    latest.onend?.()
    await expect(second).resolves.toBe('ended')
  })

  it('舊 utterance 在新朗讀之後才觸發 not-allowed 也不影響新的', async () => {
    const { synth, engine } = setup()
    void engine.speak('one')
    const old = synth.last()
    const second = engine.speak('two')
    old.onerror?.({ error: 'not-allowed' })
    synth.last().onstart?.()
    synth.last().onend?.()
    await expect(second).resolves.toBe('ended')
  })

  it('1.5 秒內沒有 start → not-started 並 cancel（AC-5.9）', async () => {
    const { synth, engine } = setup()
    const p = engine.speak('bear')
    const before = synth.cancelCount
    await vi.advanceTimersByTimeAsync(NOT_STARTED_MS)
    await expect(p).resolves.toBe('not-started')
    expect(synth.cancelCount).toBe(before + 1)
  })

  it('收到 start 後不會被判定 not-started，等到結束', async () => {
    const { synth, engine } = setup()
    const p = engine.speak('bear')
    await vi.advanceTimersByTimeAsync(1000)
    synth.last().onstart?.()
    await vi.advanceTimersByTimeAsync(5000)
    synth.last().onend?.()
    await expect(p).resolves.toBe('ended')
  })

  it('error not-allowed → not-started', async () => {
    const { synth, engine } = setup()
    const p = engine.speak('bear')
    synth.last().onerror?.({ error: 'not-allowed' })
    await expect(p).resolves.toBe('not-started')
  })

  it('interrupted／canceled → interrupted；其他錯誤 → error', async () => {
    const { synth, engine } = setup()
    const a = engine.speak('a')
    synth.last().onerror?.({ error: 'interrupted' })
    await expect(a).resolves.toBe('interrupted')
    const b = engine.speak('b')
    synth.last().onerror?.({ error: 'canceled' })
    await expect(b).resolves.toBe('interrupted')
    const c = engine.speak('c')
    synth.last().onerror?.({ error: 'synthesis-failed' })
    await expect(c).resolves.toBe('error')
    const d = engine.speak('d')
    synth.last().onerror?.({ error: 'audio-busy' })
    await expect(d).resolves.toBe('error')
  })

  it('synth.speak 丟例外 → error，且不留下計時器造成後續結果', async () => {
    const { synth, engine } = setup()
    synth.throwOnSpeak = true
    await expect(engine.speak('x')).resolves.toBe('error')
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('speakSequence', () => {
  it('一句結束才念下一句，每句開始呼叫 onIndex', async () => {
    const { synth, engine } = setup()
    const indexes: number[] = []
    const p = engine.speakSequence(['a', 'b', 'c'], (i) => indexes.push(i))
    expect(indexes).toEqual([0])
    expect(synth.spoken.map((u) => u.text)).toEqual(['a'])
    synth.last().onstart?.()
    synth.last().onend?.()
    await vi.advanceTimersByTimeAsync(0)
    expect(indexes).toEqual([0, 1])
    expect(synth.spoken.map((u) => u.text)).toEqual(['a', 'b'])
    synth.last().onstart?.()
    synth.last().onend?.()
    await vi.advanceTimersByTimeAsync(0)
    synth.last().onstart?.()
    synth.last().onend?.()
    await expect(p).resolves.toBe('ended')
    expect(indexes).toEqual([0, 1, 2])
  })

  it('空陣列直接 ended', async () => {
    const { engine } = setup()
    await expect(engine.speakSequence([], () => {})).resolves.toBe('ended')
  })

  it('stop 後立即結束，不再念後面的句子（AC-2.3）', async () => {
    const { synth, engine } = setup()
    const p = engine.speakSequence(['a', 'b'], () => {})
    synth.last().onstart?.()
    engine.stop()
    await expect(p).resolves.toBe('interrupted')
    synth.spoken[0]?.onend?.()
    await vi.advanceTimersByTimeAsync(2000)
    expect(synth.spoken).toHaveLength(1)
  })

  it('途中被新的 speak 取代 → 序列回 interrupted、不再念後面', async () => {
    const { synth, engine } = setup()
    const p = engine.speakSequence(['a', 'b'], () => {})
    synth.last().onstart?.()
    void engine.speak('word')
    await expect(p).resolves.toBe('interrupted')
    expect(synth.spoken.map((u) => u.text)).toEqual(['a', 'word'])
  })

  it('某句被擋（not-started）就停止並回傳該結果', async () => {
    const { synth, engine } = setup()
    const p = engine.speakSequence(['a', 'b'], () => {})
    await vi.advanceTimersByTimeAsync(NOT_STARTED_MS)
    await expect(p).resolves.toBe('not-started')
    expect(synth.spoken).toHaveLength(1)
  })

  it('沒有 synth → error', async () => {
    await expect(createSpeechEngine({ synth: null }).speakSequence(['a'], () => {})).resolves.toBe(
      'error',
    )
  })
})

describe('stop', () => {
  it('呼叫 cancel 並讓進行中的朗讀回 interrupted', async () => {
    const { synth, engine } = setup()
    const p = engine.speak('bear')
    const before = synth.cancelCount
    engine.stop()
    expect(synth.cancelCount).toBe(before + 1)
    await expect(p).resolves.toBe('interrupted')
  })

  it('沒有 synth 時 stop 不丟例外', () => {
    expect(() => createSpeechEngine({ synth: null }).stop()).not.toThrow()
  })
})
