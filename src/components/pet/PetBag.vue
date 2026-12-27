<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ItemCategory, ShopItem } from '@/types/pet'
import { getRoom } from '@/data/petRoom'
import { awayRoomOf, bagItems, isEquipped, type Spot } from '@/lib/petRoom'
import { useProgressStore } from '@/stores/progress'
import { sfx } from '@/lib/sfx'
import ZhuyinText from '@/components/ZhuyinText.vue'
import ItemGrid from './ItemGrid.vue'

// 包包（2026-12-27 使用者要求）：已經有的東西都在這裡，點一下拿出來，再點一下收起來
/** 拿出家具時擺在哪裡（畫面中間） */
const props = defineProps<{ at?: Spot }>()
const progress = useProgressStore()

const tab = ref<ItemCategory>('hat')
const items = computed(() => bagItems(progress.data, tab.value))
const out = (it: ShopItem): boolean => isEquipped(progress.data.pet, it)
/** 擺在別間的家具：是哪一間。點了會搬到這間 */
const elsewhere = (it: ShopItem) => {
  const id = it.category === 'furniture' ? awayRoomOf(progress.data.pet, it.id) : null
  return id ? getRoom(id) : null
}

/** 拿出來之後，格子上寫什麼 */
const OUT: Record<ItemCategory, { text: string; zy: string }> = {
  hat: { text: '戴著', zy: 'ㄉㄞˋ ˙ㄓㄜ' },
  outfit: { text: '穿著', zy: 'ㄔㄨㄢ ˙ㄓㄜ' },
  furniture: { text: '擺著', zy: 'ㄅㄞˇ ˙ㄓㄜ' },
  background: { text: '換上了', zy: 'ㄏㄨㄢˋ ㄕㄤˋ ˙ㄌㄜ' },
}
function label(it: ShopItem): string {
  if (out(it)) return `${it.name}，${OUT[it.category].text}，點一下收起來`
  const room = elsewhere(it)
  return room ? `${it.name}，在${room.name}，點一下搬過來` : `${it.name}，點一下拿出來`
}

function toggle(it: ShopItem): void {
  sfx.pop()
  progress.toggleItem(it, props.at)
}
</script>

<template>
  <div class="bag card-frame">
    <ItemGrid v-model:tab="tab" :items="items" :label="label" @pick="toggle">
      <template #default="{ it }">
        <template v-if="out(it)">
          <span class="chk" aria-hidden="true">✓</span>
          <span class="tag out" aria-hidden="true"
            ><ZhuyinText :text="OUT[it.category].text" :zy="OUT[it.category].zy"
          /></span>
        </template>
        <span v-else-if="elsewhere(it)" class="tag" aria-hidden="true"
          >{{ elsewhere(it)?.icon
          }}<ZhuyinText :text="elsewhere(it)?.name ?? ''" :zy="elsewhere(it)?.zy ?? ''"
        /></span>
        <span v-else class="tag in" aria-hidden="true">🎒</span>
      </template>
      <template #empty>
        <span aria-hidden="true">🎒</span
        ><ZhuyinText text="還沒有東西" zy="ㄏㄞˊ ㄇㄟˊ ㄧㄡˇ ㄉㄨㄥ ˙ㄒㄧ" />
      </template>
    </ItemGrid>
  </div>
</template>

<style scoped>
.bag {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 12px 10px 10px;
}
.tag {
  display: flex;
  align-items: center;
  gap: 2px;
  min-height: 28px;
  padding: 0 10px;
  border-radius: var(--radius-pill);
  background: var(--surface-hi);
  font-size: 17px;
  line-height: 1.3;
}
.out {
  background: var(--surface-mint);
}
.in {
  background: none;
}
.chk {
  position: absolute;
  top: -6px;
  right: -6px;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--leaf);
  color: var(--text);
  font-size: 18px;
  line-height: 30px;
  text-align: center;
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.12);
}
</style>
