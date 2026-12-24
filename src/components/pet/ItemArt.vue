<script setup lang="ts">
import type { ShopItem } from '@/types/pet'
import FurnitureArt from './FurnitureArt.vue'
import HatArt, { HAT_THUMB } from './HatArt.vue'
import PetOutfit, { OUTFIT_THUMB } from './PetOutfit.vue'

// 商品的圖（商店格子、拆禮物共用）；大小由外面給，emoji 的字級用 --emoji
defineProps<{ item: ShopItem }>()
</script>

<template>
  <span class="item-art" aria-hidden="true">
    <template v-if="item.category === 'hat'">
      <svg v-if="item.art" :viewBox="HAT_THUMB[item.art]"><HatArt :art="item.art" /></svg>
      <template v-else>{{ item.icon }}</template>
    </template>
    <FurnitureArt v-else-if="item.category === 'furniture'" :art="item.art" />
    <svg v-else-if="item.category === 'outfit'" :viewBox="OUTFIT_THUMB[item.shape]">
      <PetOutfit :shape="item.shape" :color="item.color" layer="all" />
    </svg>
    <span v-else class="swatch">
      <i :style="{ background: item.wall }" /><i :style="{ background: item.floor }" />
    </span>
  </span>
</template>

<style scoped>
.item-art {
  display: grid;
  place-items: center;
  font-size: var(--emoji, 42px);
  line-height: 1;
}
.item-art > svg {
  width: 100%;
  height: 100%;
  min-height: 0;
}
.swatch {
  display: grid;
  grid-template-rows: 7fr 3fr;
  width: 94%;
  height: 100%;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 0 0 2px var(--surface-hi);
}
.swatch i {
  display: block;
}
</style>
