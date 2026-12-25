<script setup lang="ts">
import { ref } from 'vue'
import type { Word } from '@/types/content'
import type { Round } from '@/games/listen-pick/rounds'
import { burstFrom } from '@/composables/useBurst'
import { sfx } from '@/lib/sfx'
import WordPicture from '@/components/WordPicture.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'

// 寵物考考你：三張圖選一張。題目由寵物的泡泡問；選錯可以一直再選，不扣東西
const props = defineProps<{ round: Round }>()
const emit = defineEmits<{
  /** 再念一次題目 */
  ask: []
  wrong: []
  correct: []
  close: []
}>()

// 小孩連點寵物時，面板剛好出現在手指下面：剛出現的一下下不算點
const GUARD_MS = 400
const shownAt = performance.now()
function guard(ev: Event): void {
  if (performance.now() - shownAt < GUARD_MS) ev.stopPropagation()
}

const wrong = ref<string[]>([])
const done = ref(false)
function pick(w: Word, ev: Event): void {
  if (done.value || wrong.value.includes(w.id)) return
  if (w.id !== props.round.answer.id) {
    wrong.value.push(w.id)
    sfx.no()
    emit('wrong')
    return
  }
  done.value = true
  sfx.ok()
  burstFrom(ev.currentTarget as Element, 18)
  emit('correct')
}
</script>

<template>
  <div class="quiz card-frame" role="group" aria-label="寵物考考你" @click.capture="guard">
    <div class="top">
      <button class="hear" type="button" :disabled="done" @click="emit('ask')">
        <span aria-hidden="true">🔊</span><ZhuyinText text="再聽一次" zy="ㄗㄞˋ ㄊㄧㄥ ㄧˊ ㄘˋ" />
      </button>
      <button class="round-btn close" type="button" aria-label="不玩了" @click="emit('close')">
        ✕
      </button>
    </div>
    <div class="options">
      <button
        v-for="w in round.options"
        :key="w.id"
        class="opt"
        :class="{ no: wrong.includes(w.id), ok: done && w.id === round.answer.id }"
        type="button"
        :aria-label="w.zh"
        :aria-disabled="wrong.includes(w.id)"
        @click="pick(w, $event)"
      >
        <WordPicture :pic="w.pic" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.quiz {
  flex: none;
  padding: 10px 12px 14px;
  animation: quiz-up 0.28s var(--ease-pop);
}
.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.hear {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 56px;
  padding: 0 18px;
  border-radius: var(--radius-pill);
  background: var(--sky);
  box-shadow: 0 4px 0 var(--sky-deep);
  font-size: 22px;
}
.close {
  width: 56px;
  height: 56px;
  font-size: 24px;
}
.options {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.opt {
  height: 112px;
  overflow: hidden;
  border-radius: 24px;
  background: var(--lavender-soft);
  border: 4px solid var(--surface-hi);
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.1);
  --pic-size: 58px;
  transition:
    opacity 0.3s,
    transform 0.15s var(--ease-pop);
}
.opt:active {
  transform: translateY(3px);
}
.opt.no {
  opacity: 0.35;
  animation: shake 0.5s;
}
.opt.ok {
  border-color: var(--leaf-deep);
  background: var(--surface-mint);
  animation: pulse 0.6s ease-in-out infinite;
}
@keyframes quiz-up {
  from {
    transform: translateY(40%);
    opacity: 0;
  }
}
</style>
