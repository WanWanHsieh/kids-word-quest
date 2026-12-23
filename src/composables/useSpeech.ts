import { ref } from 'vue'
import { createSpeechEngine } from '@/lib/speechEngine'
import type { SpeechStatus } from '@/types/game'

// 全站共用一個語音引擎，換畫面時先停掉上一段
const engine = createSpeechEngine()
const status = ref<SpeechStatus>('checking')
let detecting: Promise<void> | null = null

export function useSpeech() {
  detecting ??= engine.detect().then((r) => {
    status.value = r
  })
  return {
    status,
    ready: () => detecting,
    speak: (text: string) => engine.speak(text),
    speakSequence: (texts: readonly string[], onIndex: (index: number) => void) =>
      engine.speakSequence(texts, onIndex),
    stop: () => engine.stop(),
  }
}
