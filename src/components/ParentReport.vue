<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getBooks } from '@/data/books'
import { useProgressStore } from '@/stores/progress'
import { useSpeech } from '@/composables/useSpeech'
import { bookProgress, hardWords, lastWeek, type HardWord } from '@/lib/study'
import { sfx } from '@/lib/sfx'
import WordPicture from '@/components/WordPicture.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'

// 家長看的學習狀況（2026-12-27）：只能看，不能改
const emit = defineEmits<{ back: [] }>()
const progress = useProgressStore()
const speech = useSpeech()

const WEEKDAYS = [
  ['日', 'ㄖˋ'],
  ['一', 'ㄧ'],
  ['二', 'ㄦˋ'],
  ['三', 'ㄙㄢ'],
  ['四', 'ㄙˋ'],
  ['五', 'ㄨˇ'],
  ['六', 'ㄌㄧㄡˋ'],
] as const

const week = computed(() => lastWeek(progress.data.days))
const count = computed(() => week.value.filter((d) => d.practiced).length)
const hard = computed(() => hardWords(getBooks(), progress.data))
const books = computed(() => bookProgress(getBooks(), progress.data))

const root = ref<HTMLElement | null>(null)
onMounted(() => {
  root.value?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })
  // 從很下面的按鈕點進來，也從最上面看起
  root.value?.closest('.veil')?.scrollTo(0, 0)
})

function say(w: HardWord): void {
  void speech.speak(w.word.en)
}
function leave(): void {
  sfx.tap()
  speech.stop()
  emit('back')
}
</script>

<template>
  <div class="wine-bar"><ZhuyinText text="學習狀況" zy="ㄒㄩㄝˊ ㄒㄧˊ ㄓㄨㄤˋ ㄎㄨㄤˋ" /></div>
  <div ref="root" class="body">
    <section class="box mint">
      <h3>
        <ZhuyinText :text="`這 7 天練了 ${count} 天`" zy="ㄓㄜˋ ㄊㄧㄢ ㄌㄧㄢˋ ˙ㄌㄜ ㄊㄧㄢ" />
      </h3>
      <ol class="week">
        <li v-for="(d, i) in week" :key="d.day" :class="{ on: d.practiced }">
          <span class="mark" role="img" :aria-label="d.practiced ? '有練' : '沒練'">{{
            d.practiced ? '✓' : ''
          }}</span>
          <ZhuyinText v-if="i === week.length - 1" class="now" text="今天" zy="ㄐㄧㄣ ㄊㄧㄢ" />
          <ZhuyinText v-else :text="WEEKDAYS[d.weekday]![0]" :zy="WEEKDAYS[d.weekday]![1]" />
        </li>
      </ol>
    </section>

    <section class="box mint">
      <h3><ZhuyinText text="可以陪著練的字" zy="ㄎㄜˇ ㄧˇ ㄆㄟˊ ˙ㄓㄜ ㄌㄧㄢˋ ˙ㄉㄜ ㄗˋ" /></h3>
      <p v-if="!hard.length" class="none">
        <ZhuyinText text="目前沒有" zy="ㄇㄨˋ ㄑㄧㄢˊ ㄇㄟˊ ㄧㄡˇ" />
      </p>
      <ul v-else class="words">
        <li v-for="w in hard" :key="`${w.bookId}-${w.word.id}`">
          <button class="word" :aria-label="`念 ${w.word.en}`" @click="say(w)">
            <WordPicture class="art" :pic="w.word.pic" />
            <span class="txt">
              <b lang="en">{{ w.word.en }}</b>
              <ZhuyinText :text="w.word.zh" :zy="w.word.zy" />
            </span>
            <span v-if="w.times" class="times"
              ><ZhuyinText :text="`錯 ${w.times} 次`" zy="ㄘㄨㄛˋ ㄘˋ"
            /></span>
            <span class="spk" aria-hidden="true">🔊</span>
          </button>
        </li>
      </ul>
    </section>

    <section class="box mint">
      <h3><ZhuyinText text="每本書的進度" zy="ㄇㄟˇ ㄅㄣˇ ㄕㄨ ˙ㄉㄜ ㄐㄧㄣˋ ㄉㄨˋ" /></h3>
      <p v-if="!books.length" class="none">
        <ZhuyinText text="還沒過關" zy="ㄏㄞˊ ㄇㄟˊ ㄍㄨㄛˋ ㄍㄨㄢ" />
      </p>
      <div v-for="b in books" :key="b.book.id" class="book">
        <p class="line">
          <span aria-hidden="true">{{ b.book.cover }}</span
          ><b>{{ b.book.title }}</b>
          <ZhuyinText :text="`過 ${b.cleared}/${b.total} 關`" zy="ㄍㄨㄛˋ ㄍㄨㄢ" />
          <ZhuyinText :text="`記住 ${b.known} 字`" zy="ㄐㄧˋ ㄓㄨˋ ㄗˋ" />
        </p>
        <div class="bar" aria-hidden="true">
          <i :style="{ width: `${(b.cleared / b.total) * 100}%` }" />
        </div>
      </div>
    </section>

    <button class="btn btn-secondary" @click="leave">
      <ZhuyinText text="返回" zy="ㄈㄢˇ ㄏㄨㄟˊ" />
    </button>
  </div>
