<script setup lang="ts">
import type { MapThemeId } from '@/types/content'
import BossBody from './BossBody.vue'

// 地圖和對戰畫面上的魔王，會動
withDefaults(
  defineProps<{
    theme: MapThemeId
    rank: number
    mood?: 'idle' | 'hurt' | 'laugh' | 'happy'
  }>(),
  { mood: 'idle' },
)
</script>

<template>
  <svg class="boss-art" :class="mood" viewBox="0 0 160 170" aria-hidden="true">
    <BossBody class="body" :theme="theme" :rank="rank" :mood="mood" />
  </svg>
</template>

<style scoped>
.boss-art {
  display: block;
  overflow: visible;
}
.body {
  transform-origin: 80px 160px;
  animation: breathe 2.4s ease-in-out infinite;
}
.hurt .body {
  animation: knock 0.6s ease-out;
}
.laugh .body {
  animation: giggle 0.3s ease-in-out 4;
}
.happy .body {
  animation: hop 0.8s ease-in-out infinite;
}
@keyframes breathe {
  50% {
    transform: scale(1.03, 0.97);
  }
}
@keyframes knock {
  25% {
    transform: translateX(16px) rotate(12deg);
  }
  60% {
    transform: translateX(-5px) rotate(-5deg);
  }
}
@keyframes giggle {
  50% {
    transform: translateY(-5px) rotate(3deg);
  }
}
@keyframes hop {
  50% {
    transform: translateY(-14px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .boss-art .body {
    animation: none;
  }
}
</style>
