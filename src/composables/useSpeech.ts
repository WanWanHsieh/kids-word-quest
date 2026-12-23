import { ref } from 'vue'
import { createSpeechEngine } from '@/lib/speechEngine'
import { loadVoicePref, saveVoicePref } from '@/lib/voicePref'
import type { SpeechStatus } from '@/types/game'

// 全站共用一個語音引擎，換畫面時先停掉上一段
const engine = createSpeechEngine()
const status = ref<SpeechStatus>('checking')
/** 大人選的聲音（voiceURI）；null＝自動挑最好聽的 */
const voiceId = ref<string | null>(loadVoicePref())
engine.setPreferredVoice(voiceId.value)
let detecting: Promise<void> | null = null

function setVoice(id: string | null): void {
  voiceId.value = id
  engine.setPreferredVoice(id)
  saveVoicePref(id)
}

export function useSpeech() {
  detecting ??= engine.detect().then((r) => {
    status.value = r
  })
  return {
    status,
    ready: () => detecting,
    speak: (text: string) => engine.speak(text),
    stop: () => engine.stop(),
    voiceId,
    voices: () => engine.voices(),
    setVoice,
  }
}
