<script setup lang="ts">
import type { MapThemeId } from '@/types/content'
import { BOSS_STARS } from '@/lib/boss'
import BossArt from './BossArt.vue'

// 地圖上的魔王：平面和立體地圖共用，位置和大小由外面給
defineProps<{ theme: MapThemeId; rank: number; beaten: boolean }>()
</script>

<template>
  <button
    class="boss-spot"
    type="button"
    :class="{ beaten }"
    :aria-label="
      beaten
        ? `第 ${rank + 1} 隻魔王，已經是好朋友，再玩一次`
        : `第 ${rank + 1} 隻魔王，打贏得 ${BOSS_STARS} 顆星`
    "
  >
    <BossArt :theme="theme" :rank="rank" :mood="beaten ? 'happy' : 'idle'" />
    <b class="tag" aria-hidden="true">{{ beaten ? '💖' : `⭐+${BOSS_STARS}` }}</b>
  </button>
</template>

<style scoped>
.boss-spot {
  display: block;
  padding: 0;
  background: none;
}
.boss-spot .boss-art {
  width: 100%;
  height: 100%;
}
/* 打贏以後安靜站著，不要一直跳 */
.beaten :deep(.body) {
  animation: none;
}
.tag {
  position: absolute;
  left: 50%;
  bottom: -14px;
  transform: translateX(-50%);
  padding: 0 9px;
  border-radius: var(--radius-pill);
  background: var(--surface-hi);
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.12);
  color: var(--text);
  font-size: 15px;
  line-height: 23px;
  white-space: nowrap;
}
.beaten .tag {
  padding: 0;
  background: none;
  box-shadow: none;
  font-size: 20px;
}
</style>
