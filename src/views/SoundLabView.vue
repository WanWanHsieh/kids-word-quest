<script setup lang="ts">
// 自然發音試聽頁（給家長用，沒有入口，網址 #/sound-lab）。
// 瀏覽器語音沒辦法單獨念一個音素，只能用拼法湊；這頁把每個音的幾種拼法列出來，
// 在 iPhone 上實際聽、挑最像的，再把結果抄回 data/phonics/sounds.ts 的 say。
import { computed, ref } from 'vue'
import { useSpeech } from '@/composables/useSpeech'
import { hiss, type HissKind } from '@/lib/sfx'
import { SOUNDS } from '@/data/phonics/sounds'
import { PHONICS_BY_BOOK } from '@/data/phonics'
import { parsePhonics } from '@/data/phonics/parse'
import type { SoundId } from '@/types/phonics'

const speech = useSpeech()

// 每個音的候選拼法（目前用的另外標「now」）；「~」開頭＝合成的吹氣音（顯示 synth）
const CANDIDATES: Record<SoundId, readonly string[]> = {
  b: ['buh', 'b', 'bh', 'bah'],
  d: ['duh', 'd', 'deh', 'dd'],
  f: ['~f', 'fff', 'ff', 'ffff', 'fuh', 'f', 'phh'],
  g: ['guh', 'g', 'gh', 'gah'],
  h: ['~h', 'huh', 'hh', 'hah', 'h'],
  k: ['kuh', 'k', 'kh', 'keh'],
  l: ['lll', 'll', 'luh', 'ull'],
  m: ['mmm', 'mm', 'muh', 'hmm'],
  n: ['nnn', 'nn', 'nuh', 'unn'],
  p: ['puh', 'p', 'pah', 'pp'],
  r: ['rrr', 'rr', 'ruh', 'er'],
  s: ['~s', 'sss', 'ss', 'ssss', 'suh', 's', 'tss'],
  t: ['tuh', 't', 'tah', 'tt'],
  v: ['vvv', 'vv', 'vuh', 'v'],
  w: ['wuh', 'wh', 'woo', 'w'],
  z: ['zzz', 'zz', 'zuh', 'z'],
  ks: ['ks', 'kss', 'kuhs', 'ecks', 'x'],
  th: ['~th', 'thh', 'th', 'thuh', 'thhh', 'thih', 'ith'],
  dh: ['thuh', 'the', 'thh', 'dhuh'],
  sh: ['~sh', 'shh', 'sh', 'shhh', 'shuh'],
  ch: ['chuh', 'ch', 'chh', 'cha'],
  j: ['juh', 'j', 'jh', 'jah'],
  ae: ['aah', 'aa', 'ae', 'ah', 'eah'],
  eh: ['eh', 'ehh', 'e', 'eh.'],
  ih: ['ih', 'ihh', 'i', 'iy'],
  ah: ['ah', 'ahh', 'aah', 'aw'],
  uh: ['uh', 'uhh', 'ugh', 'u'],
  schwa: ['uh', 'uhh', 'a', 'eh'],
  ay: ['ay', 'a', 'eh-ee', 'aye'],
  ee: ['ee', 'e', 'eee', 'ea'],
  eye: ['eye', 'i', 'ai', 'aye'],
  oh: ['oh', 'o', 'ohh', 'owe'],
  oo: ['oo', 'ooh', 'ew', 'u'],
  aw: ['aw', 'awe', 'ah', 'aww'],
  ow: ['ow', 'ou', 'aow', 'ow!'],
  er: ['er', 'err', 'ur', 'ir'],
  ur: ['er', 'err', 'ur', 'ir'],
  ar: ['are', 'ar', 'arr', 'ahr'],
  or: ['or', 'oar', 'orr', 'ore'],
  sl: ['sul', 'sl', 'suhl', 'sel'],
}

// 每個音找一個已標好的字當對照（有的話）
const EXAMPLE = computed(() => {
  const ex: Partial<Record<SoundId, string>> = {}
  for (const book of Object.values(PHONICS_BY_BOOK)) {
    for (const [id, src] of Object.entries(book)) {
      const ph = parsePhonics(src)
      if (ph === 'sight') continue
      for (const part of ph.flat()) {
        if (part.sound && !ex[part.sound]) ex[part.sound] = id.replace(/-/g, ' ')
      }
    }
  }
  return ex
})

const KEY = 'kwq-sound-lab'
function load(): Partial<Record<SoundId, string>> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Record<SoundId, string>>
  } catch {
    return {}
  }
}
const picks = ref(load())
const playing = ref('')
const free = ref('')

// 最可能念錯的（拉長音的子音）排前面
const FIRST: readonly SoundId[] = ['th', 'dh', 's', 'f', 'ks', 'sh', 'v', 'z', 'l', 'm', 'n', 'r']
const ids = [...FIRST, ...(Object.keys(SOUNDS) as SoundId[]).filter((id) => !FIRST.includes(id))]

