<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { FISHES, SEEDS, type Fish, type Seed } from '@/data/garden'
import { useProgressStore } from '@/stores/progress'
import { burstFrom } from '@/composables/useBurst'
import { sfx } from '@/lib/sfx'
import ZhuyinText from '@/components/ZhuyinText.vue'
import PlantArt from './PlantArt.vue'
import FishArt from './FishArt.vue'

// 花園的面板：點花圃選種子，點魚池買魚、餵魚。點一下先看（念英文），再按下面的按鈕買
const props = defineProps<{
  /** 第幾格花圃；null 是魚池 */
  plot: number | null
}>()
const emit = defineEmits<{ say: [text: string]; planted: []; feed: []; close: [] }>()
const progress = useProgressStore()

const picked = ref<Seed | Fish | null>(null)
const garden = computed(() => progress.data.pet?.garden)
const mine = (id: string): boolean =>
  props.plot === null && garden.value?.fish.includes(id) === true
/** 這格已經長好了，要換別的 */
const replacing = computed(() => props.plot !== null && !!garden.value?.plots[props.plot])
const short = computed(() => Math.max(0, (picked.value?.price ?? 0) - progress.data.wallet))

function pick(it: Seed | Fish): void {
  sfx.pop()
  picked.value = mine(it.id) || picked.value?.id === it.id ? null : it
  emit('say', it.en)
}
const shaking = ref(false)
async function buy(ev: Event): Promise<void> {
  const it = picked.value
  if (!it) return
  const { plot } = props
  const done = plot === null ? progress.addFish(it.id) : progress.plant(plot, it.id)
  if (done === 'bought') {
    sfx.ok()
    burstFrom(ev.currentTarget as Element, 14)
    picked.value = null
    if (plot === null) emit('feed')
    else emit('planted')
    return
  }
  sfx.no()
  shaking.value = false
  await nextTick()
  shaking.value = true
}
function close(): void {
  sfx.tap()
  emit('close')
}
</script>

<template>
  <div class="garden card-frame">
    <button
      class="round-btn close"
      type="button"
      :aria-label="plot === null ? '關掉魚池' : '關掉種子'"
      @click="close"
    >
      ✕
    </button>
    <p class="title">
      <ZhuyinText v-if="plot === null" text="想養什麼魚？" zy="ㄒㄧㄤˇ ㄧㄤˇ ㄕㄣˊ ˙ㄇㄜ ㄩˊ" />
      <ZhuyinText
        v-else-if="replacing"
        text="想換別的嗎？"
        zy="ㄒㄧㄤˇ ㄏㄨㄢˋ ㄅㄧㄝˊ ˙ㄉㄜ ˙ㄇㄚ"
      />
      <ZhuyinText v-else text="想種什麼？" zy="ㄒㄧㄤˇ ㄓㄨㄥˋ ㄕㄣˊ ˙ㄇㄜ" />
    </p>
    <div class="grid" :class="{ two: plot === null }">
      <button
        v-for="it in plot === null ? FISHES : SEEDS"
        :key="it.id"
        class="cell"
        :class="{ on: picked?.id === it.id }"
        type="button"
        :aria-pressed="picked?.id === it.id"
        :aria-label="mine(it.id) ? `${it.name}，已經有了` : `${it.name}，${it.price} 顆星`"
        @click="pick(it)"
      >
        <svg v-if="plot === null" viewBox="0 -4 84 68" aria-hidden="true">
          <FishArt :fish="it.id" />
        </svg>
        <svg v-else viewBox="0 0 110 112" aria-hidden="true">
          <PlantArt :seed="it.id" :stage="3" />
        </svg>
        <span class="info">
          <ZhuyinText :text="it.name" :zy="it.zy" />
          <span class="price" aria-hidden="true">{{ mine(it.id) ? '✓' : `⭐ ${it.price}` }}</span>
        </span>
      </button>
    </div>
    <button
      v-if="picked"
      class="btn act"
      :class="[short ? 'btn-secondary' : 'btn-primary', { shake: shaking }]"
      type="button"
      :aria-label="short ? `星星不夠，還差 ${short} 顆` : `用 ${picked.price} 顆星買`"
      @click="buy"
      @animationend="shaking = false"
    >
      <ZhuyinText v-if="short" :text="`還差${short}顆星`" zy="ㄏㄞˊ ㄔㄚ ㄎㄜ ㄒㄧㄥ" />
      <template v-else>
        <ZhuyinText v-if="plot === null" text="買" zy="ㄇㄞˇ" />
        <ZhuyinText v-else text="種下去" zy="ㄓㄨㄥˋ ㄒㄧㄚˋ ㄑㄩˋ" />
        <b>⭐ {{ picked.price }}</b>
      </template>
    </button>
    <button
      v-else-if="plot === null && garden?.fish.length"
      class="btn btn-primary act"
      type="button"
      @click="emit('feed')"
    >
      <ZhuyinText text="餵魚" zy="ㄨㄟˋ ㄩˊ" />
    </button>
    <p v-else class="hint">
      <ZhuyinText text="點一下看看" zy="ㄉㄧㄢˇ ㄧˊ ㄒㄧㄚˋ ㄎㄢˋ ˙ㄎㄢ" />
    </p>
  </div>
</template>

<style scoped>
.garden {
  position: relative;
  /* 矮的手機：面板讓一點，格子自己捲，下面的按鈕一直看得到 */
  flex: 0 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 12px 10px;
  animation: panel-up 0.28s var(--ease-pop);
}
.close {
  position: absolute;
  top: -22px;
  right: 6px;
  z-index: 3;
  width: 52px;
  height: 52px;
  font-size: 22px;
}
.title,
.hint {
  margin: 0;
  font-size: 22px;
  line-height: 1.3;
  text-align: center;
}
.hint {
  min-height: 52px;
  display: grid;
  place-items: center;
  font-size: 22px;
  color: var(--text-muted);
}
.grid {
  min-height: 0;
  overflow-y: auto;
  /* 格子的影子不要被切掉 */
  padding-bottom: 5px;
  scrollbar-width: none;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.grid.two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.cell {
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0;
  padding: 4px 2px 5px;
  border-radius: 20px;
  background: var(--lavender-soft);
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.1);
  font-size: min(17px, 4cqw);
  line-height: 1.2;
}
.cell svg {
  height: 42px;
  width: 58px;
}
.two .cell {
  flex-direction: row;
  justify-content: center;
  gap: 8px;
  min-height: 72px;
}
.info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
}
.cell.on {
  background: var(--sun);
  box-shadow: inset 0 0 0 3px var(--surface-hi);
}
.price {
  padding: 0 10px;
  border-radius: var(--radius-pill);
  background: var(--surface-hi);
  font-size: 16px;
  font-weight: 800;
  line-height: 1.5;
}
.title,
.act,
.hint {
  flex: none;
}
.act {
  width: 100%;
  min-height: 52px;
  padding-block: 4px;
  font-size: 24px;
}
.act.shake {
  animation: shake 0.45s;
}
@keyframes panel-up {
  from {
    transform: translateY(40%);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .garden {
    animation: none;
  }
}
</style>
