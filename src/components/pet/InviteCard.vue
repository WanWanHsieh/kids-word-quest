<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import type { PetState } from '@/lib/progressStorage'
import type { PetKind } from '@/types/pet'
import { gardenSpots } from '@/lib/garden'
import { visitUrl } from '@/lib/visit'
import { sfx } from '@/lib/sfx'
import ZhuyinText from '@/components/ZhuyinText.vue'
import PetRoomScene from './PetRoomScene.vue'

// 邀請參觀：把現在的小屋做成一條連結傳給朋友。看到的是傳出去當下的樣子
const props = defineProps<{ pet: PetState; kind: PetKind }>()
const emit = defineEmits<{ close: [] }>()

/** 要不要寫寵物的名字：先不寫，免得取的是真名 */
const withName = ref(false)
const url = computed(() => visitUrl(props.pet, withName.value))
const canShare = typeof navigator.share === 'function'
/** copied：複製好了；manual：瀏覽器不給複製，把連結給人自己複製 */
const state = ref<'' | 'copied' | 'manual'>('')

const closeBtn = ref<HTMLButtonElement>()
const linkEl = ref<HTMLInputElement>()
onMounted(() => closeBtn.value?.focus({ preventScroll: true }))

function pickName(on: boolean): void {
  sfx.tap()
  withName.value = on
  state.value = ''
}
async function share(): Promise<void> {
  sfx.tap()
  state.value = ''
  try {
    await navigator.share({ title: '單字冒險島', url: url.value })
  } catch (e) {
    // 自己按取消不算失敗
    if (!(e instanceof DOMException && e.name === 'AbortError')) await copy()
  }
}
async function copy(): Promise<void> {
  try {
    await navigator.clipboard.writeText(url.value)
    state.value = 'copied'
    sfx.ok()
  } catch {
    state.value = 'manual'
    await nextTick()
    linkEl.value?.select()
  }
}
function close(): void {
  sfx.tap()
  emit('close')
}
</script>

<template>
  <div class="mask" @click.self="close" @keydown.esc="close">
    <div class="invite card-frame" role="dialog" aria-modal="true" aria-label="邀請參觀">
      <div class="wine-bar"><ZhuyinText text="邀請參觀" zy="ㄧㄠ ㄑㄧㄥˇ ㄘㄢ ㄍㄨㄢ" /></div>
      <button ref="closeBtn" class="round-btn close" type="button" aria-label="關閉" @click="close">
        ✕
      </button>
      <div class="inside">
        <!-- 只是給人看的預覽，不能操作 -->
        <div class="preview" inert aria-hidden="true">
          <PetRoomScene
            class="mini"
            :kind="kind"
            :look="pet"
            :hop="false"
            :saying="null"
            :word="null"
            :asking="null"
            :sentence="false"
            :dancing="false"
            :movable="[]"
            :fixtures="pet.room === 'garden' ? gardenSpots(pet.garden, null) : []"
            visiting
          />
        </div>

        <div class="ask">
          <ZhuyinText
            text="要寫寵物的名字嗎？"
            zy="ㄧㄠˋ ㄒㄧㄝˇ ㄔㄨㄥˇ ㄨˋ ˙ㄉㄜ ㄇㄧㄥˊ ˙ㄗ ˙ㄇㄚ"
          />
          <div class="opts">
            <button
              class="opt"
              :class="{ on: !withName }"
              type="button"
              :aria-pressed="!withName"
              @click="pickName(false)"
            >
              <ZhuyinText text="不寫" zy="ㄅㄨˋ ㄒㄧㄝˇ" />
            </button>
            <button
              class="opt"
              :class="{ on: withName }"
              type="button"
              :aria-pressed="withName"
              @click="pickName(true)"
            >
              <ZhuyinText text="寫名字" zy="ㄒㄧㄝˇ ㄇㄧㄥˊ ˙ㄗ" />
            </button>
          </div>
        </div>

        <button v-if="canShare" class="btn btn-primary" type="button" @click="share">
          <ZhuyinText text="傳給朋友" zy="ㄔㄨㄢˊ ㄍㄟˇ ㄆㄥˊ ㄧㄡˇ" />
        </button>
        <button
          class="btn"
          :class="canShare ? 'btn-secondary' : 'btn-primary'"
          type="button"
          @click="copy"
        >
          <ZhuyinText v-if="state === 'copied'" text="複製好了！" zy="ㄈㄨˋ ㄓˋ ㄏㄠˇ ˙ㄌㄜ" />
          <ZhuyinText v-else text="複製連結" zy="ㄈㄨˋ ㄓˋ ㄌㄧㄢˊ ㄐㄧㄝˊ" />
        </button>
        <label v-if="state === 'manual'" class="manual">
          <ZhuyinText text="長按連結來複製" zy="ㄔㄤˊ ㄢˋ ㄌㄧㄢˊ ㄐㄧㄝˊ ㄌㄞˊ ㄈㄨˋ ㄓˋ" />
          <input ref="linkEl" :value="url" readonly />
        </label>

        <p class="note mint">
          <ZhuyinText
            text="拿到連結的人都看得到，"
            zy="ㄋㄚˊ ㄉㄠˋ ㄌㄧㄢˊ ㄐㄧㄝˊ ˙ㄉㄜ ㄖㄣˊ ㄉㄡ ㄎㄢˋ ˙ㄉㄜ ㄉㄠˋ"
          /><ZhuyinText text="傳出去不能收回。" zy="ㄔㄨㄢˊ ㄔㄨ ㄑㄩˋ ㄅㄨˋ ㄋㄥˊ ㄕㄡ ㄏㄨㄟˊ" />
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.mask {
  position: absolute;
  inset: 0;
  z-index: 40;
  display: grid;
  grid-template-columns: minmax(0, 390px);
  place-content: center;
  padding: 14px;
  background: rgba(43, 27, 94, 0.45);
}
.invite {
  position: relative;
  max-height: calc(100cqh - 28px);
  overflow-y: auto;
  animation: pop-in 0.3s var(--ease-pop);
}
.close {
  position: absolute;
  top: 6px;
  right: 8px;
  z-index: 2;
  width: 46px;
  height: 46px;
  font-size: 20px;
}
.inside {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 22px 16px 18px;
}
.preview {
  height: 176px;
  display: flex;
  pointer-events: none;
}
.mini {
  flex: 1;
  min-width: 0;
}
/* 預覽不能滑，箭頭不用出現 */
.mini :deep(.nudge) {
  display: none;
}
.ask {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  font-size: 20px;
}
.opts {
  width: 100%;
  display: flex;
  gap: 10px;
}
.opt {
  flex: 1;
  min-height: 56px;
  border-radius: var(--radius-pill);
  background: var(--surface-2);
  color: var(--text);
  font-size: 20px;
}
.opt.on {
  background: var(--sun);
  box-shadow: inset 0 0 0 3px var(--surface-hi);
}
.inside .btn {
  width: 100%;
  min-height: 60px;
  font-size: 22px;
}
.manual {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 18px;
}
.manual input {
  width: 100%;
  min-height: 44px;
  padding: 0 10px;
  border-radius: 12px;
  border: 2px solid var(--line);
  background: #fff;
  color: var(--text);
  font-size: 16px;
}
.note {
  margin: 0;
  padding: 8px 6px;
  font-size: 17px;
  text-align: center;
}
@media (prefers-reduced-motion: reduce) {
  .invite {
    animation: none;
  }
}
</style>
