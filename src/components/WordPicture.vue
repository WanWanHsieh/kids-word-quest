<script setup lang="ts">
import { computed } from 'vue'
import type { Picture } from '@/types/content'
import { artRegistry } from './art'
import FlagPic from './art/FlagPic.vue'

const props = defineProps<{ pic: Picture }>()

const DOT_COLORS = ['#FF6FAE', '#FFB02E', '#3DDC84', '#4DB8FF', '#A87BFF']
const dots = computed(() =>
  props.pic.kind === 'count'
    ? Array.from({ length: props.pic.n }, (_, i) => DOT_COLORS[i % DOT_COLORS.length])
    : [],
)
const art = computed(() => (props.pic.kind === 'art' ? artRegistry[props.pic.id] : null))
const WEEKDAY = ['一', '二', '三', '四', '五', '六', '日']
const dayChar = computed(() => (props.pic.kind === 'weekday' ? WEEKDAY[props.pic.n - 1] : ''))
const light = computed(
  () => props.pic.kind === 'color' && ['#FFFFFF', '#FFD21F'].includes(props.pic.hex.toUpperCase()),
)
</script>

<template>
  <span class="pic" :class="`is-${pic.kind}`">
    <span v-if="pic.kind === 'emoji'" class="em">{{ pic.char }}</span>

    <span
      v-else-if="pic.kind === 'color'"
      class="swatch"
      :class="{ light }"
      :style="{ background: pic.hex }"
    />

    <span v-else-if="pic.kind === 'count'" class="count">
      <span class="digit">{{ pic.n }}</span>
      <span class="dots" :class="{ many: pic.n > 10 }">
        <i v-for="(c, i) in dots" :key="i" :style="{ background: c }" />
      </span>
    </span>

    <span v-else-if="pic.kind === 'numeral'" class="digit" :class="`len-${String(pic.n).length}`">{{
      pic.n
    }}</span>

    <span v-else-if="pic.kind === 'weekday'" class="cal" :class="{ weekend: pic.n >= 6 }">
      <span class="cal-top"><i /><i /></span>
      <span class="cal-day">{{ dayChar }}</span>
    </span>

    <!-- 月份：跟星期一樣的月曆頁，中間是數字 -->
    <span v-else-if="pic.kind === 'month'" class="cal">
      <span class="cal-top"><i /><i /></span>
      <span class="cal-day">{{ pic.n }}</span>
    </span>

    <!-- 第幾名：緞帶獎牌 -->
    <span v-else-if="pic.kind === 'ordinal'" class="medal" :class="`rank-${pic.n}`">
      <span class="ribbon" /><b>{{ pic.n }}</b>
    </span>

    <FlagPic v-else-if="pic.kind === 'flag'" :code="pic.code" class="flag" />

    <component :is="art" v-else-if="art" class="art" />
  </span>
</template>

<style scoped>
.cal {
  width: calc(var(--pic-size, 100px) * 1.05);
  aspect-ratio: 1 / 1.05;
  background: #fff;
  border-radius: 18%;
  box-shadow: 0 5px 0 rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.cal-top {
  height: 26%;
  background: var(--sky);
  display: flex;
  justify-content: space-around;
  align-items: flex-start;
  padding: 0 22%;
}
.cal-top i {
  width: 9%;
  height: 70%;
  margin-top: -6%;
  border-radius: 99px;
  background: var(--text);
}
.weekend .cal-top {
  background: var(--peach);
}
.cal-day {
  flex: 1;
  display: grid;
  place-items: center;
  font-size: calc(var(--pic-size, 100px) * 0.58);
  font-weight: 800;
  color: var(--text);
  line-height: 1;
}
.weekend .cal-day {
  color: var(--accent-red);
}
.pic {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
}
.em {
  font-size: var(--pic-size, 100px);
  line-height: 1;
}
.art {
  width: 82%;
  height: 82%;
}
.swatch {
  width: 70%;
  aspect-ratio: 1;
  border-radius: 46% 54% 48% 52% / 54% 46% 54% 46%;
  box-shadow:
    inset -8px -10px 0 rgba(0, 0, 0, 0.15),
    inset 8px 8px 0 rgba(255, 255, 255, 0.35);
}
.swatch.light {
  outline: 4px solid rgba(88, 88, 88, 0.25);
}
.count {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4%;
  width: 100%;
}
.digit {
  font-size: calc(var(--pic-size, 100px) * 0.9);
  font-weight: 800;
  line-height: 1;
  color: var(--plate-violet);
  text-shadow: 0 4px 0 rgba(0, 0, 0, 0.1);
}
/* 位數多就縮小，1000 才放得下 */
.digit.len-3 {
  font-size: calc(var(--pic-size, 100px) * 0.68);
}
.digit.len-4 {
  font-size: calc(var(--pic-size, 100px) * 0.52);
}
.dots {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px;
  max-width: 80%;
}
.dots i {
  width: calc(var(--pic-size, 100px) * 0.2);
  height: calc(var(--pic-size, 100px) * 0.2);
  border-radius: 50%;
}
.dots.many i {
  width: calc(var(--pic-size, 100px) * 0.09);
  height: calc(var(--pic-size, 100px) * 0.09);
}
.medal {
  position: relative;
  width: calc(var(--pic-size, 100px) * 0.9);
  height: calc(var(--pic-size, 100px) * 1.15);
  display: grid;
  justify-items: center;
  align-items: start;
}
.medal b {
  position: relative;
  width: 100%;
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #ff8fb8;
  box-shadow:
    inset 0 0 0 calc(var(--pic-size, 100px) * 0.07) rgba(255, 255, 255, 0.6),
    0 4px 0 rgba(0, 0, 0, 0.12);
  font-size: calc(var(--pic-size, 100px) * 0.55);
  font-weight: 800;
  line-height: 1;
  color: var(--text);
}
.medal.rank-1 b {
  background: #ffd21f;
}
.medal.rank-2 b {
  background: #c9d3e0;
}
.medal.rank-3 b {
  background: #e8a56a;
}
.medal.rank-4 b {
  background: #8fdcb0;
}
.ribbon {
  position: absolute;
  bottom: 0;
  width: 62%;
  height: 48%;
  background: var(--sky-deep);
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%);
}
.flag {
  width: calc(var(--pic-size, 100px) * 1.15);
  border-radius: 8%;
  box-shadow: 0 0 0 2px rgba(88, 88, 88, 0.2);
}
</style>
