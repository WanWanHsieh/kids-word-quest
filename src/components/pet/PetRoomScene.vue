<script setup lang="ts">
import { computed } from 'vue'
import type { PetState } from '@/lib/progressStorage'
import type { FurnitureItem, PetKind } from '@/types/pet'
import { DEFAULT_ROOM, getItem } from '@/data/petRoom'
import type { DialogLine } from '@/components/BoboDialog.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'
import PetAvatar from './PetAvatar.vue'

// 小屋：牆壁＋地板＋家具，寵物站在中間；點寵物會跳一下、說一句話
const props = defineProps<{
  kind: PetKind
  look: PetState
  hop: boolean
  saying: DialogLine | null
}>()
defineEmits<{ tapPet: [] }>()

const room = computed(() => {
  const bg = getItem(props.look.background)
  return bg?.category === 'background' ? bg : DEFAULT_ROOM
})
const hat = computed(() => {
  const it = getItem(props.look.hat)
  return it?.category === 'hat' ? it : undefined
})
const outfit = computed(() => {
  const it = getItem(props.look.outfit)
  return it?.category === 'outfit' ? it : undefined
})
const furniture = computed(() =>
  props.look.furniture
    .map((id) => getItem(id))
    .filter((it): it is FurnitureItem => it?.category === 'furniture'),
)
</script>

<template>
  <div class="room">
    <div class="wall" :style="{ background: room.wall }" />
    <div class="floor" :style="{ background: room.floor }" />
    <span
      v-for="f in furniture"
      :key="f.id"
      class="furn"
      :style="{ left: `${f.x}%`, top: `${f.y}%`, fontSize: `${f.size}px` }"
      aria-hidden="true"
      >{{ f.icon }}</span
    >
    <button
      class="pet-btn"
      type="button"
      :aria-label="`${look.name}，點一下`"
      @click="$emit('tapPet')"
    >
      <PetAvatar :pet="kind" :hat="hat" :outfit="outfit" :mood="hop ? 'hop' : 'idle'" />
    </button>
    <div v-if="saying" :key="saying.text" class="bubble" aria-live="polite">
      <ZhuyinText :text="saying.text" :zy="saying.zy" />
    </div>
  </div>
</template>

<style scoped>
.room {
  position: relative;
  overflow: hidden;
  border-radius: var(--radius-card);
  border: 3px solid var(--surface-hi);
  box-shadow:
    0 0 0 4px var(--dialog-border),
    var(--shadow-block);
}
.wall {
  position: absolute;
  inset: 0 0 30% 0;
}
.floor {
  position: absolute;
  inset: 70% 0 0 0;
  box-shadow: inset 0 6px 0 rgba(0, 0, 0, 0.06);
}
.furn {
  position: absolute;
  transform: translate(-50%, -100%);
  line-height: 1;
  pointer-events: none;
  animation: pop-in 0.3s var(--ease-pop);
}
.pet-btn {
  position: absolute;
  left: 50%;
  bottom: 4%;
  /* 以小屋高度決定大小，寬螢幕時才不會頂到天花板 */
  height: 70%;
  aspect-ratio: 160 / 170;
  transform: translateX(-50%);
  z-index: 2;
}
.bubble {
  position: absolute;
  left: 50%;
  top: 3%;
  transform: translateX(-50%);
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
</style>
