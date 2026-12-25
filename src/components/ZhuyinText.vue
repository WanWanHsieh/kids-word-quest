<script setup lang="ts">
import { computed } from 'vue'
import { toCells } from '@/lib/zhuyin'

// 注音直排在國字右邊，聲調在注音右側中間，輕聲點在最上（台灣課本排法）
const props = defineProps<{
  text: string
  zy: string
  /** 單字的中文：太長時縮小、可以換行 */ wrap?: boolean
}>()
const cells = computed(() => toCells(props.text, props.zy))
</script>

<template>
  <span class="bpmf" :class="{ wrap, small: wrap && cells.length >= 5 }" :aria-label="text">
    <span v-for="(c, i) in cells" :key="i" class="c" aria-hidden="true">
      {{ c.ch }}
      <span v-if="c.bpmf" class="b">
        <span v-if="c.bpmf.light" class="lt">˙</span>
        <span v-for="(s, j) in c.bpmf.symbols" :key="j">{{ s }}</span>
        <span v-if="c.bpmf.tone" class="t">{{ c.bpmf.tone }}</span>
      </span>
    </span>
  </span>
</template>

<style scoped>
.bpmf {
  line-height: 1.6;
  white-space: nowrap;
}
.bpmf.wrap {
  white-space: normal;
  text-wrap: balance;
}
.small .c {
  font-size: 0.8em;
}
.c {
  display: inline-flex;
  align-items: center;
  padding: 0 0.06em;
  white-space: nowrap;
}
.b {
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  font-size: var(--zy-size, 0.46em);
  line-height: 1.05;
  margin-left: 0.1em;
  margin-right: 0.5em;
}
.t {
  position: absolute;
  left: 100%;
  top: 50%;
  transform: translateY(-50%);
  margin-left: 0.05em;
}
.lt {
  line-height: 0.6;
}
</style>
