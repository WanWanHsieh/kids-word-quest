<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import type { ItemCategory, ShopItem } from '@/types/pet'
import { CATEGORIES, SHOP } from '@/data/petRoom'
import { isEquipped, shortBy } from '@/lib/petRoom'
import { useProgressStore } from '@/stores/progress'
import { burstFrom } from '@/composables/useBurst'
import { sfx } from '@/lib/sfx'
import ZhuyinText from '@/components/ZhuyinText.vue'
import PetOutfit, { OUTFIT_THUMB } from './PetOutfit.vue'
import FurnitureArt from './FurnitureArt.vue'

// 星星商店：分四類；點一下先試穿／預覽（selected），再按下面的按鈕買或穿上
const selected = defineModel<ShopItem | undefined>('selected')
/** 新家具擺在房間的哪附近（目前畫面中間，房間寬度 %） */
const props = defineProps<{ at?: number }>()
const spot = (): { x: number } | undefined => (props.at === undefined ? undefined : { x: props.at })
const progress = useProgressStore()

const tab = ref<ItemCategory>('hat')
const items = computed(() => SHOP.filter((i) => i.category === tab.value))
const pet = computed(() => progress.data.pet)
const owned = (it: ShopItem): boolean => progress.data.owned.includes(it.id)
const equipped = (it: ShopItem): boolean => isEquipped(pet.value, it)
const short = (it: ShopItem): number => shortBy(progress.data, it)

function pickTab(c: ItemCategory): void {
  sfx.tap()
  tab.value = c
  selected.value = undefined
}

function pick(it: ShopItem): void {
  sfx.pop()
  selected.value = selected.value?.id === it.id ? undefined : it
}

/** 按鈕上的字：依種類與狀態 */
const ACTION: Record<ItemCategory, [on: [string, string], off: [string, string]]> = {
  hat: [
    ['戴上', 'ㄉㄞˋ ㄕㄤˋ'],
    ['拿下', 'ㄋㄚˊ ㄒㄧㄚˋ'],
  ],
  outfit: [
    ['穿上', 'ㄔㄨㄢ ㄕㄤˋ'],
    ['脫下', 'ㄊㄨㄛ ㄒㄧㄚˋ'],
  ],
  furniture: [
    ['擺出來', 'ㄅㄞˇ ㄔㄨ ˙ㄌㄞ'],
    ['收起來', 'ㄕㄡ ㄑㄧˇ ˙ㄌㄞ'],
  ],
  background: [
    ['換上', 'ㄏㄨㄢˋ ㄕㄤˋ'],
    ['換回來', 'ㄏㄨㄢˋ ㄏㄨㄟˊ ˙ㄌㄞ'],
  ],
}
const action = computed(() => {
  const it = selected.value
  if (!it) return null
  if (!owned(it)) return short(it) > 0 ? { kind: 'short' as const } : { kind: 'buy' as const }
  const [on, off] = ACTION[it.category]
  const [text, zy] = equipped(it) ? off : on
  return { kind: 'toggle' as const, text, zy }
})

const shaking = ref(false)
async function act(ev: Event): Promise<void> {
  const it = selected.value
  if (!it) return
  const btn = ev.currentTarget as Element
  if (owned(it)) {
    sfx.tap()
    progress.toggleItem(it, spot())
    return
  }
  if (progress.buy(it) === 'bought') {
    sfx.ok()
    burstFrom(btn, 14)
    progress.toggleItem(it, spot())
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

    <div class="grid">
      <button
        v-for="it in items"
        :key="it.id"
        class="tile"
        :class="{ on: selected?.id === it.id }"
        :aria-pressed="selected?.id === it.id"
        :aria-label="`${it.name}，${owned(it) ? '買過了' : `${it.price} 顆星`}`"
        @click="pick(it)"
      >
        <span class="art" aria-hidden="true">
          <template v-if="it.category === 'hat'">{{ it.icon }}</template>
          <FurnitureArt v-else-if="it.category === 'furniture'" class="furn-ico" :art="it.art" />
          <svg v-else-if="it.category === 'outfit'" :viewBox="OUTFIT_THUMB[it.shape]">
            <PetOutfit :shape="it.shape" :color="it.color" layer="all" />
          </svg>
          <span v-else class="swatch">
            <i :style="{ background: it.wall }" /><i :style="{ background: it.floor }" />
          </span>
        </span>
        <span class="name"><ZhuyinText :text="it.name" :zy="it.zy" /></span>
        <span v-if="equipped(it)" class="chk" aria-hidden="true">✓</span>
        <span v-if="owned(it)" class="tag mine" aria-hidden="true"
          ><ZhuyinText text="有了" zy="ㄧㄡˇ ˙ㄌㄜ"
        /></span>
        <template v-else>
          <span class="tag price" :class="{ dim: short(it) > 0 }" aria-hidden="true"
            >⭐ {{ it.price }}</span
          >
          <span v-if="short(it) > 0" class="lack" aria-hidden="true"
            ><ZhuyinText :text="`還差${short(it)}顆`" zy="ㄏㄞˊ ㄔㄚ ㄎㄜ"
          /></span>
        </template>
      </button>
    </div>

    <div class="bar">
      <button
        v-if="action?.kind === 'buy'"
        class="btn btn-primary act"
        :aria-label="`用 ${selected?.price} 顆星買`"
        @click="act"
      >
        <ZhuyinText text="買" zy="ㄇㄞˇ" /><span class="cost">⭐ {{ selected?.price }}</span>
      </button>
      <button
        v-else-if="action?.kind === 'short'"
        class="btn btn-secondary act"
        :class="{ shake: shaking }"
        :aria-label="`星星不夠，還差 ${selected ? short(selected) : 0} 顆`"
        @click="act"
        @animationend="shaking = false"
      >
        <ZhuyinText
          :text="`還差${selected ? short(selected) : 0}顆星`"
          zy="ㄏㄞˊ ㄔㄚ ㄎㄜ ㄒㄧㄥ"
        />
      </button>
      <button v-else-if="action?.kind === 'toggle'" class="btn btn-primary act" @click="act">
        <ZhuyinText :text="action.text" :zy="action.zy" />
      </button>
      <p v-else class="hint">
        <ZhuyinText text="點一下看看" zy="ㄉㄧㄢˇ ㄧ ㄒㄧㄚˋ ㄎㄢˋ ˙ㄎㄢ" />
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
  font-size: 42px;
  line-height: 1;
}
.art .furn-ico {
  width: 64px;
  height: 46px;
}
.art svg {
  width: 64px;
  height: 46px;
}
.swatch {
  display: grid;
  grid-template-rows: 7fr 3fr;
  width: 60px;
  height: 46px;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 0 0 2px var(--surface-hi);
}
.swatch i {
  display: block;
}
.name {
  font-size: 18px;
}
.tag {
  padding: 0 10px;
  border-radius: var(--radius-pill);
  font-size: 17px;
  font-weight: 800;
  line-height: 1.6;
}
.price {
  background: var(--surface-hi);
}
.price.dim {
  color: var(--text-muted);
}
.mine {
  background: var(--surface-mint);
  font-weight: 400;
  line-height: 1.3;
}
.lack {
  font-size: 15px;
  color: var(--accent-red);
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
  display: grid;
  place-items: center;
  font-size: 22px;
  color: var(--text-muted);
}
</style>
