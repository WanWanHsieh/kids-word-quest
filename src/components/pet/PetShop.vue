<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { ItemCategory, ShopItem } from '@/types/pet'
import { shopItems, shortBy, type Spot } from '@/lib/petRoom'
import { useProgressStore } from '@/stores/progress'
import { burstFrom } from '@/composables/useBurst'
import { sfx } from '@/lib/sfx'
import ZhuyinText from '@/components/ZhuyinText.vue'
import ItemGrid from './ItemGrid.vue'

// 星星商店：只賣還沒買的；買過的在包包（PetBag）。
// 點一下先試穿／預覽（selected），再按下面的按鈕買，買了馬上穿上或擺出來
const selected = defineModel<ShopItem | undefined>('selected')
/** 買下家具時放哪裡（畫面中間，或試擺時拖到的位置） */
const props = defineProps<{ at?: Spot }>()
const progress = useProgressStore()

const tab = ref<ItemCategory>('hat')
/** 剛買到一樣東西：提醒孩子在包包裡 */
const bought = ref(false)
watch(tab, () => {
  selected.value = undefined
  bought.value = false
})
const items = computed(() => shopItems(progress.data, tab.value))
const short = (it: ShopItem): number => shortBy(progress.data, it)

function pick(it: ShopItem): void {
  sfx.pop()
  bought.value = false
  selected.value = selected.value?.id === it.id ? undefined : it
}

const shaking = ref(false)
async function buy(ev: Event): Promise<void> {
  const it = selected.value
  if (!it) return
  const btn = ev.currentTarget as Element
  if (progress.buy(it) === 'bought') {
    sfx.ok()
    burstFrom(btn, 14)
    progress.toggleItem(it, props.at)
    selected.value = undefined
    bought.value = true
    return
  }
  sfx.no()
  shaking.value = false
  await nextTick()
  shaking.value = true
}
</script>

<template>
  <div class="shop card-frame">
    <ItemGrid
      v-model:tab="tab"
      :items="items"
      :selected-id="selected?.id ?? null"
      :label="(it) => `${it.name}，${it.price} 顆星`"
      @pick="pick"
    >
      <template #default="{ it }">
        <span class="price" :class="{ dim: short(it) > 0 }" aria-hidden="true"
          >⭐ {{ it.price }}</span
        >
        <span v-if="short(it) > 0" class="lack" aria-hidden="true"
          ><ZhuyinText :text="`還差${short(it)}顆`" zy="ㄏㄞˊ ㄔㄚ ㄎㄜ"
        /></span>
      </template>
      <template #empty>
        <span aria-hidden="true">🎉</span
        ><ZhuyinText text="都買到了！" zy="ㄉㄡ ㄇㄞˇ ㄉㄠˋ ˙ㄌㄜ" />
      </template>
    </ItemGrid>

    <div class="bar">
      <button
        v-if="selected && short(selected) === 0"
        class="btn btn-primary act"
        :aria-label="`用 ${selected.price} 顆星買`"
        @click="buy"
      >
        <ZhuyinText text="買" zy="ㄇㄞˇ" /><span class="cost">⭐ {{ selected.price }}</span>
      </button>
      <button
        v-else-if="selected"
        class="btn btn-secondary act"
        :class="{ shake: shaking }"
        :aria-label="`星星不夠，還差 ${short(selected)} 顆`"
        @click="buy"
        @animationend="shaking = false"
      >
        <ZhuyinText :text="`還差${short(selected)}顆星`" zy="ㄏㄞˊ ㄔㄚ ㄎㄜ ㄒㄧㄥ" />
      </button>
      <p v-else class="hint" role="status">
        <template v-if="bought">
          <span aria-hidden="true">🎒 </span
          ><ZhuyinText text="放進包包了！" zy="ㄈㄤˋ ㄐㄧㄣˋ ㄅㄠ ㄅㄠ ˙ㄌㄜ" />
        </template>
        <ZhuyinText v-else text="點一下看看" zy="ㄉㄧㄢˇ ㄧˊ ㄒㄧㄚˋ ㄎㄢˋ ˙ㄎㄢ" />
      </p>
    </div>
  </div>
</template>

<style scoped>
.shop {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 12px 10px 10px;
}
.price {
  padding: 0 10px;
  border-radius: var(--radius-pill);
  background: var(--surface-hi);
  font-size: 17px;
  font-weight: 800;
  line-height: 1.6;
}
.price.dim {
  color: var(--text-muted);
}
.lack {
  font-size: 15px;
  color: var(--accent-red);
}
.bar {
  flex: none;
  display: flex;
  justify-content: center;
  padding-top: 8px;
}
.act {
  width: 100%;
  min-height: 64px;
}
.cost {
  font-weight: 800;
}
.act.shake {
  animation: shake 0.45s;
}
.hint {
  margin: 0;
  min-height: 64px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 22px;
  color: var(--text-muted);
}
</style>