</template>

<style scoped>
.wine-bar {
  font-size: 24px;
  padding: 0 12px;
}
.body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px 14px 20px;
  --zy-size: 0.45em;
}
.body .btn {
  width: 100%;
  min-height: 60px;
  font-size: 22px;
}
.box {
  padding: 12px;
  border-radius: 14px;
}
h3 {
  margin: 0 0 10px;
  font-size: 21px;
  font-weight: 400;
  text-align: center;
}
ol,
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
.week {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr)) minmax(0, 1.5fr);
  gap: 5px;
}
.week li {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  font-size: 17px;
}
.mark {
  width: 100%;
  height: 38px;
  border-radius: 10px;
  background: var(--surface-hi);
  box-shadow: inset 0 0 0 2px var(--line);
  font-size: 22px;
  font-weight: 800;
  line-height: 38px;
  text-align: center;
}
.on .mark {
  background: var(--leaf);
  box-shadow: none;
}
.words {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.word {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 60px;
  padding: 6px 10px;
  border-radius: 12px;
  background: var(--surface-hi);
  color: var(--text);
  font-size: 18px;
  text-align: left;
}
.art {
  flex: none;
  width: 42px;
  --pic-size: 36px;
}
.txt {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.txt b {
  font-size: 19px;
  line-height: 1.2;
  overflow-wrap: anywhere;
}
.times {
  flex: none;
  font-size: 17px;
}
.spk {
  flex: none;
  font-size: 20px;
}
.none {
  margin: 0;
  font-size: 19px;
  text-align: center;
}
.book + .book {
  margin-top: 12px;
}
.line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 10px;
  margin: 0 0 6px;
  font-size: 18px;
}
.line b {
  flex: 1 1 70%;
}
.bar {
  height: 10px;
  border-radius: 5px;
  background: var(--surface-hi);
  overflow: hidden;
}
.bar i {
  display: block;
  height: 100%;
  border-radius: 5px;
  background: var(--leaf-deep);
}
/* 小手機：喇叭收起來（整列都能點），字縮小一點，英文才不會斷開 */
@container (max-width: 350px) {
  .body {
    padding-inline: 8px;
  }
  .box {
    padding-inline: 8px;
  }
  h3 {
    font-size: 18px;
  }
  .week li {
    font-size: 14px;
  }
  .word {
    gap: 6px;
    padding-inline: 6px;
  }
  .txt b {
    font-size: 17px;
  }
  .times {
    font-size: 15px;
  }
  .spk {
    display: none;
  }
}
</style>
