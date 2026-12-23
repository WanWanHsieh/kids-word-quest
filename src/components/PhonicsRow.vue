<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import type { WordPhonics } from '@/types/phonics'
import { SOUNDS } from '@/data/phonics/sounds'
import { useSpeech } from '@/composables/useSpeech'
import { sfx } from '@/lib/sfx'
import ZhuyinText from '@/components/ZhuyinText.vue'

// 學習卡上的自然發音：一格一格的字母，點一格念那個音，「拼起來」一格一格念完再念整個字
const props = defineProps<{ phonics: WordPhonics; word: string }>()
const speech = useSpeech()

interface Tile {
  key: string
  letters: string
  kk: string
  say: string | null
  /** 這一組的第一格要跟前一組隔開（兩個字的詞） */
  gap: boolean
}
const tiles = computed<Tile[]>(() => {
  if (props.phonics === 'sight') return []
  return props.phonics.flatMap((parts, w) =>
    parts.map((p, i) => ({
      key: `${w}-${i}`,
      letters: p.letters,
      kk: p.sound ? SOUNDS[p.sound].kk : '',
      say: p.sound ? SOUNDS[p.sound].say : null,
      gap: w > 0 && i === 0,
    })),
  )
})

const lit = ref(-1)
const blending = ref(false)
/** 每次點格子或「拼起來」都換一輪；舊一輪念完的回呼看到輪次不同就不動畫面 */
let run = 0

function sayTile(i: number): void {
  const t = tiles.value[i]
  if (!t) return
  const my = ++run
  blending.value = false
  lit.value = i
  if (!t.say) {
    // 不發音的格子：停掉正在念的，閃一下就好
    speech.stop()
    sfx.tap()
    window.setTimeout(() => {
      if (run === my) lit.value = -1
    }, 400)
    return
  }
  sfx.pop()
  void speech.speak(t.say).then(() => {
    if (run === my) lit.value = -1
  })
}

async function blend(): Promise<void> {
  const my = ++run
  sfx.pop()
  blending.value = true
  // 不發音的格子跳過，最後再念整個字
  const order = tiles.value.map((t, i) => ({ t, i })).filter((x) => x.t.say)
  const texts = [...order.map((x) => x.t.say as string), props.word]
  await speech.speakSequence(texts, (k) => {
    if (run === my) lit.value = k < order.length ? (order[k]?.i ?? -1) : -2
  })
  if (run === my) {
    blending.value = false
    lit.value = -1
  }
}

onBeforeUnmount(() => {
  if (blending.value) speech.stop()
})
</script>

<template>
  <div class="phonics" @pointerdown.stop @pointerup.stop>
    <p v-if="phonics === 'sight'" class="sight">
      <ZhuyinText text="這個字要整個記" zy="ㄓㄜˋ ˙ㄍㄜ ㄗˋ ㄧㄠˋ ㄓㄥˇ ˙ㄍㄜ ㄐㄧˋ" />
    </p>
    <template v-else>
      <div class="tiles" :class="{ whole: lit === -2, dense: tiles.length > 6 }">
        <button
          v-for="(t, i) in tiles"
          :key="t.key"
          class="tile"
          :class="{ on: lit === i, mute: !t.say, gap: t.gap }"
          :aria-label="t.say ? `${t.letters}，念 ${t.kk}` : `${t.letters}，不發音`"
          @click="sayTile(i)"
        >
          <span class="lt">{{ t.letters }}</span>
          <span class="kk">{{ t.kk ? `/${t.kk}/` : '　' }}</span>
        </button>
      </div>
      <button class="blend" :class="{ on: blending }" @click="blend">
        <span aria-hidden="true">🔊</span>
        <ZhuyinText text="拼起來" zy="ㄆㄧㄣ ㄑㄧˇ ㄌㄞˊ" />
      </button>
    </template>
  </div>
</template>

<style scoped>
.phonics {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  cursor: default;
}
.tiles {
  display: flex;
  justify-content: center;
  gap: 4px;
}
/* 字母格多的字（例如 pencil case）縮小一點，維持一排 */
.tiles.dense {
  gap: 3px;
}
.tiles.dense .tile {
  min-width: 24px;
  padding: 3px 3px 2px;
}
.tiles.dense .lt {
  font-size: 19px;
}
.tiles.dense .kk {
  font-size: 11px;
}
.tile {
  min-width: 30px;
  padding: 3px 5px 2px;
  border: 0;
  border-radius: 14px;
  background: var(--surface);
  box-shadow:
    inset 0 0 0 3px var(--surface-hi),
    0 3px 0 rgba(0, 0, 0, 0.08);
  color: var(--text);
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1.1;
  font-family: inherit;
  cursor: pointer;
  transition:
    transform 0.15s,
    background 0.15s;
}
.tile.gap {
  margin-left: 10px;
}
.tile .lt {
  font-size: 22px;
  font-weight: 800;
}
.tile .kk {
  font-size: 12px;
  font-weight: 600;
  color: var(--plate-violet);
}
.tile.mute {
  opacity: 0.45;
}
/* 正在念的格子：黃底＋白框＋往上跳，不只靠顏色 */
.tile.on,
.tiles.whole .tile:not(.mute) {
  background: #f8e028;
  box-shadow:
    inset 0 0 0 3px #fff,
    0 4px 0 rgba(0, 0, 0, 0.12);
  transform: translateY(-4px);
}
.blend {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  border-radius: var(--radius-pill);
  padding: 2px 18px;
  font-family: inherit;
  font-size: 20px;
  color: var(--text);
  background: var(--surface);
  box-shadow:
    inset 0 0 0 3px var(--surface-hi),
    0 3px 0 rgba(0, 0, 0, 0.08);
  cursor: pointer;
}
.blend.on {
  box-shadow:
    inset 0 0 0 3px #f8e028,
    0 3px 0 rgba(0, 0, 0, 0.08);
}
.sight {
  margin: 0;
  font-size: 18px;
  color: var(--text);
  opacity: 0.8;
}
@media (prefers-reduced-motion: reduce) {
  .tile {
    transition: none;
  }
  .tile.on,
  .tiles.whole .tile:not(.mute) {
    transform: none;
  }
}
</style>
