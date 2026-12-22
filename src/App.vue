<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import { useProgressStore } from '@/stores/progress'
import { setMuted } from '@/lib/sfx'
import { useFrame } from '@/composables/useFrame'

const progress = useProgressStore()
watchEffect(() => setMuted(progress.data.muted))

// 以手機大小排版，再整體等比放大撐滿螢幕
const frame = useFrame()
const frameStyle = computed(() => ({
  width: `${frame.value.width}px`,
  height: `${frame.value.height}px`,
  transform: frame.value.scale === 1 ? undefined : `scale(${frame.value.scale})`,
}))
</script>

<template>
  <div class="app-frame" :style="frameStyle">
    <RouterView v-slot="{ Component, route }">
      <Transition name="screen" mode="out-in">
        <component :is="Component" :key="route.path" />
      </Transition>
    </RouterView>
  </div>
</template>
