<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Word } from '@/types/content'
import type { DialogLine } from '@/components/BoboDialog.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'
import WordPicture from '@/components/WordPicture.vue'
import type { PetAsk } from '@/lib/petQuiz'
import { markWord } from '@/lib/petSentence'
import { getItem } from '@/data/petRoom'
import { plotIndex } from '@/lib/garden'
import FurnitureArt from './FurnitureArt.vue'

// 寵物頭上的說話泡泡：一句中文、一個英文單字、一句課本句子、或考考你的題目（同時只會有一個）。
// 平面和 3D 小屋共用，貼在外層方塊的正上方
const props = defineProps<{
  saying: DialogLine | null
  word: Word | null
  asking: PetAsk | null
  /** word 改成用課本句子說；點泡泡再聽一次 */
  sentence: boolean
}>()
defineEmits<{ hear: [] }>()
const parts = computed(() => (props.word ? markWord(props.word) : null))
/** 念家具的英文：圖就用那件家具（word.id 是商品 id） */
const furniture = computed(() => {
  const it = getItem(props.word?.id ?? null)
  return it?.category === 'furniture' ? it : null
})
/** 花園的東西：名字也很短 */
const garden = computed(() => plotIndex(props.word?.id ?? '') >= 0 || props.word?.id === 'pond')
/** 給外面量寬度，靠近畫面邊邊時往中間移 */
const el = ref<HTMLElement>()
defineExpose({ el })
</script>

<template>
  <div v-if="saying" ref="el" :key="saying.text" class="bubble" aria-live="polite">
    <ZhuyinText :text="saying.text" :zy="saying.zy" />
  </div>
  <button
    v-else-if="word && sentence && parts"
    ref="el"
    :key="`ex-${word.id}`"
    class="bubble word ex"
    type="button"
    :aria-label="`${word.ex} 再聽一次`"
    @click="$emit('hear')"
  >
    <span class="wpic" aria-hidden="true"><WordPicture :pic="word.pic" /></span>
    <span class="wtext">
      <span class="en" lang="en"
        >{{ parts[0] }}<u>{{ parts[1] }}</u
        >{{ parts[2] }}</span
      >
      <ZhuyinText v-if="word.exZh" class="wzh" wrap :text="word.exZh.zh" :zy="word.exZh.zy" />
    </span>
    <span class="spk" aria-hidden="true">🔊</span>
  </button>
  <div
    v-else-if="word"
    ref="el"
    :key="word.id"
    class="bubble word"
    :class="{ thing: furniture || garden }"
    aria-live="polite"
  >
    <span class="wpic" aria-hidden="true"
      ><FurnitureArt v-if="furniture" :art="furniture.art" /><WordPicture v-else :pic="word.pic"
    /></span>
    <span class="wtext">
      <b lang="en">{{ word.en }}</b>
      <ZhuyinText class="wzh" wrap :text="word.zh" :zy="word.zy" />
    </span>
  </div>
  <div
    v-else-if="asking?.kind === 'sentence'"
    ref="el"
    :key="asking.text ?? 'listen'"
    class="bubble ask"
    :class="{ hint: asking.text }"
    aria-live="polite"
    lang="en"
  >
    <template v-if="asking.text">{{ asking.text }}</template>
    <b v-else><span aria-hidden="true">👂 </span>Listen!</b>
  </div>
  <div
    v-else-if="asking"
    ref="el"
    :key="`ask-${asking.en}`"
    class="bubble ask"
    aria-live="polite"
    lang="en"
  >
    Can you find<b>{{ asking.en }}?</b>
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
/* 家具名字很短，不要折成兩行 */
.bubble.thing {
  width: max-content;
}
.bubble.ex {
  width: max-content;
  max-width: min(88cqw, 390px);
  white-space: normal;
  color: inherit;
  pointer-events: auto;
  cursor: pointer;
}
.bubble.ex:active {
  scale: 0.97;
}
.ex .wtext {
  align-items: flex-start;
  gap: 4px;
  text-align: left;
}
.ex .en {
  font-size: 22px;
  font-weight: 700;
  text-wrap: balance;
}
.ex u {
  text-decoration-color: var(--orange);
  text-decoration-thickness: 3px;
  text-underline-offset: 4px;
}
.spk {
  flex: none;
  font-size: 24px;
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
.bubble.hint {
  width: max-content;
  max-width: min(88cqw, 390px);
  white-space: normal;
  font-size: 24px;
  font-weight: 700;
  text-align: center;
  text-wrap: balance;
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
