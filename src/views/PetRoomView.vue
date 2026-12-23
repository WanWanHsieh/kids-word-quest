<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import type { ShopItem } from '@/types/pet'
import type { DialogLine } from '@/components/BoboDialog.vue'
import { GIFT_ITEM_ID, getItem, getPet, PET_LINES, PET_NAMES } from '@/data/petRoom'
import { previewLook, type Spot } from '@/lib/petRoom'
import { useProgressStore } from '@/stores/progress'
import { sfx } from '@/lib/sfx'
import ZhuyinText from '@/components/ZhuyinText.vue'
import PetHatch from '@/components/pet/PetHatch.vue'
import PetRoomScene from '@/components/pet/PetRoomScene.vue'
import PetShop from '@/components/pet/PetShop.vue'

const router = useRouter()
const progress = useProgressStore()

const pet = computed(() => progress.data.pet)
const kind = computed(() => getPet(pet.value?.kind))
/** 預設名字有注音；自己打的名字沒有注音，直接顯示 */
const nameZy = computed(() => PET_NAMES.find((n) => n.text === pet.value?.name)?.zy ?? '')

const selected = ref<ShopItem | undefined>()
/** 目前畫面中間在房間的哪裡（房間寬度 %）：試擺、新買的家具放這附近 */
const viewX = ref(50)
/** 試擺中的家具被拖到哪裡（換選別的就作廢）；買下時就放在這裡 */
const trySpot = ref<{ id: string; x: number; y: number } | null>(null)
watch(selected, () => (trySpot.value = null))
const at = computed<Spot>(() => {
  const t = trySpot.value
  return t && t.id === selected.value?.id ? { x: t.x, y: t.y } : { x: viewX.value }
})
const look = computed(() => (pet.value ? previewLook(pet.value, selected.value, at.value) : null))
/** 擺出來的家具，加上正在試擺的那件，都可以拖 */
const movable = computed(() => {
  const ids = pet.value?.furniture.map((f) => f.id) ?? []
  const s = selected.value
  return s?.category === 'furniture' && !ids.includes(s.id) ? [...ids, s.id] : ids
})
function onPlace(id: string, x: number, y: number): void {
  if (pet.value?.furniture.some((f) => f.id === id)) progress.placeFurniture(id, x, y)
  else trySpot.value = { id, x, y }
}

// 商店平常收起來，房間才大；點「商店」從下面滑上來
const shopOpen = ref(false)
function openShop(): void {
  sfx.tap()
  shopOpen.value = true
}
function closeShop(): void {
  sfx.tap()
  shopOpen.value = false
  selected.value = undefined
}

function back(): void {
  sfx.tap()
  if (router.options.history.state.back) router.back()
  else void router.push('/')
}

function onHatched(k: string, name: string): void {
  progress.hatch(k, name, getItem(GIFT_ITEM_ID))
  say()
}

// 點寵物：跳一下、輪流說一句話
const hop = ref(false)
const saying = ref<DialogLine | null>(null)
let lineAt = 0
let timer = 0
function say(): void {
  sfx.pop()
  hop.value = false
  requestAnimationFrame(() => (hop.value = true))
  saying.value = PET_LINES[lineAt++ % PET_LINES.length] ?? null
  clearTimeout(timer)
  timer = window.setTimeout(() => {
    saying.value = null
    hop.value = false
  }, 2200)
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <section class="screen pet-room bg-lav">
    <header class="hdr wine-bar">
      <button class="round-btn" aria-label="回地圖" @click="back">←</button>
      <span class="ttl">
        <template v-if="pet && kind">
          <ZhuyinText :text="pet.name" :zy="nameZy" /><ZhuyinText
            text="的小屋"
            zy="˙ㄉㄜ ㄒㄧㄠˇ ㄨ"
          />
        </template>
        <ZhuyinText v-else text="寵物小屋" zy="ㄔㄨㄥˇ ㄨˋ ㄒㄧㄠˇ ㄨ" />
      </span>
      <span class="stars-pill" :aria-label="`可以用的星星 ${progress.data.wallet} 顆`">
        <span aria-hidden="true">⭐</span><b>{{ progress.data.wallet }}</b>
      </span>
    </header>

    <PetHatch v-if="!pet || !kind" @done="onHatched" />

    <div v-else-if="look" class="body col">
      <PetRoomScene
        class="scene"
        :kind="kind"
        :look="look"
        :hop="hop"
        :saying="saying"
        :movable="movable"
        @tap-pet="say"
        @place="onPlace"
        @view="viewX = $event"
      />
      <div v-if="shopOpen" class="drawer">
        <button class="round-btn close" type="button" aria-label="收起商店" @click="closeShop">
          ✕
        </button>
        <PetShop v-model:selected="selected" class="shop-panel" :at="at" />
      </div>
      <button v-else class="btn btn-primary shop-btn" type="button" @click="openShop">
        <span aria-hidden="true">🛍️</span><ZhuyinText text="商店" zy="ㄕㄤ ㄉㄧㄢˋ" />
      </button>
    </div>
  </section>
</template>

<style scoped>
.pet-room {
  padding-top: 0;
}
.hdr {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: calc(env(safe-area-inset-top) / var(--s, 1) + 12px) 14px 10px;
  z-index: 5;
}
.hdr .stars-pill {
  height: 44px;
  padding: 0 12px;
  font-size: 22px;
}
.hdr .round-btn {
  width: 56px;
  height: 56px;
  font-size: 26px;
}
.ttl {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 22px;
  text-align: center;
}
.body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 22px 14px 12px;
}
.scene {
  flex: 1;
  min-height: 200px;
}
.drawer {
  position: relative;
  flex: none;
  height: 56%;
  display: flex;
  flex-direction: column;
  animation: drawer-up 0.28s var(--ease-pop);
}
.shop-panel {
  flex: 1;
  min-height: 0;
}
.close {
  position: absolute;
  top: -22px;
  right: 6px;
  z-index: 3;
  width: 48px;
  height: 48px;
  font-size: 22px;
}
.shop-btn {
  flex: none;
  align-self: center;
  min-width: 180px;
  min-height: 64px;
  gap: 8px;
  font-size: 26px;
}
@keyframes drawer-up {
  from {
    transform: translateY(40%);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .drawer {
    animation: none;
  }
}
</style>
