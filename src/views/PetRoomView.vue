<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { ShopItem } from '@/types/pet'
import type { DialogLine } from '@/components/BoboDialog.vue'
import { GIFT_ITEM_ID, getItem, getPet, PET_LINES, PET_NAMES } from '@/data/petRoom'
import { previewLook } from '@/lib/petRoom'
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
const look = computed(() => (pet.value ? previewLook(pet.value, selected.value) : null))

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
        @tap-pet="say"
      />
      <PetShop v-model:selected="selected" class="shop-panel" />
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
  flex: none;
  height: 34cqh;
  min-height: 230px;
}
.shop-panel {
  flex: 1;
}
</style>
