<script setup lang="ts">
import { useFullscreen } from '@/composables/useFullscreen'

const { supported, active, toggle } = useFullscreen()
</script>

<template>
  <button
    v-if="supported"
    class="iconbtn fs"
    :aria-label="active ? '離開全螢幕' : '全螢幕'"
    @click="toggle"
  >
    <svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true">
      <!-- 四個角往外是「放大」，往內是「縮回」 -->
      <path
        v-if="!active"
        d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"
        fill="none"
        stroke="currentColor"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <path
        v-else
        d="M9 3v6H3M21 9h-6V3M15 21v-6h6M3 15h6v6"
        fill="none"
        stroke="currentColor"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  </button>
</template>

<style scoped>
.fs {
  color: var(--purple);
}
</style>
