<script setup lang="ts">
import type { ItemCategory, ShopItem } from '@/types/pet'
import { CATEGORIES } from '@/data/petRoom'
import { sfx } from '@/lib/sfx'
import ZhuyinText from '@/components/ZhuyinText.vue'
import ItemArt from './ItemArt.vue'

// 商店和包包共用的格子：上面四個分類，下面是東西。格子下方的小字由外面放（slot）
const tab = defineModel<ItemCategory>('tab', { required: true })
defineProps<{
  items: readonly ShopItem[]
  /** 選中的那個；沒有「選中」這回事就不要給（包包點了就直接拿出來） */
  selectedId?: string | null
  /** 念給讀螢幕的整句說明 */
  label: (it: ShopItem) => string
}>()
const emit = defineEmits<{ pick: [it: ShopItem, ev: Event] }>()
defineSlots<{ default(p: { it: ShopItem }): unknown; empty(): unknown }>()

function pickTab(c: ItemCategory): void {
  sfx.tap()
  tab.value = c
}
</script>

<template>
  <div class="tabs" role="tablist">
    <button
      v-for="c in CATEGORIES"
      :key="c.id"
      class="tab"
      :class="{ on: tab === c.id }"
      role="tab"
      :aria-selected="tab === c.id"
      @click="pickTab(c.id)"
    >
      <ZhuyinText :text="c.name" :zy="c.zy" />
    </button>
  </div>
  <p v-if="items.length === 0" class="empty"><slot name="empty" /></p>
  <div v-else class="grid">
    <button
      v-for="it in items"
      :key="it.id"
      class="tile"
      :class="{ on: selectedId === it.id }"
      :aria-pressed="selectedId === undefined ? undefined : selectedId === it.id"
      :aria-label="label(it)"
      @click="emit('pick', it, $event)"
    >
      <span class="art"><ItemArt class="ico" :item="it" /></span>
      <span class="name" :class="{ long: it.name.length > 3, longer: it.name.length > 4 }"
        ><ZhuyinText :text="it.name" :zy="it.zy"
      /></span>
      <slot :it="it" />
    </button>
  </div>
</template>

<style scoped>
.tabs {
  display: flex;
  gap: 4px;
  padding: 5px;
  border-radius: var(--radius-pill);
  background: var(--surface-2);
}
.tab {
  flex: 1;
  min-width: 0;
  height: 58px;
  border-radius: var(--radius-pill);
  font-size: 18px;
  color: var(--text);
}
.tab.on {
  background: var(--orange);
  color: var(--text);
  box-shadow: inset 0 0 0 3px var(--surface-hi);
}
.grid {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-content: start;
  gap: 10px;
  padding: 14px 8px 8px;
}
.tile {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 8px 4px 10px;
  border-radius: 22px;
  background: var(--surface-2);
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.06);
  transition: transform 0.15s var(--ease-pop);
}
.tile.on {
  background: var(--sun);
  box-shadow:
    0 0 0 4px var(--surface-hi),
    0 0 0 7px var(--tooltip-border);
  transform: translateY(-2px);
}
.art {
  height: 52px;
  display: grid;
  place-items: center;
}
.ico {
  width: 64px;
  height: 46px;
}
.name {
  font-size: min(18px, 4.6cqw);
}
/* 四個字以上（加注音）縮小一點，才不會跟隔壁疊在一起 */
.name.long {
  font-size: min(13px, 3.3cqw);
}
.name.longer {
  font-size: min(10.5px, 2.7cqw);
}
.empty {
  flex: 1;
  margin: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 8px;
  font-size: 22px;
  color: var(--text-muted);
}
</style>
