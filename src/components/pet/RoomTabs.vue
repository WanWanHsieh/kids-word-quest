<script setup lang="ts">
import type { RoomDef, RoomId } from '@/types/pet'
import { ROOMS } from '@/data/petRoom'
import ZhuyinText from '@/components/ZhuyinText.vue'

// 換房間的按鈕：自己的小屋和參觀朋友的小屋共用
defineProps<{ room: RoomId }>()
const emit = defineEmits<{ enter: [room: RoomDef] }>()
</script>

<template>
  <nav class="rooms" aria-label="房間">
    <button
      v-for="r in ROOMS"
      :key="r.id"
      class="room"
      :class="{ on: room === r.id }"
      type="button"
      :aria-pressed="room === r.id"
      @click="emit('enter', r)"
    >
      <span class="ri" aria-hidden="true">{{ r.icon }}</span>
      <ZhuyinText :text="r.name" :zy="r.zy" />
    </button>
  </nav>
</template>

<style scoped>
.rooms {
  flex: 1;
  width: 100%;
  max-width: 420px;
  display: flex;
  gap: 4px;
  padding: 5px;
  border-radius: 26px;
  background: var(--surface);
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.08);
}
.room {
  flex: 1;
  min-width: 0;
  height: 68px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 21px;
  font-size: 16px;
  line-height: 1.2;
}
.ri {
  font-size: 24px;
  line-height: 1.1;
}
.room.on {
  background: var(--sun);
  box-shadow: inset 0 0 0 3px var(--surface-hi);
}
</style>
