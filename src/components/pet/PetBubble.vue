<script setup lang="ts">
import { ref } from 'vue'
import type { Word } from '@/types/content'
import type { DialogLine } from '@/components/BoboDialog.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'
import WordPicture from '@/components/WordPicture.vue'

// 寵物頭上的說話泡泡：一句中文、一個英文單字、或考考你的題目（同時只會有一個）。
// 平面和 3D 小屋共用，貼在外層方塊的正上方
defineProps<{
  saying: DialogLine | null
  word: Word | null
  asking: string | null
}>()
/** 給外面量寬度，靠近畫面邊邊時往中間移 */
const el = ref<HTMLElement>()
defineExpose({ el })
</script>

<template>
  <div v-if="saying" ref="el" :key="saying.text" class="bubble" aria-live="polite">
    <ZhuyinText :text="saying.text" :zy="saying.zy" />
  </div>
  <div v-else-if="word" ref="el" :key="word.id" class="bubble word" aria-live="polite">
    <span class="wpic" aria-hidden="true"><WordPicture :pic="word.pic" /></span>
    <span class="wtext">
      <b lang="en">{{ word.en }}</b>
      <ZhuyinText class="wzh" wrap :text="word.zh" :zy="word.zy" />
    </span>
  </div>
  <div
    v-else-if="asking"
    ref="el"
    :key="`ask-${asking}`"
    class="bubble ask"
    aria-live="polite"
    lang="en"
  >
    Can you find<b>{{ asking }}?</b>
  </div>
</template>

<style scoped>
.bubble {
  position: absolute;
  left: 50%;
  bottom: 100%;
  /* 用 translate 不用 transform：出場動畫會蓋掉 transform，泡泡會先偏一邊再跳回來 */
  translate: -50% 0;
  /* 不擋後面的家具 */
  pointer-events: none;
  z-index: 3;
  padding: 4px 18px;
  border-radius: var(--radius-pill);
  background: var(--surface);
  border: 2px solid var(--surface-hi);
  box-shadow: 0 0 0 3px var(--dialog-border);
  font-size: 22px;
  white-space: nowrap;
  animation: pop-in 0.25s var(--ease-pop);
}
.bubble.word {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 16px 8px 12px;
  border-radius: 24px;
}
.bubble.ask {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 22px 10px;
  border-radius: 24px;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.2;
}
.bubble.ask b {
  font-size: 30px;
  font-weight: 800;
}
.wpic {
  flex: none;
  width: 54px;
  height: 54px;
  --pic-size: 44px;
}
.wtext {
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1.2;
}
.wtext b {
  font-size: 26px;
  font-weight: 800;
}
.wzh {
  font-size: 18px;
}
</style>