function play(text: string, tag: string): void {
  if (!text.trim()) return
  playing.value = tag
  // 「~」開頭的是合成的吹氣音，不是語音
  if (text.startsWith('~')) {
    speech.stop()
    void hiss(text.slice(1) as HissKind).then(() => {
      if (playing.value === tag) playing.value = ''
    })
    return
  }
  void speech.speak(text).then(() => {
    if (playing.value === tag) playing.value = ''
  })
}
function pick(id: SoundId, text: string): void {
  if (picks.value[id] === text) delete picks.value[id]
  else picks.value[id] = text
  localStorage.setItem(KEY, JSON.stringify(picks.value))
}

const summary = computed(() =>
  ids
    .filter((id) => picks.value[id])
    .map((id) => `${id}=${picks.value[id]}`)
    .join(', '),
)
const copied = ref(false)
async function copy(): Promise<void> {
  try {
    await navigator.clipboard.writeText(summary.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 1500)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <section class="screen lab">
    <h1>Sound lab</h1>
    <p class="tip">Tap a spelling to hear it. Tap ★ to pick the best one. Send me the result.</p>

    <div class="free">
      <input v-model="free" placeholder="type any spelling" aria-label="free text" />
      <button class="play" @click="play(free, 'free')">▶</button>
    </div>

    <div class="result">
      <code>{{ summary || '(nothing picked yet)' }}</code>
      <button v-if="summary" class="copy" @click="copy">{{ copied ? 'Copied' : 'Copy' }}</button>
    </div>

    <div v-for="id in ids" :key="id" class="row">
      <div class="head">
        <b>/{{ SOUNDS[id].kk }}/</b>
        <span class="id">{{ id }}</span>
        <button
          v-if="EXAMPLE[id]"
          class="ex"
          :class="{ on: playing === `${id}-ex` }"
          @click="play(EXAMPLE[id] ?? '', `${id}-ex`)"
        >
          🔊 {{ EXAMPLE[id] }}
        </button>
      </div>
      <div class="opts">
        <div v-for="c in CANDIDATES[id]" :key="c" class="opt">
          <button
            class="say"
            :class="{ on: playing === `${id}-${c}`, now: SOUNDS[id].say === c }"
            @click="play(c, `${id}-${c}`)"
          >
            {{ c.startsWith('~') ? 'synth' : c }}<small v-if="SOUNDS[id].say === c">now</small>
          </button>
          <button
            class="star"
            :class="{ picked: picks[id] === c }"
            :aria-pressed="picks[id] === c"
            :aria-label="`pick ${c}`"
            @click="pick(id, c)"
          >
            ★
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.lab {
  overflow-y: auto;
  padding: 16px 14px 40px;
  font-family: system-ui, sans-serif;
  color: var(--text, #585858);
  background: var(--surface-hi, #f8f8f8);
}
h1 {
  font-size: 24px;
  margin: 0 0 4px;
}
.tip {
  font-size: 14px;
  margin: 0 0 12px;
}
.free,
.result {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 10px;
}
.free input {
  flex: 1;
  min-width: 0;
  height: 40px;
  border-radius: 20px;
  border: 2px solid #ddd;
  padding: 0 14px;
  font-size: 18px;
}
.result code {
  flex: 1;
  min-width: 0;
  font-size: 13px;
  word-break: break-all;
  background: #fff;
  border-radius: 12px;
  padding: 8px 10px;
}
.play,
.copy {
  height: 40px;
  min-width: 56px;
  border-radius: 20px;
  background: var(--sky, #9cd8f0);
  font-size: 16px;
}
.row {
  background: #fff;
  border-radius: 16px;
  padding: 10px 12px;
  margin-bottom: 8px;
}
.head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
  font-size: 18px;
}
.id {
  font-size: 13px;
  opacity: 0.6;
}
.ex {
  margin-left: auto;
  border-radius: 14px;
  padding: 4px 10px;
  background: var(--surface, #f0f0f0);
  font-size: 15px;
}
.opts {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.opt {
  display: flex;
  border-radius: 14px;
  overflow: hidden;
  background: var(--surface, #f0f0f0);
}
.say {
  padding: 8px 10px;
  font-size: 17px;
  display: flex;
  align-items: baseline;
  gap: 4px;
}
.say small {
  font-size: 10px;
  color: #7058c8;
}
.say.now {
  outline: 2px dashed #b8a0f0;
  outline-offset: -2px;
  border-radius: 14px 0 0 14px;
}
.say.on,
.ex.on {
  background: var(--sun, #f8e030);
}
.star {
  width: 34px;
  font-size: 16px;
  color: #c8c8c8;
  border-left: 1px solid #e0e0e0;
}
.star.picked {
  background: var(--sun, #f8e030);
  color: #585858;
}
</style>
