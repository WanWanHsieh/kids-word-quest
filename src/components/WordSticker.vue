<script setup lang="ts">
import type { Word } from '@/types/content'
import WordPicture from './WordPicture.vue'

// 一張貼紙：單字的圖加白邊；shiny 是複習練熟的閃亮版。大小由外面決定（正方形）
defineProps<{ word: Word; shiny?: boolean }>()
</script>

<template>
  <span class="sticker" :class="{ shiny }" aria-hidden="true">
    <span class="face"><WordPicture :pic="word.pic" /></span>
    <template v-if="shiny">
      <i class="sheen no-motion-hide" />
      <i class="spark a">✨</i>
      <i class="spark b">✨</i>
    </template>
  </span>
</template>

<style scoped>
.sticker {
  position: relative;
  display: block;
  aspect-ratio: 1;
  container-type: inline-size;
  border-radius: 26%;
  background: #fff;
  box-shadow:
    0 0 0 1px rgba(88, 88, 88, 0.12),
    0 4px 0 rgba(0, 0, 0, 0.12);
}
.face {
  position: absolute;
  inset: 7%;
  overflow: hidden;
  border-radius: 24%;
  background: var(--lavender-soft);
  --pic-size: 52cqw;
}
.shiny {
  background: linear-gradient(135deg, #ffe27a, #ffb3d9 35%, #a8e6ff 68%, #ffe27a);
}
.shiny .face {
  background: radial-gradient(circle, #fff 10%, #fff3c4 75%);
}
.sheen {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 26%;
}
.sheen::before {
  content: '';
  position: absolute;
  inset: -20% auto -20% 0;
  width: 32%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.85), transparent);
  transform: translateX(-160%) rotate(18deg);
  animation: sheen 3.6s ease-in-out infinite;
}
@keyframes sheen {
  0%,
  45% {
    transform: translateX(-160%) rotate(18deg);
  }
  80%,
  100% {
    transform: translateX(420%) rotate(18deg);
  }
}
.spark {
  position: absolute;
  font-style: normal;
  font-size: 20cqw;
  line-height: 1;
}
.spark.a {
  top: -5%;
  right: -4%;
}
.spark.b {
  bottom: -3%;
  left: -3%;
  font-size: 15cqw;
}
</style>
