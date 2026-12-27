<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { FurnitureItem, RoomDef } from '@/types/pet'
import type { Word } from '@/types/content'
import type { DialogLine } from '@/components/BoboDialog.vue'
import { getPet, PET_NAMES } from '@/data/petRoom'
import { gardenSpots } from '@/lib/garden'
import { goRoom } from '@/lib/petRoom'
import { asWord, iconOf } from '@/lib/petWords'
import { emptyProgress } from '@/lib/progressStorage'
import { decodeVisit } from '@/lib/visit'
import { loadMapMode } from '@/lib/mapPref'
import { sfx } from '@/lib/sfx'
import { useSpeech } from '@/composables/useSpeech'
import ZhuyinText from '@/components/ZhuyinText.vue'
import PetRoomScene from '@/components/pet/PetRoomScene.vue'
import RoomTabs from '@/components/pet/RoomTabs.vue'

// 參觀朋友的小屋：小屋的樣子從網址讀出來，只能看，不會存進自己的進度
const props = defineProps<{ code: string }>()
const router = useRouter()

const use3d = ref(loadMapMode() === '3d')
const PetRoom3D = defineAsyncComponent({
  loader: () => import('@/components/pet/PetRoom3D.vue'),
  onError: (_err, _retry, fail) => {
    use3d.value = false
    fail()
  },
})

/** 只在這個畫面用的假進度，換房間才能沿用小屋的做法 */
const data = ref({ ...emptyProgress(), pet: decodeVisit(props.code) })
const pet = computed(() => data.value.pet)
const kind = computed(() => getPet(pet.value?.kind))
const nameZy = computed(() => PET_NAMES.find((n) => n.text === pet.value?.name)?.zy ?? '')

const fixtures = computed(() =>
  pet.value?.room === 'garden' ? gardenSpots(pet.value.garden, null) : [],
)

const speech = useSpeech()
const HELLO: DialogLine = { text: '歡迎來玩！', zy: 'ㄏㄨㄢ ㄧㄥˊ ㄌㄞˊ ㄨㄢˊ' }
const hop = ref(false)
const saying = ref<DialogLine | null>(kind.value ? HELLO : null)
const word = ref<Word | null>(null)
let timer = window.setTimeout(hush, 4000)
function hush(): void {
  saying.value = null
  word.value = null
  hop.value = false
}
function show(line: DialogLine | null, w: Word | null): void {
  saying.value = line
  word.value = w
  clearTimeout(timer)
  timer = window.setTimeout(hush, 2600)
}
function tapPet(): void {
  sfx.pop()
  speech.stop()
  hop.value = false
  requestAnimationFrame(() => (hop.value = true))
  show(HELLO, null)
}
function enter(r: RoomDef): void {
  if (!goRoom(data.value, r.id)) return
  sfx.pop()
  show(null, asWord(`room-${r.id}`, r, r.icon))
  void speech.speak(r.en)
}
function nameIt(item: FurnitureItem): void {
  show(null, asWord(item.id, item, iconOf(item)))
  void speech.speak(item.en)
}
function play(): void {
  sfx.tap()
  void router.push('/')
}
onBeforeUnmount(() => {
  clearTimeout(timer)
  speech.stop()
})
</script>

<template>
  <section class="screen visit bg-lav">
    <header class="hdr wine-bar">
      <span class="ttl">
        <template v-if="pet?.name">
          <ZhuyinText :text="pet.name" :zy="nameZy" /><ZhuyinText
            text="的小屋"
            zy="˙ㄉㄜ ㄒㄧㄠˇ ㄨ"
          />
        </template>
        <ZhuyinText v-else text="朋友的小屋" zy="ㄆㄥˊ ㄧㄡˇ ˙ㄉㄜ ㄒㄧㄠˇ ㄨ" />
      </span>
      <span v-if="pet" class="tag"><ZhuyinText text="參觀中" zy="ㄘㄢ ㄍㄨㄢ ㄓㄨㄥ" /></span>
    </header>

    <div v-if="pet && kind" class="body col room-col">
      <component
        :is="use3d ? PetRoom3D : PetRoomScene"
        :key="use3d ? '3d' : pet.room"
        class="scene"
        :kind="kind"
        :look="pet"
        :hop="hop"
        :saying="saying"
        :word="word"
        :asking="null"
        :sentence="false"
        :dancing="false"
        :movable="[]"
        :fixtures="fixtures"
        visiting
        @tap-pet="tapPet"
        @name="nameIt"
        @unsupported="use3d = false"
      />
      <div class="bottom">
        <div class="tabs"><RoomTabs :room="pet.room" @enter="enter" /></div>
        <button class="btn btn-primary go" type="button" @click="play">
          <ZhuyinText text="去玩單字冒險島" zy="ㄑㄩˋ ㄨㄢˊ ㄉㄢ ㄗˋ ㄇㄠˋ ㄒㄧㄢˇ ㄉㄠˇ" />
        </button>
      </div>
    </div>

    <div v-else class="body col lost">
      <span class="house" aria-hidden="true">🏚️</span>
      <p class="mint msg">
        <ZhuyinText text="找不到這間小屋" zy="ㄓㄠˇ ㄅㄨˊ ㄉㄠˋ ㄓㄜˋ ㄐㄧㄢ ㄒㄧㄠˇ ㄨ" />
      </p>
      <button class="btn btn-primary go" type="button" @click="play">
        <ZhuyinText text="去玩單字冒險島" zy="ㄑㄩˋ ㄨㄢˊ ㄉㄢ ㄗˋ ㄇㄠˋ ㄒㄧㄢˇ ㄉㄠˇ" />
      </button>
    </div>
  </section>
</template>

<style scoped>
.visit {
  padding-top: 0;
}
.hdr {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 78px;
  padding: calc(env(safe-area-inset-top) / var(--s, 1) + 12px) 14px 10px;
  z-index: 5;
}
.ttl {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 22px;
}
.tag {
  flex: none;
  padding: 2px 12px;
  border-radius: var(--radius-pill);
  background: var(--surface);
  color: var(--text);
  font-size: 17px;
}
.body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 22px 14px 12px;
}
.scene {
  flex: 1;
  min-height: 200px;
}
.bottom {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.tabs {
  display: flex;
  justify-content: center;
}
.go {
  flex: none;
  align-self: center;
  width: 100%;
  max-width: 572px;
  min-height: 66px;
  font-size: 22px;
}
.lost {
  align-items: center;
  justify-content: center;
}
.house {
  font-size: 96px;
  line-height: 1;
}
.msg {
  margin: 0;
  padding: 12px 20px;
  font-size: 24px;
}
/* 手機橫拿：高度不夠上下排，按鈕放右邊 */
@container (min-width: 560px) and (max-height: 520px) {
  .body.room-col {
    flex-direction: row;
    align-items: center;
    max-width: calc((100cqh - 112px) * 2.4 + 360px);
  }
  .scene {
    align-self: stretch;
    min-width: 0;
    min-height: 0;
  }
  .bottom {
    width: 345px;
  }
  .bottom .go {
    font-size: 18px;
  }
}
</style>
